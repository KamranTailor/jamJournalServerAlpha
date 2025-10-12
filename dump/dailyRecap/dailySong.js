import refreshAccessToken from '../../functions/spotify/refreshToken.js';

export default async function dailySongMaster(user, todaysSongs) {
    async function ensureFreshToken(user) {
        if (!user.expiresIn || Date.now() >= user.expiresIn) {
            console.log(`Refreshing token for user ${user.id}`);
            const result = await refreshAccessToken(user.id);
            if (!result.success) throw new Error(result.error);
            user.accessToken = result.accessToken;
            user.expiresIn = Date.now() + result.expiresIn * 1000;
            console.log(`Token refreshed for user ${user.id}, expires at ${new Date(user.expiresIn).toLocaleString()}`);
        }
    }

    function safeParseStreams(song) {
        if (!song) return;
        if (typeof song.streams === "string") {
            try {
                const parsed = JSON.parse(song.streams);
                song.streams = Array.isArray(parsed) ? parsed : [];
            } catch (err) {
                console.error("Failed to parse streams for song:", song.id, song.streams, err);
                song.streams = [];
            }
        }
    }

    let allSongsSorted = [...todaysSongs];
    let allSongsNotInPlaylist = [];
    let topStreamedSongs = [];
    let topSong = null;

    try {
        await ensureFreshToken(user);

        // Sort by totalStreams
        allSongsSorted.sort((a, b) => (b.totalStreams || 0) - (a.totalStreams || 0));

        // Get playlist tracks
        const playlistItems = await fetchAllPlaylistTrackIds(user.accessToken, user.playlistId);

        // Songs not in playlist
        allSongsNotInPlaylist = allSongsSorted.filter(song => !playlistItems.includes(song.id));
        if (!allSongsNotInPlaylist.length) throw new Error("No new songs to add to the playlist.");

        const maxStreams = Math.max(...allSongsNotInPlaylist.map(s => s.totalStreams || 0));
        if (maxStreams === 0) throw new Error("No songs that aren’t already in the playlist have been streamed today.");

        topStreamedSongs = allSongsNotInPlaylist.filter(s => (s.totalStreams || 0) === maxStreams);
        if (topStreamedSongs.length) {
            topSong = topStreamedSongs.reduce((prev, curr) => (curr.totalListenedMs || 0) > (prev.totalListenedMs || 0) ? curr : prev);
            await addTrackToPlaylist(user.accessToken, user.playlistId, `spotify:track:${topSong.id}`);
        }

        // Parse streams safely
        allSongsSorted.forEach(safeParseStreams);
        allSongsNotInPlaylist.forEach(safeParseStreams);
        topStreamedSongs.forEach(safeParseStreams);
        safeParseStreams(topSong);

        return { success: true, data: { allSongsSorted, allSongsNotInPlaylist, topStreamedSongs, topSong } };
    } catch (error) {
        console.error('Error in Daily Song Master:', error);
        return { success: false, error: error.message || 'Server Error', data: { allSongsSorted, allSongsNotInPlaylist, topStreamedSongs, topSong } };
    }
}

// Fetch all track IDs in a playlist (handles pagination)
async function fetchAllPlaylistTrackIds(accessToken, playlistId) {
    const playlistItems = [];
    async function getPlaylistItems(url) {
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!response.ok) throw new Error(`Failed to fetch playlist items: ${response.status}`);
        const data = await response.json();
        for (const item of data.items) {
            if (item.track?.id) playlistItems.push(item.track.id);
        }
        if (data.next) await getPlaylistItems(data.next);
    }
    await getPlaylistItems(`https://api.spotify.com/v1/playlists/${playlistId}/tracks?offset=0&limit=100`);
    return playlistItems;
}

// Add a track to a playlist
async function addTrackToPlaylist(accessToken, playlistId, trackUri) {
    const response = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uris: [trackUri] }),
    });
    if (!response.ok) {
        const errorText = await response.text().catch(() => response.statusText);
        throw new Error(`Failed to add track to playlist: ${errorText}`);
    }
}

