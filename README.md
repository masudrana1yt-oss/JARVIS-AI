# J.A.R.V.I.S.

## Run (Node 20.6+)
1. `npm install`
2. `cp .env.example .env`, then add a Gemini key from Google AI Studio and your own ACCESS_CODE
3. `npm run build && npm start`, open http://localhost:3000
4. Enter the access code under Settings.

Quota errors: set `GEMINI_MODEL=gemini-flash-lite-latest`.

## Deploy
Use any Node host (e.g. a Render web service). Build: `npm install --include=dev && npm run build`.
Start: `node server/index.js`. Set the variables in the host's dashboard. HTTPS is required.
Behind a proxy, all users share one rate limit.

## Install on Android
Open the HTTPS address in Chrome, then menu > Add to Home screen > Install.

## Test
Send "Jarvis, amar ajker kaj gulo bolo" after adding a task; try the mic, deny its permission,
go offline, set a reminder 1 minute ahead.

## Limits
Reminders work only while the app is open. No background microphone.
Voices and Bangla speech support depend on the phone.

## Not built yet
Web research, calendar, multiple conversations and history search, camera, share and app links,
data import, manual theme switch, Firebase sync.
