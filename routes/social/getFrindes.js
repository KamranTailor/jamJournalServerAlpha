import express from 'express';
import fs from 'fs';
import path from 'path';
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

        const user = users.find(u => u.id === id);

        if (!user || !user.following) {
            return res.status(404).json({ success: false, error: 'User or following list not found' });
        }

        const friendsToSend = [];
        for (const follower of user.following) {
            for (const person of users) {
                console.log(follower, person.id)
                if (follower === person.id) {
                    let song = {...person.listeningStatus.song, ...await cacheSongs(person.listeningStatus.song.id)};

                    delete person.listeningStatus.song;
                    friendsToSend.push({
                        id: follower,
                        name: person.name,
                        listeningStatus: {
                            ...person.listeningStatus,
                            ...song
                        },
                        dailySong: { ...person.dailySong, ...await cacheSongs(person.dailySong.id)}

                    });
                }
            }
        }

        return res.status(200).json({ success: true, data: friendsToSend });
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
