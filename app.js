import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import Database from 'better-sqlite3';
import fs from 'fs';

dotenv.config();

import authenticateToken from './middleware/authenticateToken.js';

const app = express();

const allowedOrigins = [
  'http://192.168.0.245:3001',
  'https://spotify.rainbowlogic.co.uk',
  'https://jamjournalserver.rainbowlogic.co.uk',
  'http://localhost:3002',
];

app.use(cors({
  origin: function (origin, callback) {
    // allow requests with no origin (like mobile apps, curl)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true
}));


app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

import userRouter from './routes/createUser/_main.js';
app.use('/createUser', userRouter);

import authRouter from './routes/authentication/_main.js';
app.use('/authentication', authRouter);

import meRouter from './routes/me/_main.js';
app.use('/me', authenticateToken, meRouter);

import socialRouter from './routes/social/_main.js'
app.use('/social', authenticateToken, socialRouter);

import database from './routes/database/_main.js'
app.use('/database', database);

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});


export default app;