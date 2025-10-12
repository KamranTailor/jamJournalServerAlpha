import express from 'express';
import fs from 'fs';
import path from 'path';

const router = express.Router();

router.post('/', (req, res) => {
    const { user, access_token, makerToken, refresh_token, expires_in } = req.body;
    
    const makerTokenEnv = process.env.MAKER_TOKEN;
    if (!makerTokenEnv || makerToken !== makerTokenEnv) {
        return res.status(403).json({ success: false, error: 'Invalid maker token' });
    }

    const filePath = path.join('database', 'users.json');

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: 'No users found' });
    }

    try {
        const fileData = fs.readFileSync(filePath, 'utf-8');
        const users = fileData ? JSON.parse(fileData) : [];

        // Find existing user by id
        const userIndex = users.findIndex(u => u.id === user);

        if (userIndex === -1) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        // ✅ Match your JSON schema keys
        users[userIndex].accessToken = access_token;
        users[userIndex].refreshToken = refresh_token;
        users[userIndex].expiresIn = Date.now() + expires_in * 1000;
        users[userIndex].scopesUpdated = true;

        fs.writeFileSync(filePath, JSON.stringify(users, null, 2));

        return res.status(200).json({ success: true, user: users[userIndex] });
    } catch (error) {
        console.error('Error editing user:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
