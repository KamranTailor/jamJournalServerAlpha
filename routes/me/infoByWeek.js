import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import dailyDatabase from '../../functions/database/userDailySongs.js';
import Database from 'better-sqlite3';

dotenv.config();
const router = express.Router();

router.post('/', async (req, res) => {
    const id = req.user?.id; // get user ID from token
    const { weeks, type } = req.body;

    if (typeof weeks === 'string') {
        try {
            weeks = JSON.parse(weeks);
        } catch (e) {
            return res.status(400).json({ success: false, error: 'Invalid weeks format' });
        }
    }

    if (!id || !weeks || !type || !Array.isArray(weeks)) {
        return res.status(400).json({ success: false, error: 'User ID, weeks array and type are required' });
    }

    if (!['albums', 'songs', 'artists'].includes(type)) {
        return res.status(400).json({ success: false, error: 'Incorrect Data Type' });
    }

    try {
        const combinedData = [];

        for (let file of weeks) {
            const dbPath = path.join('database', 'users', id, 'weekly', file);
            if (!fs.existsSync(dbPath)) {
                return res.status(404).json({ success: false, error: 'No Db Found' });
            }

            const db = new Database(dbPath);
            const sqlData = db.prepare(`SELECT * FROM ${type}`).all();

            for (let newItem of sqlData) {
                // parse streams if it's stored as a JSON string
                if (typeof newItem.streams === 'string') {
                    try {
                        newItem.streams = JSON.parse(newItem.streams);
                    } catch (e) {
                        newItem.streams = []; // fallback if parsing fails
                    }
                } else if (!Array.isArray(newItem.streams)) {
                    newItem.streams = [];
                }

                const item = combinedData.find(u => u.id === newItem.id);

                if (item) {
                    item.totalStreams = (item.totalStreams || 0) + (newItem.totalStreams || 0);

                    if (type === 'songs') {
                        item.totalListenedMs = (item.totalListenedMs || 0) + (newItem.totalListenedMs || 0);
                    }

                    if (Array.isArray(newItem.streams)) {
                        item.streams.push(...newItem.streams);
                    }
                } else {
                    if (type === 'songs') {
                        newItem.totalListenedMs = newItem.totalListenedMs || 0;
                    }
                    combinedData.push(newItem);
                }
            }

        }

        return res.status(200).json({ success: true, data: combinedData });
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
