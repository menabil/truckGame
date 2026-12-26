# Truck Game

A plain-JavaScript (no TypeScript) monorepo-style hill climb truck game.

## Layout

- `client/` — Next.js (App Router) + Tailwind CSS, dark theme, Matter.js physics.
  - `src/game/constants.js` — physics, terrain, camera, gameplay, and color constants
  - `src/game/terrain.js` — deterministic procedural terrain and streaming static bodies
  - `src/game/truck.js` — Matter.js truck chassis, wheels, and suspension
  - `src/game/engine.js` — simulation loop, scoring, fuel/damage, camera
  - `src/components/TruckCanvas.jsx` — canvas renderer and keyboard input
  - `src/components/HudControls.jsx` — HUD metrics and on-screen controls
  - `src/app/page.js` — mounts `TruckCanvas` and `HudControls` with placeholder UI state
  - `next.config.mjs` — `images: { unoptimized: true }` and static export (`output: "export"`)
- `server/` — Node.js + Express API.
  - `server.js` — CORS, JSON body parser, `/health`, `/api` routes
  - `routes/scoreRoutes.js` — `GET /api/leaderboard`, `POST /api/scores`
  - `store/scoreStore.js` — MongoDB score persistence
  - `lib/scoreReplay.js` — deterministic server-side verification of completed game runs

## Run

```bash
npm run dev:client   # http://localhost:3000
npm run dev:server   # http://localhost:4000
```

Static client export: `npm run build:client` (output in `client/out`).

For production, configure `AUTH_SECRET` with a unique random value. Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The server refuses to start in production without `AUTH_SECRET`. Development uses a local-only fallback; do not use or commit that fallback in production.

Production must also set `CLIENT_ORIGINS` to a comma-separated list of exact frontend origins, for example `https://game.example.com`. The server refuses to start without it; development defaults to `http://localhost:3000`.

Score submissions are verified by replaying the fixed-step inputs with the shared game engine. The server deployment must include `client/src/game` and have the client dependencies installed; runs exceeding the replay limit are not eligible for the leaderboard.
