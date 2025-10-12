import express from 'express';
import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import fetch from 'node-fetch'; // Make sure you install node-fetch if using Node.js <18

dotenv.config();
const router = express.Router();

router.get('/:id', async (req, res) => {
    const id = req.user?.id; // get user ID from token
    const newSongId = req.params.id;

    if (!id) return res.status(400).json({ success: false, error: 'User ID is required' });

    const filePathUsers = path.join('database', 'users.json');
    const filePathReport = path.join('database', 'users', id, 'dailySongReport.json');

    if (!fs.existsSync(filePathUsers)) return res.status(404).json({ success: false, error: 'No users found' });
    if (!fs.existsSync(filePathReport)) return res.status(404).json({ success: false, error: 'Report not found.' });

    try {
        const users = JSON.parse(fs.readFileSync(filePathUsers, 'utf-8') || '[]');
        const user = users.find(u => u.id.toString() === id);

        if (!user) return res.status(404).json({ success: false, error: 'User not found' });

        const accessToken = user.accessToken; // assuming you store it
        const playlistId = user.playlistId;   // assuming you store it

        const alreadyInPlaylist = await isTrackInPlaylist(accessToken, playlistId, `spotify:track:${newSongId}`);
        if (alreadyInPlaylist) {
            return res.status(400).json({ success: false, error: 'Song is already in the playlist' });
        }

        // Remove old song if exists
        if (user.dailySong?.id) {
            await removeTrackFromPlaylist(accessToken, playlistId, `spotify:track:${user.dailySong.id}`);
        }

        // Add new song
        await addTrackToPlaylist(accessToken, playlistId, `spotify:track:${newSongId}`);

        // Update user's dailySong
        user.dailySong = {
            id: newSongId,
            error: false,
            errorMessage: null,
            updated: new Date().toISOString()
        };

        const dailySongReport = JSON.parse(fs.readFileSync(filePathReport, 'utf-8') || '[]');
        
        dailySongReport.data.topSong = {
            id: newSongId,
            totalStreams: null,
            streams: [],
            totalListenedMs: null
        }

        fs.writeFileSync(filePathUsers, JSON.stringify(users, null, 2));
        fs.writeFileSync(filePathReport, JSON.stringify(dailySongReport, null, 2));

        return res.status(200).json({ success: true, user });
    } catch (error) {
        console.error('Error updating daily song:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});


async function removeTrackFromPlaylist(accessToken, playlistId, trackUri) {
    const url = `https://api.spotify.com/v1/playlists/${playlistId}/tracks`;
    const body = { tracks: [{ uri: trackUri }] };
    try {
        const response = await fetch(url, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        if (!response.ok) throw new Error(await response.text());
    } catch (err) { console.error('Error removing track:', err); }
}

async function isTrackInPlaylist(accessToken, playlistId, trackUri) {
    let url = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?fields=items(track(uri)),next`;
    try {
        while (url) {
            const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
            if (!response.ok) throw new Error(await response.text());
            const data = await response.json();
            if (data.items.some(item => item.track.uri === trackUri)) return true;
            url = data.next;
        }
        return false;
    } catch (err) {
        console.error('Error checking playlist:', err);
        return false;
    }
}

async function addTrackToPlaylist(accessToken, playlistId, trackUri) {
    const url = `https://api.spotify.com/v1/playlists/${playlistId}/tracks`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ uris: [trackUri] })
        });
        if (!response.ok) throw new Error(await response.text());
    } catch (err) { console.error('Error adding track:', err); }
}

export default router;
