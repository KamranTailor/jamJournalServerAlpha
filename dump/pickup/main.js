import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import findNewSongs from './findNewSongs.js';
import fetchRecentlyPlayed from './getSongs.js';
import dailyDatabase from '../../functions/database/userDailySongs.js';

dotenv.config();

export default async function pickup() {
    try {
        // Get User Data
        const filePath = path.join("database", "users.json");
        if (!fs.existsSync(filePath)) throw new Error("No users found");
        const users = JSON.parse(fs.readFileSync(filePath, "utf-8"));

        for (let user of users) {
            try {
                if (!user.accountValid || !user.scopesUpdated) {
                    continue; // Skip invalid or outdated accounts
                }

                // Open today's DB
                const db = await dailyDatabase(user.id);
                const todaysSongs = db.prepare('SELECT * FROM today').all();

                // Fetch from Spotify (today + last 2h)
                const allSongs = await fetchRecentlyPlayed(user);
                const newSongs = findNewSongs(allSongs, todaysSongs);

                console.log(`User ${user.id} (${user.name}) - New Songs Found: ${newSongs.length}`);

                for (let song of newSongs) {
                    try {
                        db.prepare(`
                            INSERT INTO today (id, playedAt, duration_ms, progress_ms)
                            VALUES (?, ?, ?, ?)
                        `).run(song.id, song.playedAt, song.duration_ms, song.progress_ms);
                    } catch (insertError) {
                        console.error(`Error inserting song ${song.id} for user ${user.id} (${user.name}):`, insertError);
                    }
                }

            } catch (userError) {
                console.error(`Error processing user ${user.id} (${user.name}):`, userError);
            }
        }

        console.log(`⚒ [${new Date().toLocaleString()}] Offline Songs/ Pickup completed successfully.`);
        return true;

    } catch (error) {
        console.error('Error in Offline Songs Master:', error);
    }
}
