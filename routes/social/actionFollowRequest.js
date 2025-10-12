import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();
const router = express.Router();
import sendPushNotification from '../../functions/notfications/send.js'

/**
 * Route to accept or decline a follow request
 * Query parameter: action=accept or action=decline
 */
router.post('/', async (req, res) => {
    const currentUserId = req.user?.id; // ID of the user performing the action
    const targetId = req.body.id;     // ID of the user who sent the follow request
    const action = req.body.action;    // "accept" or "decline"

    if (!targetId) {
        return res.status(400).json({ success: false, error: 'User ID is required' });
    }

    if (!action || !['accept', 'decline'].includes(action)) {
        return res.status(400).json({ success: false, error: 'Invalid action' });
    }

    const filePath = path.join('database', 'users.json');

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: 'No users found' });
    }

    try {
        const fileData = fs.readFileSync(filePath, 'utf-8');
        const users = fileData ? JSON.parse(fileData) : [];

        const currentUser = users.find(u => u.id === currentUserId);
        const requestUser = users.find(u => u.id === targetId);

        if (!currentUser || !requestUser) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        // Initialize followRequests and following arrays
        currentUser.followRequests = currentUser.followRequests || { incoming: [], outgoing: [] };
        requestUser.followRequests = requestUser.followRequests || { incoming: [], outgoing: [] };
        currentUser.following = currentUser.following || [];

        // Check if there is actually an incoming request
        if (!currentUser.followRequests.incoming.includes(targetId)) {
            return res.status(400).json({ 
                success: false, 
                error: 'No follow request from this user' 
            });
        }

        // Remove IDs from incoming/outgoing arrays
        currentUser.followRequests.incoming = currentUser.followRequests.incoming.filter(id => id !== targetId);
        requestUser.followRequests.outgoing = requestUser.followRequests.outgoing.filter(id => id !== currentUserId);

        if (action === 'accept') {
            // Add target user to current user's following
            if (!currentUser.following.includes(targetId)) {
                currentUser.following.push(targetId);
            }
        }

        // Save changes
        fs.writeFileSync(filePath, JSON.stringify(users, null, 2));
        
        sendPushNotification(targetId, `${action === 'accept' ? 'Follow request accepted' : 'Follow request declined'}`, `${currentUser.name} ${action === 'accept' ? 'Accepted' : 'Declined'} to follow you`)
        
        return res.status(200).json({
            success: true,
            message: action === 'accept' ? 'Follow request accepted' : 'Follow request declined',
            data: {targetId}
        });

    } catch (error) {
        console.error('Error processing follow request:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
