import SpotifyWebApi from 'spotify-web-api-node';

const spotifyApi = new SpotifyWebApi({
    clientId: process.env.SPOTIFY_CLIENT_ID,
    clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
});

// Store token expiration timestamp (in milliseconds)
let tokenExpiresAt = 0;

export default async function authenticateSpotify() {
    try {
        if (!spotifyApi.getAccessToken() || Date.now() >= tokenExpiresAt) {
            const data = await spotifyApi.clientCredentialsGrant();
            spotifyApi.setAccessToken(data.body['access_token']);

            // Set token expiration time (current time + expires_in seconds)
            tokenExpiresAt = Date.now() + data.body['expires_in'] * 1000 - 60000; // minus 60 seconds buffer
        }
    } catch (err) {
        console.error('Failed to authenticate with Spotify', err);
        throw err;
    }
}