import express from 'express';

const router = express.Router();

import authoriseAccountRouter from './authoriseAccount.js';
router.use('/authoriseAccount', authoriseAccountRouter); // GET TOKENS

import callbackRouter from './callback.js';
router.use('/callback', callbackRouter); // GET TOKENS

import createNewUserRouter from './createNewUser.js';
router.use('/createNewUser', createNewUserRouter); // CREATE USER

import boundNewTokensRouter from './boundNewTokens.js';
router.use('/boundNewTokens', boundNewTokensRouter); // BIND NEW TOKENS TO USER

export default router;