import Matter from "matter-js";
import { TERRAIN } from "./constants.js";

const { Bodies, Composite } = Matter;
const SOIL_BAND_OFFSETS = [26, 54, 91, 137, 191, 251];
const MOUNTAIN_LAYERS = [
  {
    baseline: 0.53,
    amplitude: 76,
    frequency: 0.0022,
    parallax: 0.07,
    seedOffset: 17,
    topColor: "rgba(115, 137, 157, 0.48)",
    bottomColor: "rgba(87, 108, 128, 0.58)",
    ridgeColor: "rgba(205, 218, 227, 0.18)",
  },
  {
    baseline: 0.68,
    amplitude: 58,
    frequency: 0.0038,
    parallax: 0.15,
    seedOffset: 29,
    topColor: "#465568",
    bottomColor: "#293747",
    ridgeColor: "rgba(179, 194, 207, 0.16)",
  },
  {
    baseline: 0.78,
    amplitude: 40,
    frequency: 0.0058,
    parallax: 0.22,
    seedOffset: 43,
    topColor: "#303b47",
    bottomColor: "#202a34",
    ridgeColor: "rgba(169, 181, 190, 0.12)",
  },
];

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
  if (x <= TERRAIN.START_FLAT_LENGTH) return TERRAIN.BASE_Y;

  const runway = Math.max(0, Math.min(1, (x - TERRAIN.START_FLAT_LENGTH) / 320));
  const gentleClimb = -Math.min((x - TERRAIN.START_FLAT_LENGTH) * 0.02, 200);

  const macroHills =
    Math.sin(x / (TERRAIN.HILL_WAVELENGTH * 2.2) + seed * 0.01) * TERRAIN.HILL_AMPLITUDE * 0.6;
  const hills = Math.sin(x / TERRAIN.HILL_WAVELENGTH) * TERRAIN.HILL_AMPLITUDE;
  const rolls =
    smoothNoise(x, TERRAIN.ROLL_WAVELENGTH, seed + 11) * TERRAIN.ROLL_AMPLITUDE;
  const bumps =
    smoothNoise(x, TERRAIN.BUMP_WAVELENGTH, seed + 37) * TERRAIN.BUMP_AMPLITUDE;

  return TERRAIN.BASE_Y + runway * (gentleClimb + macroHills + hills + rolls + bumps);
}

function terrainHeightForSpawn(x, seed, spawnX) {
  const distance = Math.abs(x - spawnX);
  const flatRadius = 320;
  if (distance <= flatRadius) return TERRAIN.BASE_Y;

  const blend = Math.max(0, Math.min(1, (distance - flatRadius) / 320));
  const smoothBlend = blend * blend * (3 - 2 * blend);
  return TERRAIN.BASE_Y +
    (terrainHeightAt(x, seed) - TERRAIN.BASE_Y) * smoothBlend;
}

export function getTerrainHeightAt(x, seed = TERRAIN.DEFAULT_SEED, flatSpawnX) {
  const step = TERRAIN.SEGMENT_WIDTH / 2;
  const leftX = Math.floor(x / step) * step;
  const blend = (x - leftX) / step;
  const leftY = flatSpawnX === undefined
    ? terrainHeightAt(leftX, seed)
    : terrainHeightForSpawn(leftX, seed, flatSpawnX);
  const rightY = flatSpawnX === undefined
    ? terrainHeightAt(leftX + step, seed)
    : terrainHeightForSpawn(leftX + step, seed, flatSpawnX);
  return leftY + (rightY - leftY) * blend;
}

function buildGroundBody(index, seed, flatSpawnX) {
  const step = TERRAIN.SEGMENT_WIDTH / 2;
  const x1 = index * step;
  const x2 = (index + 1) * step;
  const y1 = getTerrainHeightAt(x1, seed, flatSpawnX);
  const y2 = getTerrainHeightAt(x2, seed, flatSpawnX);

  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  const centerX = (x1 + x2) / 2 - Math.sin(angle) * (TERRAIN.GROUND_DEPTH / 2);
  const centerY = (y1 + y2) / 2 + Math.cos(angle) * (TERRAIN.GROUND_DEPTH / 2);

  return Bodies.rectangle(centerX, centerY, length, TERRAIN.GROUND_DEPTH, {
    isStatic: true,
    angle,
    friction: TERRAIN.SEGMENT_FRICTION,
    frictionStatic: TERRAIN.SEGMENT_FRICTION_STATIC,
    restitution: TERRAIN.SEGMENT_RESTITUTION,
    slop: TERRAIN.SEGMENT_SLOP,
    label: "terrain",
  });
}

function drawMountainRange(ctx, cameraX, width, height, seed, settings) {
  const baseline = height * settings.baseline;
  const offsetX = cameraX * settings.parallax;
  const gradient = ctx.createLinearGradient(0, baseline - settings.amplitude, 0, height);
  gradient.addColorStop(0, settings.topColor);
  gradient.addColorStop(1, settings.bottomColor);

  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 24; x += 24) {
    const worldX = x + offsetX;
    const ridge =
      Math.abs(Math.sin(worldX * settings.frequency)) * settings.amplitude * 0.72 +
      Math.sin(worldX * settings.frequency * 2.4 + seed) * settings.amplitude * 0.2 +
      smoothNoise(worldX, 320, seed + settings.seedOffset) * settings.amplitude * 0.18;
    ctx.lineTo(x, baseline - ridge);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.beginPath();
  for (let x = 0; x <= width + 24; x += 24) {
    const worldX = x + offsetX;
    const ridge =
      Math.abs(Math.sin(worldX * settings.frequency)) * settings.amplitude * 0.72 +
      Math.sin(worldX * settings.frequency * 2.4 + seed) * settings.amplitude * 0.2 +
      smoothNoise(worldX, 320, seed + settings.seedOffset) * settings.amplitude * 0.18;
    if (x === 0) ctx.moveTo(x, baseline - ridge);
    else ctx.lineTo(x, baseline - ridge);
  }
  ctx.strokeStyle = settings.ridgeColor;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawBackground(ctx, cameraX, width, height, seed) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#091322");
  sky.addColorStop(0.48, "#24364a");
  sky.addColorStop(0.82, "#7b716e");
  sky.addColorStop(1, "#d59a68");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const horizon = ctx.createLinearGradient(0, height * 0.3, 0, height * 0.68);
  horizon.addColorStop(0, "rgba(251, 191, 126, 0)");
  horizon.addColorStop(0.72, "rgba(251, 191, 126, 0.18)");
  horizon.addColorStop(1, "rgba(251, 191, 126, 0)");
  ctx.fillStyle = horizon;
  ctx.fillRect(0, height * 0.25, width, height * 0.5);

  const starSpan = width + 180;
  for (let index = 0; index < 38; index += 1) {
    const worldX = index * 173 + hash1(index, seed + 91) * 112;
    const screenX = ((worldX - cameraX * 0.035) % starSpan + starSpan) % starSpan - 70;
    const starY = height * (0.035 + hash1(index, seed + 109) * 0.34);
    const radius = 0.45 + hash1(index, seed + 127) * 0.75;
    ctx.beginPath();
    ctx.arc(screenX, starY, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(226, 237, 255, ${0.24 + hash1(index, seed + 151) * 0.38})`;
    ctx.fill();
  }

  for (let index = 0; index < MOUNTAIN_LAYERS.length; index += 1) {
    drawMountainRange(ctx, cameraX, width, height, seed, MOUNTAIN_LAYERS[index]);
  }
}

function traceSurface(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    ctx.lineTo(points[index].x, points[index].y);
  }
}

function traceGroundBody(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    ctx.lineTo(points[index].x, points[index].y);
  }
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const previous = points[Math.max(0, index - 1)];
    const next = points[Math.min(points.length - 1, index + 1)];
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    const length = Math.hypot(dx, dy) || 1;
    ctx.lineTo(
      points[index].x - (dy / length) * TERRAIN.GROUND_DEPTH,
      points[index].y + (dx / length) * TERRAIN.GROUND_DEPTH
    );
  }
  ctx.closePath();
}

function drawSoilBands(ctx, points) {
  for (let band = 0; band < SOIL_BAND_OFFSETS.length; band += 1) {
    ctx.beginPath();
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      const ripple = Math.sin(point.x * 0.0031 + band * 1.7) * (3 + band * 0.6);
      const y = point.y + SOIL_BAND_OFFSETS[band] + ripple;
      if (index === 0) ctx.moveTo(point.x, y);
      else ctx.lineTo(point.x, y);
    }
    ctx.strokeStyle = band % 2 === 0
      ? "rgba(224, 172, 119, 0.14)"
      : "rgba(17, 24, 31, 0.25)";
    ctx.lineWidth = band < 2 ? 2 : 1;
    ctx.stroke();
  }
}

function drawRockTexture(ctx, points, camera, height, seed, heightAt) {
  const firstColumn = Math.floor(points[0].x / 72);
  const lastColumn = Math.ceil(points[points.length - 1].x / 72);
  const visibleBottom = camera.y + height + 40;

  for (let column = firstColumn; column <= lastColumn; column += 1) {
    const x = column * 72 + hash1(column, seed + 211) * 34;
    const surfaceY = heightAt(x);
    for (let row = 0; row < 8; row += 1) {
      const y = surfaceY + 28 + row * 42 + hash1(column * 13 + row, seed + 227) * 18;
      if (y < camera.y - 20 || y > visibleBottom || y > surfaceY + TERRAIN.GROUND_DEPTH - 8) continue;

      const size = 2 + hash1(column + row * 7, seed + 239) * 4;
      const shade = Math.floor(89 + hash1(column * 3 + row, seed + 251) * 50);
      ctx.beginPath();
      ctx.moveTo(x - size, y);
      ctx.lineTo(x - size * 0.25, y - size * 0.68);
      ctx.lineTo(x + size, y - size * 0.24);
      ctx.lineTo(x + size * 0.58, y + size * 0.7);
      ctx.lineTo(x - size * 0.62, y + size * 0.52);
      ctx.closePath();
      ctx.fillStyle = `rgba(${shade}, ${shade - 14}, ${shade - 27}, 0.38)`;
      ctx.fill();
    }
  }
}

function drawRoadsideMarkers(ctx, points, seed, heightAt) {
  const firstMarker = Math.floor(points[0].x / 560);
  const lastMarker = Math.ceil(points[points.length - 1].x / 560);
  for (let index = firstMarker; index <= lastMarker; index += 1) {
    const x = index * 560 + 280;
    const y = heightAt(x);
    ctx.fillStyle = "rgba(4, 8, 13, 0.28)";
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    const post = ctx.createLinearGradient(x - 4, y - 31, x + 4, y - 31);
    post.addColorStop(0, "#9aa7ad");
    post.addColorStop(0.42, "#f1eee0");
    post.addColorStop(1, "#697782");
    ctx.fillStyle = post;
    ctx.fillRect(x - 3, y - 31, 6, 31);
    ctx.fillStyle = "#d35d4c";
    ctx.fillRect(x - 3, y - 23, 6, 5);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillRect(x - 2, y - 30, 1, 21);
  }
}

function drawTerrain(ctx, points, camera, width, height, seed, heightAt) {
  drawBackground(ctx, camera.x, width, height, seed);
  if (points.length < 2) return;

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  traceGroundBody(ctx, points);
  const soil = ctx.createLinearGradient(0, camera.y, 0, camera.y + height);
  soil.addColorStop(0, "#514642");
  soil.addColorStop(0.1, "#684f40");
  soil.addColorStop(0.38, "#3d3836");
  soil.addColorStop(0.72, "#292d31");
  soil.addColorStop(1, "#171e25");
  ctx.fillStyle = soil;
  ctx.fill();

  ctx.save();
  traceGroundBody(ctx, points);
  ctx.clip();
  drawSoilBands(ctx, points);
  drawRockTexture(ctx, points, camera, height, seed, heightAt);
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    ctx.lineTo(points[index].x, points[index].y);
  }
  for (let index = points.length - 1; index >= 0; index -= 1) {
    ctx.lineTo(points[index].x, points[index].y + 8);
  }
  ctx.closePath();
  ctx.fillStyle = "#343d41";
  ctx.fill();

  traceSurface(ctx, points);
  ctx.strokeStyle = "rgba(233, 220, 190, 0.82)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.save();
  ctx.translate(0, 4);
  traceSurface(ctx, points);
  ctx.strokeStyle = "rgba(12, 19, 24, 0.48)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  for (let track = 0; track < 2; track += 1) {
    ctx.beginPath();
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      const y = point.y + 3 + track * 2 + Math.sin(point.x * 0.012 + track) * 0.6;
      if (index === 0) ctx.moveTo(point.x, y);
      else ctx.lineTo(point.x, y);
    }
    ctx.strokeStyle = "rgba(16, 22, 27, 0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawRoadsideMarkers(ctx, points, seed, heightAt);
  ctx.restore();
}

/**
 * Streaming static Matter.js ground bodies plus matching canvas draw points.
 * Exposes `bodies` (Matter bodies) and `drawPoints` ({ x, y }[]) for rendering.
 */
export function createTerrain(engine, options = {}) {
  const world = engine.world;
  const seed = options.seed ?? TERRAIN.DEFAULT_SEED;
  const spawnX = options.startX ?? 0;
  const step = TERRAIN.SEGMENT_WIDTH / 2;
  const firstRequiredIndex = Math.floor((spawnX - 2000) / step);
  const segments = new Map();
  const bodies = [];
  let drawPoints = [];
  let firstLoadedIndex = firstRequiredIndex;
  let lastLoadedIndex = null;
  let boundaryWall = null;

  function heightAt(x) {
    return getTerrainHeightAt(x, seed, spawnX);
  }

  function ensureBoundaryWall() {
    if (boundaryWall) return;
    boundaryWall = Bodies.rectangle(
      spawnX - 200,
      TERRAIN.BASE_Y + TERRAIN.GROUND_DEPTH * 2,
      20,
      TERRAIN.GROUND_DEPTH * 8,
      {
        isStatic: true,
        friction: TERRAIN.SEGMENT_FRICTION,
        restitution: 0,
        label: "terrain-boundary",
      }
    );
    bodies.push(boundaryWall);
    Composite.add(world, boundaryWall);
  }

  function clearBodies() {
    for (const body of bodies) {
      Composite.remove(world, body);
    }
    segments.clear();
    bodies.length = 0;
    drawPoints = [];
    firstLoadedIndex = firstRequiredIndex;
    lastLoadedIndex = null;
    boundaryWall = null;
  }

  function addSegment(index) {
    if (segments.has(index)) return;
    const body = buildGroundBody(index, seed, spawnX);
    segments.set(index, body);
    bodies.push(body);
    Composite.add(world, body);
  }

  function pruneSegments(firstIndex, lastIndex) {
    for (const [index, body] of segments.entries()) {
      if (index >= firstIndex && index <= lastIndex) continue;
      Composite.remove(world, body);
      segments.delete(index);
      const bodyIndex = bodies.indexOf(body);
      if (bodyIndex !== -1) bodies.splice(bodyIndex, 1);
    }
  }

  function rebuildDrawPoints(focusX) {
    if (lastLoadedIndex === null) {
      drawPoints = [];
      return;
    }

    const firstVisibleIndex = Math.max(
      firstRequiredIndex,
      Math.floor((focusX - TERRAIN.VIEW_BEHIND) / step)
    );
    const lastVisibleIndex = Math.max(
      firstVisibleIndex,
      Math.min(lastLoadedIndex, Math.ceil((focusX + TERRAIN.VIEW_AHEAD) / step))
    );
    const startX = firstVisibleIndex * step;
    const endX = (lastVisibleIndex + 1) * step;
    const points = [];
    for (let x = startX; x <= endX; x += step) {
      points.push({ x, y: heightAt(x) });
    }
    drawPoints = points;
  }

  function update(focusX = spawnX) {
    ensureBoundaryWall();
    const firstIndex = Math.max(
      firstRequiredIndex,
      Math.floor((focusX - TERRAIN.VIEW_BEHIND) / step)
    );
    const lastIndex = Math.max(
      firstIndex,
      Math.ceil((focusX + 4000) / step)
    );

    if (lastLoadedIndex === null) {
      for (let index = firstIndex; index <= lastIndex; index += 1) {
        addSegment(index);
      }
    } else {
      if (firstIndex < firstLoadedIndex) {
        const firstMissingIndex = Math.min(firstLoadedIndex, lastIndex + 1);
        for (let index = firstIndex; index < firstMissingIndex; index += 1) {
          addSegment(index);
        }
      }
      const firstNewIndex = Math.max(firstIndex, lastLoadedIndex + 1);
      for (let index = firstNewIndex; index <= lastIndex; index += 1) {
        addSegment(index);
      }
    }

    pruneSegments(firstIndex, lastIndex);
    firstLoadedIndex = firstIndex;
    lastLoadedIndex = lastIndex;
    rebuildDrawPoints(focusX);
  }

  function reset(focusX = options.startX ?? 0) {
    clearBodies();
    update(focusX);
  }

  function destroy() {
    clearBodies();
  }

  update(spawnX);

  return {
    seed,
    segments,
    bodies,
    get drawPoints() {
      return drawPoints;
    },
    heightAt,
    getTerrainHeightAt: heightAt,
    draw: (ctx, camera, width, height) =>
      drawTerrain(ctx, drawPoints, camera, width, height, seed, heightAt),
    update,
    reset,
    destroy,
    getRange: () => ({ firstLoadedIndex, lastLoadedIndex }),
  };
}
