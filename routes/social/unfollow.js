import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();
const router = express.Router();

const filePath = path.resolve('database', 'users.json');

router.get('/:id', (req, res) => {
    const currentUserId = req.user?.id;
    const targetId = req.params.id;

    if (!currentUserId) {
        return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: 'No users file found' });
    }

    try {
        const fileData = fs.readFileSync(filePath, 'utf-8');
        const users = fileData ? JSON.parse(fileData) : [];

        // Find the current user
        const currentUserIndex = users.findIndex(u => u.id === currentUserId);
        if (currentUserIndex === -1) {
            return res.status(404).json({ success: false, error: 'Current user not found' });
        }

        const currentUser = users[currentUserIndex];

        // Make sure the following list exists
        if (!Array.isArray(currentUser.following)) {
            currentUser.following = [];
        }

        // Remove the target user ID from following list
        const originalLength = currentUser.following.length;
        currentUser.following = currentUser.following.filter(id => id !== targetId);

        // Check if any change occurred
        if (currentUser.following.length === originalLength) {
            return res.status(400).json({ success: false, error: 'User not in following list' });
        }

        // Save updated data
        users[currentUserIndex] = currentUser;
        fs.writeFileSync(filePath, JSON.stringify(users, null, 2), 'utf-8');

        return res.status(200).json({ success: true, message: `Unfollowed user ${targetId}` });
    } catch (error) {
        console.error('Error updating users:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
