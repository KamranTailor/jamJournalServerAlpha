import fetch from "node-fetch";
import refreshAccessToken from "../../functions/spotify/refreshToken.js";

export default async function dailySongMaster(user, todaysSongs) {
    // --- Refresh Spotify token if needed ---
    async function ensureFreshToken() {
        if (!user.expiresIn || Date.now() >= user.expiresIn) {
            const result = await refreshAccessToken(user.id);
            if (!result.success) throw new Error(result.error || "Failed to refresh access token");
            user.accessToken = result.accessToken;
            user.expiresIn = Date.now() + result.expiresIn * 1000;
        }
    }

    // --- Safely parse the "streams" JSON field ---
    function safeParseStreams(song) {
        if (!song) return;
        if (typeof song.streams === "string") {
            try {
                const parsed = JSON.parse(song.streams);
                song.streams = Array.isArray(parsed) ? parsed : [];
            } catch (err) {
                console.warn(`⚠️ Failed to parse streams for song ${song.id}:`, err.message);
                song.streams = [];
            }
        }
    }

    // --- Initialize data structures ---
    let allSongsSorted = [...todaysSongs];
    let allSongsNotInPlaylist = [];
    let topStreamedSongs = [];
    let topSong = null;

    try {
        await ensureFreshToken();

        // Sort songs by total streams
        allSongsSorted.sort((a, b) => (b.totalStreams || 0) - (a.totalStreams || 0));

        // Fetch all track IDs already in playlist
        const playlistItems = await fetchAllPlaylistTrackIds(user.accessToken, user.playlistId);

        // Filter songs not in playlist
        allSongsNotInPlaylist = allSongsSorted.filter(song => !playlistItems.includes(song.id));
        if (!allSongsNotInPlaylist.length) throw new Error("No new songs to add to the playlist.");

        // Determine top streamed songs
        const maxStreams = Math.max(...allSongsNotInPlaylist.map(s => s.totalStreams || 0));
        if (maxStreams <= 0) throw new Error("No songs that aren’t already in the playlist were streamed today.");

        topStreamedSongs = allSongsNotInPlaylist.filter(s => (s.totalStreams || 0) === maxStreams);

        // Pick the top one by total listened time
        if (topStreamedSongs.length > 0) {
            topSong = topStreamedSongs.reduce(
                (prev, curr) => (curr.totalListenedMs || 0) > (prev.totalListenedMs || 0) ? curr : prev
            );
            
            // Add to playlist
            await addTrackToPlaylist(user.accessToken, user.playlistId, `spotify:track:${topSong.id}`);
        }

        // Parse all streams fields safely
        [...allSongsSorted, ...allSongsNotInPlaylist, ...topStreamedSongs, topSong].forEach(safeParseStreams);

        // Return the data package
        return {
            success: true,
            data: {
                allSongsSorted,
                allSongsNotInPlaylist,
                topStreamedSongs,
                topSong
            }
        };
    } catch (error) {
        console.error(`❌ Error in dailySongMaster for ${user.id}:`, error);
        return {
            success: false,
            error: error.message || "Server Error",
            data: { allSongsSorted, allSongsNotInPlaylist, topStreamedSongs, topSong }
        };
    }
}

/* ----------------- HELPERS ----------------- */

// Fetch all track IDs from a playlist (recursively handles pagination)
async function fetchAllPlaylistTrackIds(accessToken, playlistId) {
    const playlistItems = [];

    async function getPlaylistItems(url) {
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!response.ok) throw new Error(`Failed to fetch playlist items: ${response.status}`);
        const data = await response.json();

        for (const item of data.items || []) {
            if (item.track?.id) playlistItems.push(item.track.id);
        }

        if (data.next) await getPlaylistItems(data.next);
    }

    await getPlaylistItems(`https://api.spotify.com/v1/playlists/${playlistId}/tracks?offset=0&limit=100`);
    return playlistItems;
}

// Add a track to a Spotify playlist
async function addTrackToPlaylist(accessToken, playlistId, trackUri) {
    const response = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ uris: [trackUri] }),
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => response.statusText);
        throw new Error(`Failed to add track to playlist: ${errorText}`);
    }
}
