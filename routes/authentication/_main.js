import express from 'express';

const router = express.Router();

import authenticateRouter from './authenticate.js';
router.use('/login', authenticateRouter); // LOGIN USER

import refreshTokenRouter from './refreshToken.js';
router.use('/refreshToken', refreshTokenRouter); // LOGIN USER

export default router;