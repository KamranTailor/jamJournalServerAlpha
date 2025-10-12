import express from 'express';
import dotenv from 'dotenv';
import querystring from 'querystring';
import path from 'path';
import fs from 'fs';

dotenv.config();
const router = express.Router();

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
//const REDIRECT_URI = "https://jamjournalserver.rainbowlogic.co.uk/user/callback"; // must match login route
const REDIRECT_URI = "http://localhost:3002/createUser/callback"; // must match login route

router.get('/', async (req, res) => {
    const { code } = req.query;

    try {
        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: querystring.stringify({
                grant_type: 'authorization_code',
                code: code,
                redirect_uri: REDIRECT_URI,
                client_id: SPOTIFY_CLIENT_ID,
                client_secret: SPOTIFY_CLIENT_SECRET
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(JSON.stringify(errorData));
        }

        const data = await response.json();
        const { access_token, refresh_token, expires_in } = data; // remove await

        const filePath = path.join('database', 'users.json');
        const fileData = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf-8') : '';
        const users = fileData ? JSON.parse(fileData) : [];

        let usersHTML = '<select id="userSelect">';
        for (let user of users) {
            usersHTML += `<option value="${user.id}">${user.name}</option>`;
        }
        usersHTML += '</select>';

        res.send(`
            <html>
            <head>
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Spotify Authentication Success</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        margin: 10;
                        background-color: #f5f5f5;
                        color: #333;
                    }

                    /* Hero Section */
                    .hero-section {
                        height: 250px;
                        background: #ff7eb3;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        text-align: center;
                        position: relative;
                        color: white;
                    }
                    .hero-content {
                        position: relative;
                        z-index: 2;
                    }
                    .hero-content h1 {
                        font-size: 2.5rem;
                        font-weight: bold;
                    }
                    .hero-content p {
                        font-size: 1.1rem;
                        margin-top: 1rem;
                    }

                    /* Token Containers */
                    .token-container {
                        max-width: 600px;
                        margin: 2rem auto;
                        background: linear-gradient(135deg, #fdfbfb, #ebedee);
                        padding: 2rem;
                        border-radius: 12px;
                        box-shadow: 0 4px 10px rgba(0,0,0,0.1);
                        transition: transform 0.3s ease, box-shadow 0.3s ease;
                    }
                    .token-container:hover {
                        transform: translateY(-5px);
                        box-shadow: 0 8px 16px rgba(0,0,0,0.2);
                    }
                    .token-label {
                        font-size: 1.2rem;
                        font-weight: 600;
                        margin-bottom: 1rem;
                        color: #ff758c;
                    }
                    label {
                        font-size: 0.95rem;
                        font-weight: 500;
                        display: block;
                        margin-top: 1rem;
                        margin-bottom: 0.25rem;
                    }
                    input, select {
                        width: 100%;
                        padding: 0.6rem;
                        border-radius: 8px;
                        border: 1px solid #ccc;
                        font-size: 0.95rem;
                        margin-bottom: 0.5rem;
                    }
                    button {
                        display: inline-block;
                        margin-top: 1rem;
                        padding: 0.7rem 1.5rem;
                        background: #ff7eb3;
                        color: white;
                        border: none;
                        border-radius: 30px;
                        font-size: 1rem;
                        cursor: pointer;
                        transition: background-color 0.3s ease, transform 0.2s ease;
                        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                    }
                    button:hover {
                        background: #ff758c;
                        transform: translateY(-2px);
                    }

                    /* Footer */
                    footer {
                        margin-top: 3rem;
                        text-align: center;
                        padding: 1.5rem;
                        background-color: #ff7eb3;
                        color: white;
                    }
                    .social-media a {
                        text-decoration: none;
                    }
                    .social-media img {
                        width: 35px;
                        height: 35px;
                        margin: 0 8px;
                    }
                    .social-media a:hover img {
                        opacity: 0.7;
                    }
                </style>

                <script>
                    async function submitBoundUser() {
                        const payload = {
                            user: document.getElementById('userSelect').value,
                            makerToken: document.getElementById('makerToken').value,
                            access_token: ${JSON.stringify(access_token)},
                            refresh_token: ${JSON.stringify(refresh_token)},
                            expires_in: ${JSON.stringify(expires_in)}
                        };
                        try {
                            const response = await fetch('/createUser/boundNewTokens', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(payload)
                            });
                            const result = await response.json();
                            if (result.success) {
                                alert("Success!");
                            } else {
                                alert('Error: ' + result.error);
                            }
                        } catch (error) {
                            alert('Error sending data: ' + error.message);
                        }
                    }

                    async function submitMakeUser() {
                        const payload = {
                            name: document.getElementById('nameM').value,
                            makerToken: document.getElementById('makerTokenP').value,
                            pin: document.getElementById('pin').value,
                            playlistName: document.getElementById('playlistName').value,
                            access_token: ${JSON.stringify(access_token)},
                            refresh_token: ${JSON.stringify(refresh_token)},
                            expires_in: ${JSON.stringify(expires_in)}
                        };
                        try {
                            const response = await fetch('/createUser/createNewUser', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(payload)
                            });
                            const result = await response.json();
                            if (result.success) {
                                alert("Success!");
                            } else {
                                alert('Error: ' + result.error);
                            }
                        } catch (error) {
                            alert('Error sending data: ' + error.message);
                        }
                    }
                </script>
            </head>
            <body>

                <!-- Hero Section -->
                <div class="hero-section">
                    <div class="hero-content">
                        <h1>Spotify Authentication Successful</h1>
                        <p>Bind your tokens to an existing user or create a new one.</p>
                    </div>
                </div>
                 
                <!-- Create New User Form -->
                <div class="token-container">
                    <div class="token-label">Create New User to Bind</div>
                    <label for="nameM">Name:</label>
                    <input id="nameM"/>
                    <label for="pin">Pin:</label>
                    <input id="pin" type="number"/>
                    <label for="makerTokenP">Maker Token:</label>
                    <input id="makerTokenP"/>
                    <label for="playlistName">Playlist Name:</label>
                    <input id="playlistName"/>
                    <button onclick="submitMakeUser()">Submit</button>
                </div>

                <!-- Token Bind Form-->
                <div class="token-container">
                    <div class="token-label">Bind Tokens to Existing User</div>
                    <label for="userSelect">Select User:</label>
                    ${usersHTML}
                    <label for="makerToken">Maker Token:</label>
                    <input id="makerToken"/>
                    <button onclick="submitBoundUser()">Submit</button>
                </div>

                <!-- Footer -->
                <footer>
                    <p>&copy; 2025 Jam Journal by Rainbow Logic — All Rights Reserved</p>
                </footer>

            </body>
            </html>
        `);

    } catch (error) {
        console.error('Error exchanging code for tokens:', error);
        res.status(500).send('Error exchanging code for tokens');
    }
});

export default router;
