import express from 'express';
import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

import refreshAccessToken from '../../functions/spotify/refreshToken.js';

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

        if (!user.accessToken) {
            return res.status(404).json({ success: false, error: 'Spotify Account not Linked' });
        }

        await ensureFreshToken(user);

        const response = await fetch('https://api.spotify.com/v1/me', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user.accessToken}`
            }
        })
        const data = await response.json();
        console.log(data)
        if (!response.ok) {
            return res.status(400).json({ success: false, error: 'Error contacting spotify' });
        }

        return res.status(200).json({ success: true, data });
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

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

export default router;
