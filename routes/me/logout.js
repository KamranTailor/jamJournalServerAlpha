import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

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

        // Update user
        user.expoNotificationToken = null;

        // Save updated users array back to file
        fs.writeFileSync(filePath, JSON.stringify(users, null, 2), 'utf-8');

        return res.status(200).json({ success: true });
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
