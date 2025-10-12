import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

import cacheSongs from '../../functions/cache/cacheSongs.js';
import dailyDatabase from '../../functions/database/userDailySongs.js';

dotenv.config();
const router = express.Router();

router.get('/:id', async (req, res) => {
    const id = req.user?.id; // get user ID from token
    const friendId = req.params.id;

    if (!id) {
        return res.status(400).json({ success: false, error: 'User ID is required' });
    }

    const filePath = path.join('database', 'users.json');

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: 'No users found' });
    }

    try {
        const fileData = fs.readFileSync(filePath, 'utf-8');
        const users = fileData ? JSON.parse(fileData) : [];

        const user = users.find(u => u.id === id);

        if (!user || !user.following) { return res.status(404).json({ success: false, error: 'User or following list not found' }); }

        console.log(user.following,friendId )
        if (!user.following.includes(friendId)) {
            return res.status(400).json({ 
                success: false, 
                error: 'You don’t have access to see their listening history.' 
            });
        }


        const db = await dailyDatabase(friendId);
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
