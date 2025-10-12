import express from 'express';
import cacheSongs from '../../functions/cache/cacheSongs.js';

const router = express.Router();

router.post('/', async (req, res) => {
    const { data } = req.body;

    if (!Array.isArray(data)) {
        return res.status(400).json({ success: false, error: 'An array is required' });
    }

    try {
        for (let i in data) {
            data[i] = {
                ...await cacheSongs(data[i].id),
                ...data[i]
            }
        }


        return res.status(200).json({ success: true, data })

    } catch (error) {
        console.error('Error:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});


export default router;