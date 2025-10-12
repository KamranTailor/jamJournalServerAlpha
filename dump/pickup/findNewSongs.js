export default function findNewSongs(recentlyPlayed, todaysSongs) {
    const newSongs = [];

    recentlyPlayed.forEach(item => {
        const spotifyId = item.track?.id ?? item.id;
        const playedAt = new Date(item.played_at ?? item.playedAt).toISOString();
        const duration = item.track?.duration_ms ?? item.duration_ms ?? 0;
        const progress = item.progress_ms ?? 0;

        // Strict check: only compare Spotify ID
        const exists = todaysSongs.some(s => s.id === spotifyId);

        if (!exists) {
            newSongs.push({
                id: spotifyId,
                playedAt: playedAt,
                duration_ms: duration,
                progress_ms: progress
            });
        }
    });

    return newSongs;
}
