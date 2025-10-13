const port = 3006;

import app from './app.js';
import setUpSchedules from './dump/_main.js';
import sendPushNotification from './functions/notfications/send.js'

setUpSchedules();
//sendPushNotification('b675786d-1607-4845-886b-b50c1e0d9256', 'text', 'test')
    
app.listen(port, () => {
    console.log(`Listening on port ${port}`);
});