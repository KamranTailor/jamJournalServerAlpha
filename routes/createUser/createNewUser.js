import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';

dotenv.config();
const router = express.Router();

router.post('/', async (req, res) => {
    const userClient = req.body;
    const makerToken = req.body.makerToken;

    const makerTokenEnv = process.env.MAKER_TOKEN;
    if (!makerTokenEnv || makerToken !== makerTokenEnv) {
        return res.status(403).json({ success: false, error: 'Invalid maker token' });
    }

    try {
        const playlistRes = await createPlaylist(userClient.access_token, userClient.playlistName, "ADD A DESCRIPTION!!");
        if (!playlistRes.success) {
            res.status(500).json({ error: playlistRes.message, success: false });
            return;
        }

        const user = {
            // User Info
            id: uuidv4(), 
            name: userClient.name, 
            pin: userClient.pin, 
            
            // Account Properties
            accountValid: true, 
            scopesUpdated: true, 
            discordLinked: false,
            admin: false,


            // Spotify Auth Tokens
            accessToken: userClient.access_token, 
            refreshToken: userClient.refresh_token, 
            expiresIn: Date.now() + (userClient.expires_in * 1000), 

            // Listening Stats
            listeningStatus: {
                listining: false,
                song: {
                    songId: "4j08A1efdJcVINBHSmQKPS",
                    progress_ms: 0,
                    duration_ms: 0
                },
                repeat_state: true,
                updated: Date.now(),
            },
            dailySong: {
                id: "4QlzkaRHtU8gAdwqjWmO8n",
                name: "PLACEHOLDER",
                error: false,
                errorMessage: null,
                updated: Date.now(),
                lastChanged: Date.now()
            },

            playlistId: playlistRes.id, 
            weeklyDiscordHook: null,
            dailyDiscordHook: null,

            createdAt: new Date().toISOString(), 
            lastLogin: new Date().toISOString(), 

            accessTicket: null, 
            refreshTicket: null,
            ticketExpiry: null,

            expoNotificationToken: null,
            expoNotificationCount: 0,

            following: [],
            followRequests: {
                outgoing: [],
                incoming: []
            }
        };

        const filePath = path.join('database', 'users.json');
        let users = [];
        if (fs.existsSync(filePath)) {
            const fileData = fs.readFileSync(filePath, 'utf-8');
            users = fileData ? JSON.parse(fileData) : [];
        }

        users.push(user);
        fs.writeFileSync(filePath, JSON.stringify(users, null, 2));

        res.status(201).json({ success: true, user });
    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({ error: "Internal Server Error", success: false });
    }
});

async function createPlaylist(accessToken, playlistName, playlistDescription) {
    // Step 1: Get current user profile
    const userProfileResponse = await fetch('https://api.spotify.com/v1/me', {
        headers: {
            'Authorization': `Bearer ${accessToken}`
        }
    });

    if (!userProfileResponse.ok) {
        return {success: false, message: 'User is not authorised on spotify dashboard - Please give your email to an admin to authorise'};
    }
    const userProfile = await userProfileResponse.json();

    const userId = userProfile.id;

    // Step 2: Create playlist
    const createPlaylistResponse = await fetch(`https://api.spotify.com/v1/users/${userId}/playlists`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            name: playlistName,
            description: playlistDescription,
            public: false
        })
    });

    if (!createPlaylistResponse.ok) {
        return {success: false, message: 'Failed to create playlist'};
    }

    const playlist = await createPlaylistResponse.json();
    return {success: true, id: playlist.id};
}

export default router;
