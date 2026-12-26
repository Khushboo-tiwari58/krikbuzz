# Krikbuzz Live

Krikbuzz Live is split into two standalone Node projects: `client/` contains the React and Vite frontend, and `server/` contains the Express API, WebSocket hub, and live match simulator.

## Live deployment

Open the deployed app at [https://krikbuzz-pbqh.onrender.com](https://krikbuzz-pbqh.onrender.com). The Render service serves the built client, API, and WebSocket from the same origin.

## Install and run

Install the dependencies in each project folder:

```sh
cd server
npm install
npm run dev
```

In a second terminal:

```sh
cd client
npm install
npm run dev
```

The client manifest lists React, React DOM, Vite, the Vite React plugin and Lucide. The server manifest lists Express, `ws`, Mongoose, Redis and `web-push`. Start MongoDB before starting the server. Both projects have a local `.env`; the Vite client loads its file automatically, and the server scripts use Node's `--env-file` option. Safe templates are in `client/.env.example` and `server/.env.example`. No dependency install was run by the coding agent.

Open the URL printed by Vite. The server listens on port 3001. The client proxies `/api` and `/ws` to it. The simulator writes users, matches, deliveries, predictions, sessions and chat to MongoDB and generates a delivery every 2.5 seconds. To bound demo storage, MongoDB keeps the latest 5,000 demo deliveries by default and prunes older balls in batches. Reconnect replay is available within that retained window; clients are told when their requested history is older than the retained data.

If `MONGODB_URI` is unset, the API connects to a local MongoDB instance. Set `MONGODB_URI` to your database connection string before starting the API; for Render, add it in the service environment settings. The server package declares Mongoose; run `npm install` in `server/` to install it. If you have a legacy `server/data.json`, run `npm run migrate:json` from `server/` after MongoDB is available.

For a production client build, run `npm run build` from `client/`. The output goes to the workspace `dist/` folder. Locally, run `npm start` from `server/` to serve the built client alongside the API. Render runs `node server/app.js`; configure `MONGODB_URI` and `CLIENT_ORIGIN=https://krikbuzz-pbqh.onrender.com` in the Render service's environment settings. Render supplies `PORT` automatically. Do not upload either real `.env` file to GitHub.

The free Render service may spin down after inactivity, so the demo simulator pauses while it sleeps and the first request after sleep can take longer while the service wakes.

The server package has an `npm test` script, but an automated contract test suite is not included yet. The current command completes with zero tests, so auth, replay, prediction, chat, and WebSocket behavior still need automated coverage before calling the project fully verified.

## Optional environment settings

The server can create an admin account on startup when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set. `ADMIN_NAME` is optional. Public signup always creates fan accounts.

Set `GEMINI_API_KEY` for model-backed commentary, grounded match Q&A, chat moderation, and innings highlights. `GEMINI_MODEL` is optional and defaults to `gemini-3.8-flash`; `GEMINI_FALLBACK_MODEL` defaults to `gemini-3.5-flash-lite` for temporary overload or timeout errors. Without a key, commentary and moderation use local fallbacks, and Q&A returns exact database-derived answers. Batter identities are not tracked, so the app refuses to invent a top scorer.

Set `BALL_RETENTION_COUNT` to control how many recent demo deliveries MongoDB keeps. It defaults to `5000` (about 3.5 hours at the current simulator speed); values below 100 are raised to 100. Pruning runs in batches, so the stored count can briefly exceed the configured limit by fewer than 100 deliveries.

Set `REDIS_URL` to turn on Redis Pub/Sub fan-out and a renewable single-owner lease for the simulator across API instances. For a separately hosted frontend, set `VITE_API_BASE_URL` and `VITE_WS_URL` in `client/.env`, and set its exact origin in `CLIENT_ORIGIN` in `server/.env`. Push notifications require `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and optionally `VAPID_SUBJECT`; create a key pair by running `npm run vapid:generate` from `server/`. Push works on secure HTTPS origins. The client also registers a PWA service worker, caches the app shell, and keeps the last scorecard and ball feed in local storage for offline viewing. Voice Ask uses the browser's built-in speech recognition when available.

## API contract

- `GET /api/health`
- `POST /api/auth/signup`, `POST /api/auth/login`
- `GET /api/matches`, `GET /api/matches/:id/balls?since=<seq>`
- `POST /api/matches/:id/predictions`, `GET /api/matches/:id/predictions/me`
- `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat`, `GET /api/matches/:id/chat`
- `POST /api/matches/:id/ask`
- `GET /api/notifications/vapid-public-key`, `POST/DELETE /api/notifications/subscribe`
- Raw WebSocket: `/ws?matchId=demo&since=<seq>`
- `POST /api/matches/:id/simulate` (admin only)

MongoDB is the source of truth. Without `REDIS_URL`, the server runs as one instance. The optional VAPID settings are needed only for browser push delivery; the PWA shell and voice Ask need no extra browser packages.
