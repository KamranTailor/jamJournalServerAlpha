import express from 'express';

const router = express.Router();

import getInfoRouter from './getFrindes.js';
router.use('/frindes', getInfoRouter); 

import actionFollowRequest from './actionFollowRequest.js';
router.use('/comfirmFollowRequest', actionFollowRequest); 

import makeFollowRequest from './makeFollowRequest.js';
router.use('/makeFollowRequest', makeFollowRequest); 

import viewAllUsers from './viewAllUsers.js';
router.use('/viewAllUsers', viewAllUsers); 

import getFrindesListerning from './getFrindesListerning.js';
router.use('/getFrindesListerning', getFrindesListerning); 

import unfollowRouter from './unfollow.js';
router.use('/unfollow', unfollowRouter);

export default router;