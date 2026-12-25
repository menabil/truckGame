import Matter from "matter-js";
import { TERRAIN } from "./constants.js";

const { Bodies, Composite } = Matter;

function hash1(index, seed) {
  const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453123;
  return value - Math.floor(value);
}

function smoothNoise(x, wavelength, seed) {
  const scaled = x / wavelength;
  const index = Math.floor(scaled);
  const fraction = scaled - index;
  const blend = fraction * fraction * (3 - 2 * fraction);
  const left = hash1(index, seed) * 2 - 1;
  const right = hash1(index + 1, seed) * 2 - 1;
  return left + (right - left) * blend;
}

/**
 * Gentle sine + smooth-noise hills with a flat spawn runway.
 */
export function terrainHeightAt(x, seed = TERRAIN.DEFAULT_SEED) {
  const runway = Math.max(0, Math.min(1, (x - TERRAIN.START_FLAT_LENGTH) / 320));
  const gentleClimb = -Math.min(Math.max(0, x) * 0.02, 200);

  const macroHills =
    Math.sin(x / (TERRAIN.HILL_WAVELENGTH * 2.2) + seed * 0.01) * TERRAIN.HILL_AMPLITUDE * 0.6;
  const hills = Math.sin(x / TERRAIN.HILL_WAVELENGTH) * TERRAIN.HILL_AMPLITUDE;
  const rolls =
    smoothNoise(x, TERRAIN.ROLL_WAVELENGTH, seed + 11) * TERRAIN.ROLL_AMPLITUDE;
  const bumps =
    smoothNoise(x, TERRAIN.BUMP_WAVELENGTH, seed + 37) * TERRAIN.BUMP_AMPLITUDE;

  return TERRAIN.BASE_Y + gentleClimb + runway * (macroHills + hills + rolls + bumps);
}

function buildGroundBody(index, seed) {
  const width = TERRAIN.SEGMENT_WIDTH;
  const overlap = TERRAIN.SEAM_OVERLAP;
  // Extend each slab past both boundaries so adjacent tops overlap with no gaps.
  const x1 = index * width - overlap;
  const x2 = (index + 1) * width + overlap;
  const y1 = terrainHeightAt(x1, seed);
  const y2 = terrainHeightAt(x2, seed);

  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  const centerX = (x1 + x2) / 2 - Math.sin(angle) * (TERRAIN.GROUND_DEPTH / 2);
  const centerY = (y1 + y2) / 2 + Math.cos(angle) * (TERRAIN.GROUND_DEPTH / 2);

  return Bodies.rectangle(centerX, centerY, length + 2, TERRAIN.GROUND_DEPTH, {
    isStatic: true,
    angle,
    chamfer: { radius: TERRAIN.SEAM_CHAMFER },
    friction: TERRAIN.SEGMENT_FRICTION,
    frictionStatic: TERRAIN.SEGMENT_FRICTION_STATIC,
    restitution: TERRAIN.SEGMENT_RESTITUTION,
    slop: TERRAIN.SEGMENT_SLOP,
    label: "terrain",
  });
}

/**
 * Streaming static Matter.js ground bodies plus matching canvas draw points.
 * Exposes `bodies` (Matter bodies) and `drawPoints` ({ x, y }[]) for rendering.
 */
export function createTerrain(engine, options = {}) {
  const world = engine.world;
  const seed = options.seed ?? TERRAIN.DEFAULT_SEED;
  const segments = new Map();
  const bodies = [];
  let drawPoints = [];
  let firstLoadedIndex = null;
  let lastLoadedIndex = null;

  function heightAt(x) {
    return terrainHeightAt(x, seed);
  }

  function rebuildDrawPoints() {
    if (firstLoadedIndex === null || lastLoadedIndex === null) {
      drawPoints = [];
      return;
    }

    const step = TERRAIN.SEGMENT_WIDTH / 2;
    const startX = firstLoadedIndex * TERRAIN.SEGMENT_WIDTH;
    const endX = (lastLoadedIndex + 1) * TERRAIN.SEGMENT_WIDTH;
    const points = [];
    for (let x = startX; x <= endX; x += step) {
      points.push({ x, y: heightAt(x) });
    }
    drawPoints = points;
  }

  function update(focusX) {
    const startX = focusX - TERRAIN.VIEW_BEHIND;
    const endX = focusX + TERRAIN.VIEW_AHEAD;
    const firstIndex = Math.floor(startX / TERRAIN.SEGMENT_WIDTH);
    const lastIndex = Math.ceil(endX / TERRAIN.SEGMENT_WIDTH);

    for (let index = firstIndex; index <= lastIndex; index += 1) {
      if (!segments.has(index)) {
        const body = buildGroundBody(index, seed);
        segments.set(index, body);
        bodies.push(body);
        Composite.add(world, body);
      }
    }

    for (const [index, body] of segments.entries()) {
      if (index < firstIndex || index > lastIndex) {
        Composite.remove(world, body);
        segments.delete(index);
        const bodyPosition = bodies.indexOf(body);
        if (bodyPosition !== -1) bodies.splice(bodyPosition, 1);
      }
    }

    firstLoadedIndex = firstIndex;
    lastLoadedIndex = lastIndex;
    rebuildDrawPoints();
  }

  function reset() {
    for (const body of bodies) {
      Composite.remove(world, body);
    }
    segments.clear();
    bodies.length = 0;
    drawPoints = [];
    firstLoadedIndex = null;
    lastLoadedIndex = null;
    update(options.startX ?? 0);
  }

  function destroy() {
    reset();
  }

  update(options.startX ?? 0);

  return {
    seed,
    segments,
    bodies,
    get drawPoints() {
      return drawPoints;
    },
    heightAt,
    update,
    reset,
    destroy,
    getRange: () => ({ firstLoadedIndex, lastLoadedIndex }),
  };
}
