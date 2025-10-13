import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { DateTime } from 'luxon';

import dailyDatabase from '../../functions/database/userDailySongs.js';
import cacheSongs from '../../functions/cache/cacheSongs.js';

export default async function makeRecap(user) {
    let db;
    let weeklyDb;
    try {
        db = await dailyDatabase(user.id);
        const todaysSongs = db.prepare('SELECT * FROM today').all();
        if (todaysSongs.length === 0) throw new Error("No songs played today");

        const dbPath = path.join('database', 'users', user.id, 'weekly', getCurrentWeekId());
        fs.mkdirSync(path.dirname(dbPath), { recursive: true });
        weeklyDb = new Database(dbPath);
        createTables(weeklyDb);

        // --- Write to weekly database ---
        for (const songEntry of todaysSongs) {
            const song = await cacheSongs(songEntry.id);
            const { playedAt, duration_ms, id } = songEntry;

            if (!song) {
                console.warn(`[WARN] Song ID not found in cache: ${songEntry.id}`);
                continue;
            }

            // --- Songs ---
            const existingSong = weeklyDb.prepare(`SELECT * FROM songs WHERE id = ?`).get(id);
            if (existingSong) {
                weeklyDb.prepare(`
                    UPDATE songs 
                    SET totalStreams = totalStreams + 1, 
                        streams = json_insert(streams, '$[#]', ?), 
                        totalListenedMs = totalListenedMs + ?
                    WHERE id = ?
                `).run(playedAt, duration_ms, id);
            } else {
                weeklyDb.prepare(`
                    INSERT INTO songs (id, totalStreams, streams, totalListenedMs) 
                    VALUES (?, ?, json(?), ?)
                `).run(id, 1, JSON.stringify([playedAt]), duration_ms);
            }

            // --- Artists ---
            for (const artist of song.artists || []) {
                const existingArtist = weeklyDb.prepare(`SELECT * FROM artists WHERE id = ?`).get(artist.id);
                if (existingArtist) {
                    weeklyDb.prepare(`
                        UPDATE artists 
                        SET totalStreams = totalStreams + 1, 
                            streams = json_insert(streams, '$[#]', ?)
                        WHERE id = ?
                    `).run(playedAt, artist.id);
                } else {
                    weeklyDb.prepare(`
                        INSERT INTO artists (id, totalStreams, streams) 
                        VALUES (?, ?, json(?))
                    `).run(artist.id, 1, JSON.stringify([playedAt]));
                }
            }

            // --- Album ---
            if (song.albumId) {
                const existingAlbum = weeklyDb.prepare(`SELECT * FROM albums WHERE id = ?`).get(song.albumId);
                if (existingAlbum) {
                    weeklyDb.prepare(`
                        UPDATE albums 
                        SET totalStreams = totalStreams + 1, 
                            streams = json_insert(streams, '$[#]', ?)
                        WHERE id = ?
                    `).run(playedAt, song.albumId);
                } else {
                    weeklyDb.prepare(`
                        INSERT INTO albums (id, totalStreams, streams) 
                        VALUES (?, ?, json(?))
                    `).run(song.albumId, 1, JSON.stringify([playedAt]));
                }
            }
        }

        // --- Build recap data (today only) ---
        const recapMap = new Map();
        for (const s of todaysSongs) {
            const existing = recapMap.get(s.id);
            if (existing) {
                existing.totalStreams += 1;
                existing.streams.push(s.playedAt);
                existing.totalListenedMs += s.duration_ms || 0;
            } else {
                recapMap.set(s.id, {
                    id: s.id,
                    totalStreams: 1,
                    streams: [s.playedAt],
                    totalListenedMs: s.duration_ms || 0,
                });
            }
        }

        const recapData = Array.from(recapMap.values());
        return { success: true, message: 'Recap created successfully', data: recapData };

    } catch (error) {
        console.error('[ERROR in makeRecap]', error);
        return { success: false, message: error.message || 'Server Error' };
    } finally {
        try {
            if (db) {
                db.prepare('DELETE FROM yesterday').run();
                db.prepare(`
                    INSERT INTO yesterday (id, playedAt, duration_ms, progress_ms)
                    SELECT id, playedAt, duration_ms, progress_ms FROM today
                `).run();
                db.prepare('DELETE FROM today').run();
            }
        } catch (moveErr) {
            console.warn('[WARN] Failed to move today → yesterday:', moveErr);
        }

        db?.close();
        weeklyDb?.close();
    }
}

function getCurrentWeekId(date = DateTime.now()) {
    const week = date.weekNumber;
    const year = date.weekYear;
    return `${year}-W${String(week).padStart(2, '0')}.db`;
}

function createTables(db) {
    const tableDefs = {
        songs: `CREATE TABLE IF NOT EXISTS songs (
            id TEXT PRIMARY KEY,
            totalStreams INTEGER DEFAULT 0,
            streams TEXT DEFAULT '[]',
            totalListenedMs INTEGER DEFAULT 0
        )`,
        artists: `CREATE TABLE IF NOT EXISTS artists (
            id TEXT PRIMARY KEY,
            totalStreams INTEGER DEFAULT 0,
            streams TEXT DEFAULT '[]'
        )`,
        albums: `CREATE TABLE IF NOT EXISTS albums (
            id TEXT PRIMARY KEY,
            totalStreams INTEGER DEFAULT 0,
            streams TEXT DEFAULT '[]'
        )`,
    };

    for (const sql of Object.values(tableDefs)) {
        db.prepare(sql).run();
    }
}
