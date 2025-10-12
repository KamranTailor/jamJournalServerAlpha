import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import SpotifyWebApi from 'spotify-web-api-node';

import cacheAlbum from './cacheAlbums.js';
import cacheArtists from './cacheArtists.js';

const dbPath = path.join('database', 'universalData', 'songs.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);

db.prepare(`
  CREATE TABLE IF NOT EXISTS songs (
    id TEXT PRIMARY KEY,
    name TEXT,
    releaseDate TEXT,
    artists TEXT,
    imageUrl TEXT,
    albumName TEXT,
    albumId TEXT,
    duration INT
  )
`).run();

const spotifyApi = new SpotifyWebApi({
  clientId: process.env.SERVER_SPOTIFY_CLIENT_ID,
  clientSecret: process.env.SERVER_SPOTIFY_SECRET_ID,
});

let cachedToken = null;
let tokenExpiry = 0;

async function ensureToken() {
  if (!cachedToken || Date.now() >= tokenExpiry) {
    const tokenData = await spotifyApi.clientCredentialsGrant();
    cachedToken = tokenData.body.access_token;
    tokenExpiry = Date.now() + tokenData.body.expires_in * 1000;
    spotifyApi.setAccessToken(cachedToken);
  }
}

export default async function cacheSongs(id) {
  try {
    // Check DB first
    const existing = db.prepare(`SELECT * FROM songs WHERE id = ?`).get(id);
    if (existing) {
      return {
        ...existing,
        artists: JSON.parse(existing.artists)
      };
    }
  } catch (dbError) {
    console.error(`❌ Database lookup failed for ID ${id}:`, dbError);
    throw new Error(`Database error while fetching song ${id}`);
  }

  // Fetch from Spotify if not cached
  try {
    await ensureToken();
  } catch (tokenError) {
    console.error("❌ Failed to ensure Spotify token:", tokenError);
    throw new Error("Spotify authentication failed");
  }

  let item;
  try {
    const data = await spotifyApi.getTrack(id);
    item = data.body;
  } catch (spotifyError) {
    console.error(`❌ Spotify API error for track ID ${id}:`, spotifyError);
    throw new Error(`Spotify API request failed for song ${id}`);
  }

  try {
    const name = item.name;
    const releaseDate = item.album.release_date;
    const artists = item.artists.map(a => ({ id: a.id, name: a.name }));
    const artistsJson = JSON.stringify(artists);
    const imageUrl = item.album.images[0]?.url || null;
    const albumName = item.album.name;
    const albumId = item.album.id;
    const duration = item.duration_ms;

    // Cache related data
    try {
      for (const artist of artists) {
        await cacheArtists(artist.id);
      }
      await cacheAlbum(albumId);
    } catch (cacheError) {
      console.warn(`⚠️ Warning: Failed to cache related data for song ${id}`, cacheError);
      // Don’t throw here – continue, since main song can still be saved
    }

    try {
      db.prepare(`
        INSERT INTO songs (
          id, name, releaseDate, artists, imageUrl, albumName, albumId, duration
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(item.id, name, releaseDate, artistsJson, imageUrl, albumName, albumId, duration);
    } catch (insertError) {
      console.error(`❌ Failed to insert song ${id} into DB:`, insertError);
      throw new Error(`Database insert failed for song ${id}`);
    }

    return { id: item.id, name, releaseDate, artists, imageUrl, albumName, albumId, duration };

  } catch (processError) {
    console.error(`🔥 Unexpected error while processing song ${id}:`, processError);
    throw processError; // Bubble up
  }
}

