import express from 'express';
import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

import cacheSongs from '../../functions/cache/cacheSongs.js';

dotenv.config();
const router = express.Router();

router.get('/', async (req, res) => {
    const id = req.user?.id; // get user ID from token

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

        const user = users.find(u => u.id.toString() === id);

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        const listeningStatus = user.listeningStatus
        if (listeningStatus.song.id) {
            listeningStatus.song = {
                ...await cacheSongs(listeningStatus.song.id),
                ...listeningStatus.song 
            }
        }

        if (user.dailySong.id) {
            user.dailySong = {
                ...await cacheSongs(user.dailySong.id),
                ...user.dailySong 
            }
        }

        const outgoing = []
        for (let req of user.followRequests.outgoing) {
            try {
                const reqUser = users.find(u => u.id.toString() === req);
                outgoing.push({ name: reqUser.name, id: req })
            } catch {
                outgoing.push({ name: null, id: req })
            }
        }

        const incoming = []
        for (let req of user.followRequests.incoming) {
            try {
                const reqUser = users.find(u => u.id.toString() === req);
                incoming.push({ name: reqUser.name, id: req })
            } catch {
                incoming.push({ name: null, id: req })
            }
        }

        const newUser = {
            id: user.id,
            name: user.name,
            accountValid: user.accountValid,
            scopesUpdated: user.scopesUpdated,
            discordLinked: user.discordLinked,
            listeningStatus,
            dailySong: user.dailySong,
            playlistId: user.playlistId,
            weeklyDiscordHook: user.weeklyDiscordHook,
            dailyDiscordHook: user.dailyDiscordHook,
            createdAt: user.createdAt,
            lastLogin: user.lastLogin,
            following: user.following,
            followRequests: {outgoing, incoming}
        }
        return res.status(200).json({ success: true, user: newUser });
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
