import express from 'express';

const router = express.Router();

import getAlbum from './getAlbum.js'
router.use('/getAlbums', getAlbum); 

import getArtists from './getArtists.js'
router.use('/getArtists', getArtists); 

import getSong from './getSong.js'
router.use('/getSongs', getSong); 

import itemDetail from './itemDetail.js';
router.use('/itemDetail', itemDetail)

export default router;