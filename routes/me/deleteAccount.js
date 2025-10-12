import fs from 'fs';
import path from 'path';
import express from 'express';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

router.get('/', async (req, res) => {
    const id = req.user?.id; // get user ID from token

    if (!id) {
        return res.status(400).json({ success: false, error: 'Missing user ID' });
    }

    try {
        const webhookUrl = process.env.DISCORD_CONTACT_HOOK;

        if (!webhookUrl) {
            console.error('Missing DISCORD_CONTACT_HOOK in .env');
            return res.status(500).json({ success: false, error: 'Server misconfiguration' });
        }

        // Send a message to the Discord webhook
        const message = {
            content: `🗑️ **Account Deletion Request**\nUser ID: \`${id}\` has requested account deletion.`,
        };

        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(message),
        });

        if (!response.ok) {
            throw new Error(`Discord webhook returned ${response.status}`);
        }

        return res.status(200).json({ success: true, message: 'Account deletion request sent.' });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
