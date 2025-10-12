import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import Database from 'better-sqlite3';
import cacheSongs from '../../functions/cache/cacheSongs.js';
import cacheArtists from '../../functions/cache/cacheArtists.js';
import cacheAlbums from '../../functions/cache/cacheAlbums.js';
import { DateTime } from 'luxon';

dotenv.config();
const router = express.Router();

router.get('/', async (req, res) => {
    const id = req.user?.id; 

    if (!id) {
        return res.status(400).json({ success: false, error: 'User ID is required' });
    }

    try {
        const dbPath = path.join('database', 'users', id, 'weekly', getCurrentWeekId());
        if (!fs.existsSync(dbPath)) {
            return res.status(404).json({ success: false, error: 'No Db Found' });
        }

        const db = new Database(dbPath);

        let topSong = db.prepare(`SELECT * FROM songs ORDER BY totalStreams DESC LIMIT 1`).get();
        let topArtist = db.prepare(`SELECT * FROM artists ORDER BY totalStreams DESC LIMIT 1`).get();
        let topAlbum = db.prepare(`SELECT * FROM albums ORDER BY totalStreams DESC LIMIT 1`).get();

        // parse streams if stored as JSON string
        topSong = parseStreams(topSong);
        topArtist = parseStreams(topArtist);
        topAlbum = parseStreams(topAlbum);

        const combinedData = {
            topSong: topSong ? { ...topSong, ...await cacheSongs(topSong.id) } : null,
            topArtist: topArtist ? { ...topArtist, ...await cacheArtists(topArtist.id) } : null,
            topAlbum: topAlbum ? { ...topAlbum, ...await cacheAlbums(topAlbum.id) } : null
        };

        return res.status(200).json({ success: true, data: combinedData });
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

function getCurrentWeekId(date = DateTime.now()) {
    const week = date.weekNumber;
    const year = date.weekYear;
    return `${year}-W${String(week).padStart(2, '0')}.db`;
}

function parseStreams(item) {
    if (item && typeof item.streams === 'string') {
        try {
            item.streams = JSON.parse(item.streams);
        } catch (e) {
            item.streams = [];
        }
    }
    return item;
}

export default router;
