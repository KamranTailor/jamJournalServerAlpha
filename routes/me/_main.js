import express from 'express';

const router = express.Router();

import getInfoRouter from './getInfo.js';
router.use('/getInfo', getInfoRouter); // GET USER INFO

import getRecentlyListendRouter from './recentlyListend.js';
router.use('/recentlyListend', getRecentlyListendRouter); // GET USER RECENTLY LISTEND

import infoByWeekRouter from './infoByWeek.js';
router.use('/infoByWeekRouter', infoByWeekRouter)

import topThisWeekRouter from './topThisWeek.js';
router.use('/topThisWeek', topThisWeekRouter)

import getDailySongLogRouter from './getDailySongLog.js';
router.use('/dailySongLog', getDailySongLogRouter)

import changeDailySongRouter from './changeDailySong.js'
router.use('/changeDailySong', changeDailySongRouter)

import logoutRouter from './logout.js'
router.use('/logout', logoutRouter)

import getDataContent from './getDataContent.js';
router.use('/getDataContent', getDataContent);

import getSpotifyInfo from './getSpotifyInfo.js';
router.use('/getSpotifyInfo', getSpotifyInfo)

import deleteAccount from './deleteAccount.js';
router.use('/deleteAccount', deleteAccount)
export default router;