import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

export default async function dailyDatabase(id) {
    const dbPath = path.join('database', 'users', id, 'dailySongs.db');
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const db = new Database(dbPath);

    db.prepare(`
        CREATE TABLE IF NOT EXISTS today (
            rowid INTEGER PRIMARY KEY AUTOINCREMENT,
            id TEXT,
            playedAt TEXT,
            duration_ms INT, 
            progress_ms INT
        )
    `).run();


    db.prepare(`
        CREATE TABLE IF NOT EXISTS yesterday (
            rowid INTEGER PRIMARY KEY AUTOINCREMENT,
            id TEXT,
            playedAt TEXT,
            duration_ms INT, 
            progress_ms INT
        )
    `).run();
    
    return db;
}

