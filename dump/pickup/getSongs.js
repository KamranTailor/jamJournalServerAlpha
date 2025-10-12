import refreshAccessToken from '../../functions/spotify/refreshToken.js';

export default async function fetchRecentlyPlayed(user) {
    try {
        let allTracks = [];
        let url = 'https://api.spotify.com/v1/me/player/recently-played?limit=50';
        let token = user.accessToken;

        // Define time window
        const now = Date.now();
        const windowStart = new Date(now - (2 * 60 + 10) * 60 * 1000); // 2h10min ago
        const windowEnd = new Date(now - 10 * 60 * 1000);              // 10min ago

        // Start of today (UTC)
        const todayStart = new Date();
        todayStart.setUTCHours(0, 0, 0, 0);

        while (url) {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            // Handle expired token
            if (response.status === 401) {
                console.log('Access token expired, refreshing...');
                const tokenAns = await refreshAccessToken(user.id);
                token = tokenAns.accessToken;
                continue; // retry
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error({
                    success: false,
                    error: 'Spotify API request failed',
                    details: errorData
                });
                return [];
            }

            const data = await response.json();

            if (!data.items || data.items.length === 0) break; // No more items

            // Filter: tracks between 2h10min ago and 10min ago, OR today
            const recentTracks = data.items.filter(item => {
                if (!item.played_at) return false;
                const playedDate = new Date(item.played_at);
                return (
                    (playedDate >= windowStart && playedDate <= windowEnd) || 
                    playedDate >= todayStart
                );
            });

            allTracks.push(...recentTracks);

            // Stop if the last track is before today
            const lastItem = data.items[data.items.length - 1];
            if (lastItem) {
                const lastPlayedDate = new Date(lastItem.played_at);
                if (lastPlayedDate < todayStart) break;
            } else {
                break;
            }

            url = data.next; // pagination
        }

        return allTracks;
    } catch (error) {
        throw new Error('Exception thrown during fetch: ' + error.message);
    }
}
