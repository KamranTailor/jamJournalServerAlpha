import fs from 'fs';
import path from 'path';
import refreshAccessToken from "../../functions/spotify/refreshToken.js";
import dailyDatabase from "../../functions/database/userDailySongs.js";
import cacheSongs from "../../functions/cache/cacheSongs.js";

// ===== Poll All Users =====
export async function pollAllUsers() {
    try {
        const allUsers = await fetchUsers();
        if (!allUsers.length) {
            console.warn("No users to poll.");
            return;
        }

        let polled = 0;

        for (const user of allUsers) {
            if (!isUserPollable(user)) continue;

            // Initialize listeningStatus if missing
            if (!user.listeningStatus) {
                user.listeningStatus = defaultListeningStatus();
            }

            const pollResult = await pollSpotify(user);
            user.listeningStatus = pollResult.listeningStatus;
            polled++;
        }

        console.log(`🎧 [${new Date().toLocaleString()}] Polled ${polled} Users`);
        await saveUsers(allUsers);
    } catch (error) {
        console.error("Error in pollAllUsers:", error);
    }
}

// ===== Poll Active Users =====
export async function pollActiveUsers() {
    try {
        const allUsers = await fetchUsers();
        if (!allUsers.length) {
            console.warn("No active users to poll.");
            return;
        }

        let polled = 0;

        for (const user of allUsers) {
            if (!isUserPollable(user) || !user.listeningStatus?.listening) continue;

            const pollResult = await pollSpotify(user);
            user.listeningStatus = pollResult.listeningStatus;
            polled++;
        }

        console.log(`🕺 [${new Date().toLocaleString()}] Polled ${polled} Active Users`);
        await saveUsers(allUsers);
    } catch (error) {
        console.error("Error in pollActiveUsers:", error);
    }
}

// ===== Poll Spotify =====
async function pollSpotify(user) {
    try {
        await ensureFreshToken(user);

        const data = await getUserSpotifyData(user);
        if (!data.success || !data.listening) {
            return { listeningStatus: inactiveListeningStatus(user) };
        }

        const current = {
            listening: true,
            song: {
                id: data.userData.item.id,
                progress_ms: data.userData.progress_ms,
                duration_ms: data.userData.item.duration_ms
            },
            repeat_state: data.userData.repeat_state,
            updated: new Date().toISOString(),
            lastChanged: new Date().toISOString()
        };

        const prev = user.listeningStatus;
        const repeated = isSongRepeated(prev, current);
        const songChanged = prev?.song?.id !== current.song.id;

        if ((songChanged || repeated) && prev?.song?.id) {
            await cacheSongs(prev.song.id);
            await addSongToLongTermDb(user.id, prev.song);
        }

        return { listeningStatus: current };
    } catch (error) {
        console.error("pollSpotify error:", error);
        return { listeningStatus: inactiveListeningStatus(user) };
    }
}

// ===== Ensure Fresh Token =====
async function ensureFreshToken(user) {
    if (!user.expiresIn || Date.now() >= user.expiresIn) {
        console.log(`Refreshing token for user ${user.id}`);
        const result = await refreshAccessToken(user.id);
        if (!result.success) throw new Error(result.error);

        user.accessToken = result.accessToken;
        user.expiresIn = Date.now() + result.expiresIn * 1000;
        console.log(`Token refreshed for user ${user.id}, expires at ${new Date(user.expiresIn).toLocaleString()}`);
    }
}

// ===== Spotify Fetch =====
async function getUserSpotifyData(user, retry = true) {
    try {
        const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
            headers: { Authorization: `Bearer ${user.accessToken}` }
        });

        if (res.status === 204) return { success: true, listening: false };

        if (res.status === 401 && retry) {
            console.log(`Unauthorized for user ${user.id}, refreshing token...`);
            const result = await refreshAccessToken(user.id);
            if (!result.success) return { success: false, error: "Token refresh failed" };

            user.accessToken = result.accessToken;
            user.expiresIn = Date.now() + result.expiresIn * 1000;
            return getUserSpotifyData(user, false);
        }

        const data = await res.json();
        if (res.status >= 400) {
            console.warn("Spotify API error", { status: res.status, data });
            return { success: false, error: "Spotify API error" };
        }

        if (!data?.is_playing || !data?.item) return { success: true, listening: false };

        return { success: true, listening: true, userData: data };
    } catch (err) {
        console.error("Spotify fetch failed", err);
        return { success: false, error: "Exception during fetch" };
    }
}

// ===== Repeat Detection =====
function isSongRepeated(prev, curr) {
    if (!prev || !curr) return false;

    const THRESHOLD_MS = 65 * 1000;
    if (prev.song?.id !== curr.song?.id) return false;

    const prevProg = prev.song.progress_ms;
    const currProg = curr.song.progress_ms;
    const length = curr.song.duration_ms || 180000;

    if (prevProg == null || currProg == null) return false;

    const dropped = currProg < prevProg - THRESHOLD_MS;
    const nearEnd = prevProg >= length - THRESHOLD_MS;
    const nearStart = currProg <= THRESHOLD_MS;

    return dropped || (nearEnd && nearStart);
}

// ===== Database Logging =====
async function addSongToLongTermDb(id, song) {
    if (!song?.id) return;

    const db = await dailyDatabase(id);
    const stmt = db.prepare(`
        INSERT INTO today (id, playedAt, duration_ms, progress_ms)
        VALUES (?, ?, ?, ?)
    `);

    stmt.run(
        song.id,
        new Date().toISOString(),
        song.duration_ms,
        song.progress_ms
    );
}

// ===== File Operations =====
async function fetchUsers() {
    const filePath = path.join("database", "users.json");
    if (!fs.existsSync(filePath)) return [];

    const raw = fs.readFileSync(filePath, "utf-8");
    if (!raw.trim()) return [];

    try {
        const users = JSON.parse(raw);
        return Array.isArray(users) ? users : [];
    } catch (err) {
        console.error("Failed to parse users.json:", err);
        return [];
    }
}

async function saveUsers(users) {
    if (!Array.isArray(users)) {
        console.error("saveUsers called with invalid users:", users);
        return;
    }

    const filePath = path.join("database", "users.json");
    try {
        fs.writeFileSync(filePath, JSON.stringify(users, null, 2), "utf-8");
    } catch (err) {
        console.error("Failed to save users.json:", err);
    }
}

// ===== Utilities =====
function isUserPollable(user) {
    return (
        user?.accessToken && user.accessToken !== "" &&
        user?.refreshToken && user.refreshToken !== "" &&
        user?.accountValid
    );
}

function defaultListeningStatus() {
    const now = new Date().toISOString();
    return {
        listening: false,
        song: { id: null, progress_ms: 0, duration_ms: 0 },
        repeat_state: false,
        updated: now,
        lastChanged: now
    };
}

function inactiveListeningStatus(user) {
    return {
        listening: false,
        updated: new Date().toISOString(),
        song: user.listeningStatus?.song || { id: null, progress_ms: 0, duration_ms: 0 },
        repeat_state: user.listeningStatus?.repeat_state || false,
        lastChanged: user.listeningStatus?.lastChanged || new Date().toISOString()
    };
}
