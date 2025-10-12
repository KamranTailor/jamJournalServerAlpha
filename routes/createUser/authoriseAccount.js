import express from 'express';
import dotenv from 'dotenv';
import querystring from 'querystring';

dotenv.config();
const router = express.Router();

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
//const REDIRECT_URI = "https://jamjournalserver.rainbowlogic.co.uk/user/callback";
const REDIRECT_URI = "http://localhost:3002/createUser/callback";


router.get('/', (req, res) => {
    const scopes = [
        'user-read-playback-state',
        'user-modify-playback-state',
        'user-read-currently-playing',
        'playlist-read-private',
        'playlist-modify-public',
        'playlist-modify-private',
        'playlist-read-private',
        'playlist-read-collaborative',
        'playlist-modify-private',
        'playlist-modify-public',
        'user-read-recently-played'
    ].join(' ');

    const authUrl = `https://accounts.spotify.com/authorize?${querystring.stringify({
        response_type: 'code',
        client_id: SPOTIFY_CLIENT_ID,
        scope: scopes,
        redirect_uri: REDIRECT_URI
    })}`;
    
    res.redirect(authUrl);
});

export default router;