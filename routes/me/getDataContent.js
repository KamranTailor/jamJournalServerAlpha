import fs from 'fs';
import path from 'path';
import express from 'express';

const router = express.Router();

router.get('/', async (req, res) => {
    const id = req.user?.id; // get user ID from token

    if (!id) {
        return res.status(400).json({ success: false, error: 'Missing user ID' });
    }

    try {
        const folder = path.join('database', 'users', id, 'weekly');

        // Check if folder exists
        if (!fs.existsSync(folder)) {
            return res.status(404).json({ success: false, error: 'User folder not found' });
        }

        const entries = await fs.promises.readdir(folder);

        // Filter to only include files
        const files = [];
        for (const entry of entries) {
            const fullPath = path.join(folder, entry);
            const stat = await fs.promises.stat(fullPath);
            if (stat.isFile()) {
                files.push(entry);
            }
        }

        return res.status(200).json({ success: true, files });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

export default router;
