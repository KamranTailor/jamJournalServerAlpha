import express from 'express';
import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();
const router = express.Router();
const SECRET_KEY = process.env.JWS_SECRET;

// Generate JWT token (24h expiry)
function generateToken(user) {
    return jwt.sign({ id: user.id }, SECRET_KEY, { expiresIn: '24h' });
}

router.post('/', (req, res) => {
    const { name, pin, expoNotificationToken } = req.body;

    const filePath = path.join('database', 'users.json');

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: 'No users found' });
    }

    try {
        const users = JSON.parse(fs.readFileSync(filePath, 'utf-8') || '[]');

        const user = users.find(
            u => u.name.toLowerCase() === name.toLowerCase() && u.pin === pin
        );

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found or wrong pin' });
        }

        // Update expo notification token
        if (expoNotificationToken) {
            user.expoNotificationToken = expoNotificationToken;
        } else {
            user.expoNotificationToken = null;
        }

        // Save the updated users array back to the file
        fs.writeFileSync(filePath, JSON.stringify(users, null, 2), 'utf-8');

        const token = generateToken(user);

        return res.status(200).json({ success: true, token, id: user.id });
    } catch (error) {
        console.error('Error checking user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
