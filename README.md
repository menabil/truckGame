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
  - `store/memoryStore.js` — in-memory score storage with seed entries

## Run

```bash
npm run dev:client   # http://localhost:3000
npm run dev:server   # http://localhost:4000
```

Static client export: `npm run build:client` (output in `client/out`).
