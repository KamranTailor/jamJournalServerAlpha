import express from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();
const router = express.Router();
const SECRET_KEY = process.env.JWS_SECRET;

// Token generator reused here
function generateToken(user) {
    return jwt.sign({ id: user.id }, SECRET_KEY, { expiresIn: '24h' });
}

router.post('/', (req, res) => {
    const { id, token } = req.body;

    if (!id || !token) {
        return res.status(400).json({ success: false, error: 'Id and Token required' });
    }

    try {
        const decoded = jwt.verify(token, SECRET_KEY);

        if (decoded.id !== id) {
            return res.status(400).json({ success: false, error: "Id doesn't match token" });
        }

        const newToken = generateToken({ id: decoded.id });

        return res.status(200).json({ success: true, token: newToken, id: decoded.id });
    } catch (error) {
        console.error('Error verifying token:', error);
        return res.status(403).json({ success: false, error: 'Invalid or expired token' });
    }
});

export default router;
