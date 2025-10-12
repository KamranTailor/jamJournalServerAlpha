// cacheArtists.js
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import SpotifyWebApi from 'spotify-web-api-node';
import dotenv from 'dotenv';

dotenv.config();

const dbPath = path.join('database', 'universalData', 'artists.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);

db.prepare(`
  CREATE TABLE IF NOT EXISTS artists (
    id TEXT PRIMARY KEY,
    name TEXT,
    imageUrl TEXT,
    genres TEXT
  )
`).run();

const spotifyApi = new SpotifyWebApi({
    clientId: process.env.SERVER_SPOTIFY_CLIENT_ID,
    clientSecret: process.env.SERVER_SPOTIFY_SECRET_ID,
});

export default async function cacheArtists(id) {
    const existing = db.prepare(`SELECT * FROM artists WHERE id = ?`).get(id);
    if (existing) {
        return existing;
    }

    try {
        const tokenData = await spotifyApi.clientCredentialsGrant();
        spotifyApi.setAccessToken(tokenData.body.access_token);

        const artistData = await spotifyApi.getArtist(id);
        const artist = artistData.body;

        const name = artist.name;
        const imageUrl = artist.images[0]?.url || null;
        const genres = JSON.stringify(artist.genres);

        db.prepare(`
            INSERT INTO artists (id, name, imageUrl, genres)
            VALUES (?, ?, ?, ?)
        `).run(id, name, imageUrl, genres);

        return { id, name, imageUrl, genres  }
    } catch (err) {
        console.error('❌ Error adding artist:', err);
        return null;
    }
}
