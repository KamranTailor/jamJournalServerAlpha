import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';

dotenv.config();

const clientId = process.env.SPOTIFY_CLIENT_ID;
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

export default async function refreshAccessToken(id) {
    console.log(id)
    if (!clientId || !clientSecret || !id) {
        return { success: false, error: 'Missing client credentials or refresh token' };
    }

    try {
        const filePath = path.join(process.cwd(), 'database', 'users.json');

        if (!fs.existsSync(filePath)) {
            return { success: false, error: 'No users found' };
        }

        const fileData = fs.readFileSync(filePath, 'utf-8');
        const users = JSON.parse(fileData);
        const userIndex = users.findIndex(u => u.id === id);

        if (userIndex === -1) {
            return { success: false, error: 'User not found' };
        }

        const refreshToken = users[userIndex].refreshToken;
        if (!refreshToken) {
            return { success: false, error: 'No refresh token available' };
        }

        const authString = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Authorization': `Basic ${authString}`,
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                grant_type: 'refresh_token',
                refresh_token: refreshToken,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            console.log('Spotify API Error:', data);
            return { success: false, error: 'Failed to refresh token', details: data };
        }

        users[userIndex].accessToken = data.access_token;
        users[userIndex].expiresIn = Date.now() + data.expires_in * 1000;

        fs.writeFileSync(filePath, JSON.stringify(users, null, 2));

        return { success: true, accessToken: users[userIndex].accessToken, expiresIn: users[userIndex].expiresIn };
    } catch (error) {
        console.log('Refresh Token Error:', error);
        return { success: false, error: 'Error during token refresh', details: error };
    }
}
