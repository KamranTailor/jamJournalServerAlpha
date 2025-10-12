import dotenv from 'dotenv';
import cacheSongs from '../../functions/cache/cacheSongs.js';

dotenv.config();

export async function dailySongDiscord(user, dailySongReport) {

    try {
        const webhookURL = user.dailyDiscordHook; 

        const dailySong = await cacheSongs(dailySongReport.topSong.id);

        if (!webhookURL || !dailySong) {
            console.error("❌ Missing data:", { webhookURL, dailySong });
            return; // don’t throw, just exit
        }

        // Extract fields from cached song
        const {
            name: songName,
            artists,
            albumName,
            imageUrl,
        } = dailySong;

        // From report
        const streamCount = dailySongReport.topSong.totalStreams;
        const totalSongs = dailySongReport.allSongsSorted.length;

        const now = new Date();
        const formattedDate = now.toLocaleDateString('en-GB'); // dd/mm/yyyy

        const payload = {
            content: `🎵 Here's your most listened song for ${formattedDate}!`,
            embeds: [
                {
                    title: songName,
                    description: `**Artist:** ${artists.map(a => a.name).join(', ')}\n**Album:** ${albumName}\n**Streams Today:** ${streamCount}\n**Total Songs Analyzed:** ${totalSongs}`,
                    color: 0x1DB954, // Spotify green
                    thumbnail: { url: imageUrl },
                    footer: { text: 'Shared via Spotify Logger' },
                    timestamp: now.toISOString(),
                }
            ],
        };

        const response = await fetch(webhookURL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`❌ Failed to send webhook: ${response.status} ${response.statusText}`, errorText);
            throw new Error(`Webhook request failed with status ${response.status}`);
        }

    } catch (error) {
        console.error('🔥 Error sending dailySong webhook:', error);
        throw error;
    }
}


export async function dailySongError(user, error) {
    const webhookURL = user.dailyDiscordHook;
    if (!webhookURL) {
        console.error('Webhook URL is not defined for dailySongError.');
        return;
    }

    const userInfo = user
        ? `User: ${user.name || 'Unknown'}\nID: ${user.id || 'N/A'}`
        : 'User info not provided';

    const payload = {
        content: "⚠️ Error in Daily Song Logger",
        embeds: [
            {
                title: 'Error Report',
                description: `**Error Message:** ${error.message || 'No message'}\n\n**User Info:**\n${userInfo}`,
                color: 0xE74C3C, // Red color for errors
                fields: [
                    {
                        name: 'Stack Trace',
                        value: error.stack ? `\`\`\`${error.stack.substring(0, 1024)}\`\`\`` : 'No stack trace available',
                    },
                ],
                footer: { text: 'Error reported via Spotify Logger' },
                timestamp: new Date().toISOString(),
            },
        ],
    };

    try {
        const response = await fetch(webhookURL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`Failed to send error webhook: ${response.status} ${response.statusText} - ${errorText}`);
        }
    } catch (sendError) {
        console.error('Failed to send dailySongError webhook:', sendError);
    }
}