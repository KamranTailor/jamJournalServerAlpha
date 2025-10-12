// cacheAlbum.js
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import SpotifyWebApi from 'spotify-web-api-node';
import dotenv from 'dotenv';

dotenv.config();

const dbPath = path.join('database', 'universalData', 'albums.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);

db.prepare(`
  CREATE TABLE IF NOT EXISTS albums (
    id TEXT PRIMARY KEY,
    name TEXT,
    imageUrl TEXT,
    releaseDate TEXT,
    artists TEXT
  )
`).run();

const spotifyApi = new SpotifyWebApi({
    clientId: process.env.SERVER_SPOTIFY_CLIENT_ID,
    clientSecret: process.env.SERVER_SPOTIFY_SECRET_ID,
});

export default async function cacheAlbums(id) {
    const existing = db.prepare(`SELECT * FROM albums WHERE id = ?`).get(id);
    if (existing) {
        return existing;
    }

    try {
        const tokenData = await spotifyApi.clientCredentialsGrant();
        spotifyApi.setAccessToken(tokenData.body.access_token);

        const albumData = await spotifyApi.getAlbum(id);
        const album = albumData.body;

        const name = album.name;
        const imageUrl = album.images[0]?.url || null;
        const releaseDate = album.release_date;
        const artists = JSON.stringify(album.artists.map(a => ({
            id: a.id,
            name: a.name,
        })));

        db.prepare(`
            INSERT INTO albums (id, name, imageUrl, releaseDate, artists)
            VALUES (?, ?, ?, ?, ?)
        `).run(id, name, imageUrl, releaseDate, artists);

        //console.log("✅ added album", name)
        
        return { id, name, imageUrl, releaseDate, artists }
    } catch (err) {
        console.error('❌ Error adding album:', err);
        return null;
    }
}
