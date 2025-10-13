import express from 'express';
import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import cacheSongs from '../../functions/cache/cacheSongs.js';

const router = express.Router();

router.get('/', async (req, res) => {
    const id = req.user?.id; // get user ID from token

    if (!id) {
        return res.status(400).json({ success: false, error: 'User ID is required' });
    }
    const filePath = path.resolve(process.cwd(), 'database', 'users', id, 'dailySongReport.json');


    console.log(filePath)
    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: 'Report not found.' });
    }

    try {
        const fileData = fs.readFileSync(filePath, 'utf-8');
        const fileJSON = fileData ? JSON.parse(fileData) : [];

        // Check that fileJSON.data and fileJSON.data.topSong exist before accessing id
        if (fileJSON.data?.topSong?.id !== undefined) {
            fileJSON.data.topSong = {
                ...await cacheSongs(fileJSON.data.topSong.id),
                ...fileJSON.data.topSong
            };
        }

        return res.status(200).json(fileJSON);
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});


export default router;
