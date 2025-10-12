import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();
const router = express.Router();

router.get('/', (req, res) => {
    const currentUserId = req.user?.id;

    const filePath = path.resolve('database', 'users.json');

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: 'No users found' });
    }

    try {
        const fileData = fs.readFileSync(filePath, 'utf-8');
        const users = fileData ? JSON.parse(fileData) : [];

        // 🔍 Find current user
        const currentUser = users.find(u => u.id === currentUserId);

        if (!currentUser) {
            return res.status(404).json({ success: false, error: 'Current user not found' });
        }

        const followingIds = currentUser.following || [];
        const outgoingIds = currentUser.followRequests?.outgoing || [];
        const incomingIds = currentUser.followRequests?.incoming || [];

        // 🚫 Exclude: current user, users already followed, users in outgoing/incoming requests
        const excludedIds = new Set([
            currentUserId,
            ...followingIds,
            ...outgoingIds,
            ...incomingIds
        ]);

        // ✅ Filter to only users not in excludedIds
        const simpleUsers = users
            .filter(u => !excludedIds.has(u.id))
            .map(u => ({
                id: u.id,
                name: u.name
            }));

        return res.status(200).json({ success: true, data: simpleUsers });
    } catch (error) {
        console.error('Error reading users:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
