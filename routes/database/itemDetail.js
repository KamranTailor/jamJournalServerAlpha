import express from 'express';
import SpotifyWebApi from 'spotify-web-api-node';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

const spotifyApi = new SpotifyWebApi({
  clientId: process.env.SERVER_SPOTIFY_CLIENT_ID,
  clientSecret: process.env.SERVER_SPOTIFY_SECRET_ID,
});

// Dynamic Spotify fetch: album, track, or artist
router.get('/:item/:id', async (req, res) => {
  const dataType = req.params.item.toLowerCase(); // album, track, artist
  const itemId = req.params.id;

  if (!dataType || !itemId) {
    return res.status(400).json({ success: false, error: 'Item type and ID are required' });
  }

  try {
    // Get access token
    const tokenData = await spotifyApi.clientCredentialsGrant();
    spotifyApi.setAccessToken(tokenData.body.access_token);

    let data;

    switch (dataType) {
      case 'album':
        data = await spotifyApi.getAlbum(itemId);
        break;
      case 'track':
        data = await spotifyApi.getTrack(itemId);
        break;
      case 'artist':
        data = await spotifyApi.getArtist(itemId);
        break;
      default:
        return res.status(400).json({ success: false, error: 'Invalid item type. Use album, track, or artist.' });
    }

    res.status(200).json({ success: true, data: data.body });

  } catch (error) {
    console.error('Error fetching Spotify data:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

export default router;
