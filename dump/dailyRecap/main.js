import fs from 'fs';
import path from 'path';

import { dailySongDiscord, dailySongError } from './logDiscord.js';
import makeRecap from "./makeRecap.js";
import dailySongMaster from './dailySong.js';
import sendPushNotification from '../../functions/notfications/send.js'
import cacheSongs from '../../functions/cache/cacheSongs.js';

export default async function recapMaster() {
    const filePath = path.join("database", "users.json");
    if (!fs.existsSync(filePath)) throw new Error("No users found");
    const users = JSON.parse(fs.readFileSync(filePath, "utf-8"));

    let generatedUsers = 0;

    for (let user of users) {
        if (!user.accountValid) continue;

        let dailySong = null;
        try {
            const recap = await makeRecap(user);
            if (!recap.success) throw new Error(recap.message || "Unknown error during recap creation");

            dailySong = await dailySongMaster(user, recap.data);
            await saveDailySongReport(dailySong, user.id);
            
            const dailySongData = await cacheSongs(dailySong.data.topSong.id);
            sendPushNotification(user.id, '🗓️ New Daily Song', `${dailySongData.name} by ${dailySongData.artists.map(a => a.name).join(', ')}`)
            
            if (user.discordLinked) await dailySongDiscord(user, dailySong.data);

            user.dailySong = {
                id: dailySong?.data?.topSong?.id || null,
                error: false,
                errorMessage: null,
                updated: new Date().toISOString() 
            };

            generatedUsers++;
        } catch (error) {
            console.error(`❌ Error processing user ${user.id}:`, error);

            const errorData = {
                success: false,
                error: error.message || String(error),
                stack: error.stack,
                data: dailySong?.data || {}
            };

            await saveDailySongReport(errorData, user.id);
            if (user.discordLinked) await dailySongError(user, error);
            sendPushNotification(user.id, '🗓️ Daily Song Error?', 'Check in app for more')
            generatedUsers++;
        }
    }

    // Save updated users file
    try {
        await fs.promises.writeFile(filePath, JSON.stringify(users, null, 2), "utf-8");
        console.log("✅ Users file updated successfully!");
    } catch (err) {
        console.error("❌ Failed to update users file:", err);
    }

    console.log(`🗓️ Daily update complete for ${generatedUsers} users`);
}


async function saveDailySongReport(json, id) {
    try {
        const dbPath = path.join("database", "users", id, "dailySongReport.json");
        await fs.promises.mkdir(path.dirname(dbPath), { recursive: true });

        await fs.promises.writeFile(dbPath, JSON.stringify(json, null, 2), "utf-8");
        console.log(`Saved report for user ${id}`);
    } catch (err) {
        console.error(`❌ Failed to write daily song report for user ${id}:`, err);
        throw err;
    }
}
