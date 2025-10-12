import { Expo } from 'expo-server-sdk';
import fs from 'fs';
import path from 'path';

const expo = new Expo();

export default async function sendPushNotification(id, title, body) {
    try {
        const filePath = path.join("database", "users.json");

        if (!fs.existsSync(filePath)) throw new Error("No users found");

        const users = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        const userIndex = users.findIndex(u => u.id === id);

        if (userIndex === -1 || !users[userIndex].expoNotificationToken) {
            console.error(`No notification token found for user ID: ${id}`);
            return;
        }

        const token = users[userIndex].expoNotificationToken;

        if (!Expo.isExpoPushToken(token)) {
            console.error(`Push token ${token} is not a valid Expo push token`);
            return;
        }

        const messages = [{
            to: token,
            sound: 'default',
            title,
            body,
            data: { sentAt: new Date().toISOString() }
        }];

        const chunks = expo.chunkPushNotifications(messages);

        for (const chunk of chunks) {
            try {
                const receipts = await expo.sendPushNotificationsAsync(chunk);
                console.log("Push receipts:", receipts);
            } catch (error) {
                console.error("Push send error:", error);
            }
        }
    } catch (error) {
        console.warn(error)
    }
}
