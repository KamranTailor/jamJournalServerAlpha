import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import dailyDatabase from '../../functions/database/userDailySongs.js';
import Database from 'better-sqlite3';

dotenv.config();
const router = express.Router();

router.get('/', async (req, res) => {
    const id = req.user?.id; // get user ID from token
    
    if (!id) {
        return res.status(400).json({ success: false, error: 'User ID is required' });
    }

    try {
        const db = await dailyDatabase(id);
        const recentSongs = db.prepare('SELECT * FROM today').all();
        const yesterdaysSongs = db.prepare('SELECT * FROM yesterday').all();
        const allSongs = [...recentSongs, ...yesterdaysSongs];

        return res.status(200).json({ success: true, data: allSongs });
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
