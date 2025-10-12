import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

import sendPushNotification from '../../functions/notfications/send.js'

dotenv.config();
const router = express.Router();

router.get('/:id', async (req, res) => {
    const requestingId = req.user?.id; // ID of the user making the request
    const targetId = req.params.id; // ID of the user being requested

    if (!targetId) {
        return res.status(400).json({ success: false, error: 'User ID is required' });
    }

    const filePath = path.join('database', 'users.json');

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: 'No users found' });
    }

    try {
        const fileData = fs.readFileSync(filePath, 'utf-8');
        const users = fileData ? JSON.parse(fileData) : [];

        const targetUser = users.find(u => u.id === targetId);
        const requestingUser = users.find(u => u.id === requestingId);

        if (!targetUser) {
            return res.status(404).json({ success: false, error: 'Target user not found' });
        }

        // Initialize followRequests if missing
        targetUser.followRequests = targetUser.followRequests || { outgoing: [], incoming: [] };
        requestingUser.followRequests = requestingUser.followRequests || { outgoing: [], incoming: [] };

        // Check if requestingUser has already sent a follow request
        const alreadyRequested = requestingUser.followRequests.outgoing.includes(targetId);

        if (alreadyRequested) {
            return res.status(400).json({ 
                success: false, 
                error: 'You have already sent a follow request to this user' 
            });
        }

        // Add to outgoing requests of requesting user
        requestingUser.followRequests.outgoing.push(targetId);

        // Add to incoming requests of target user
        targetUser.followRequests.incoming.push(requestingId);

        // Save back to file
        fs.writeFileSync(filePath, JSON.stringify(users, null, 2));
        
        sendPushNotification(targetId, 'New follow request!', `${requestingUser.name} Requested to follow you`)

        return res.status(200).json({ 
            success: true, 
            message: 'Follow request sent successfully', 
            id: targetId
        });
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
