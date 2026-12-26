# Krikbuzz Live Architecture

## Overview

Krikbuzz Live is a mobile-first cricket match centre. The deployed `demo` match is synthetic: a server-side simulator generates deliveries because no licensed live cricket data provider is connected. The app keeps that demo available for product and API testing.

## Components

```mermaid
flowchart LR
  Browser[React + Vite client] -->|REST /api| API[Express API]
  Browser <-->|Raw WebSocket /ws| API
  API --> DB[(MongoDB via Mongoose)]
  Simulator[Demo ball simulator] --> API
  API -. optional cross-instance Pub/Sub .-> Redis[(Redis)]
  API -. async AI requests .-> Gemini[Gemini API]
```

- **Client (`client/`)**: React and Vite UI for the scoreboard, ball feed, predictions, leaderboard, fan chat, and Ask the match. The browser loads match history over REST, then receives new deliveries and chat over WebSocket. It keeps a small scorecard/feed cache for offline viewing.
- **Server (`server/`)**: Express REST API and raw WebSocket hub in one Node process. It serves the built client from `dist/` in production.
- **Database**: MongoDB stores users, sessions, match state, deliveries, predictions, chat, push subscriptions, and innings summaries. MongoDB is the source of truth.
- **Simulator**: A sequentially guarded loop creates one synthetic delivery about every 2.5 seconds. Redis, when configured, adds a renewable ownership lease so only one instance simulates the demo match.
- **Redis (optional)**: Redis Pub/Sub forwards match events between server instances. A single-instance deployment does not need Redis.
- **AI (optional)**: Gemini is called by the server for commentary, chat moderation, grounded Q&A, and innings highlights. Commentary is requested asynchronously after the deterministic delivery line is broadcast. Local fallbacks keep the core UI usable when AI is unconfigured or unavailable.

## Live delivery and reconnect

1. The simulator assigns each delivery an increasing `seq`, stores the delivery, and updates the match score in MongoDB.
2. The server broadcasts the delivery to connected clients. Each client merges it into the feed and remembers its most recent sequence.
3. On reconnect, the client requests `/api/matches/:id/balls?since=<seq>` and connects to `/ws?matchId=<id>&since=<seq>`.
4. The WebSocket server registers the client before loading the backlog. Live events received during replay are buffered, then sent in sequence order after stored deliveries.

To keep the demo database bounded, `BALL_RETENTION_COUNT` defaults to 5,000 deliveries (around 3.5 hours). Older deliveries are pruned in batches and on startup. Reconnect replay cannot recover deliveries older than that window; the API/client reports when the requested history has expired.

## Data and feature rules

- Overs and run rate use legal deliveries only. Match score is stored on the match document and updated with each delivery.
- A fan can create one prediction per match, innings, and over. Predictions close when that over starts; scoring is 10 points for the right bucket, 3 for an adjacent bucket, and 0 otherwise.
- Chat messages are persisted and broadcast only after validation, rate limiting, and moderation. The five-messages-per-ten-seconds limiter currently lives in process memory, so it is not shared across multiple API instances.
- Ask the match derives supported facts from stored match data and provides those facts to Gemini. When the data cannot answer a question, it returns a refusal/fallback instead of inventing a statistic. Batter identities are not stored, so top-scorer questions are refused.

## Deployment

The current Render deployment serves the built client and backend from one origin: [krikbuzz-pbqh.onrender.com](https://krikbuzz-pbqh.onrender.com). Render supplies `PORT`; `MONGODB_URI` and `CLIENT_ORIGIN` are configured in the Render service environment. Real `.env` files are local-only and must not be committed. For separate frontend/backend hosts, set `VITE_API_BASE_URL`, `VITE_WS_URL`, and the backend's exact `CLIENT_ORIGIN`.

The free Render service can sleep when idle, so the simulator pauses while the process is stopped. Always-on simulation requires an always-on host plan or a different durable scheduling design.

## Next steps

1. Add automated API and WebSocket contract tests, including replay ordering and prediction locking.
2. Add load tests for 50 concurrent WebSocket clients and measure delivery fan-out latency.
3. Add retention for chat and other unbounded records, and move chat rate limiting to shared storage before running multiple API instances.
4. Connect a licensed cricket data provider for real matches while retaining `demo` as the synthetic test match.
5. Move to an always-on deployment if the simulator must continue running when there are no viewers.
