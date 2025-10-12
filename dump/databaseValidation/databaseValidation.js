import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

import dailyDatabase from '../../functions/database/userDailySongs.js';

export default async function validateDatabase() {
    try {
        // Path to user databases
        const filePath = path.join("database", "users.json");
        if (!fs.existsSync(filePath)) throw new Error("No users found");
        const users = JSON.parse(fs.readFileSync(filePath, "utf-8"));

        for (const user of users) {
            const db = await dailyDatabase(user.id)

            // Clean old entries from 'today' table
            const todaysSongs = db.prepare('SELECT id, playedAt FROM today').all();
            const deleteStmt = db.prepare('DELETE FROM today WHERE id = ?');

            for (const song of todaysSongs) {
                if (!isToday(song.playedAt)) {
                    deleteStmt.run(song.id);
                }
            }
            
            db.close();
        }

        console.log(`✨ [${new Date().toLocaleString()}] All user databases validated and cleaned`);
        return { success: true };
    } catch (error) {
        console.error('❌ Error validating databases:', error);
        return { success: false, error: error.message };
    }
}

function isToday(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    return (
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate()
    );
}
