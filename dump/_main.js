import cron from 'node-cron';
import { pollAllUsers, pollActiveUsers } from './polling/main.js';
import pickup from './pickup/main.js';
import validateDatabase from './databaseValidation/databaseValidation.js';
import recapMaster from './dailyRecap/main.js';

export default async function setUpSchedules() {
    let dumppingData = true;
    let parallelInterval = 0;

    setInterval(() => {
        if (dumppingData) {
            if (parallelInterval === 6) { // every 90 seconds
                pollAllUsers();
                parallelInterval = 0;
            } else {
                pollActiveUsers();
            }
            parallelInterval++;
        }
    }, 15000); // 15 seconds

    cron.schedule('45 * * * *', async () => { //45 minutes past every hour
        dumppingData = false;
        await pickup();
        await validateDatabase();
        dumppingData = true;
    });

    cron.schedule('50 23 * * *', () => { //50 23 
        dumppingData = false;
        recapMaster();
    });

    //recapMaster()
    await pickup()
    await validateDatabase()
    await recapMaster();
}
