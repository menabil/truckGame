/**
 * Shared gameplay, physics, vehicle, camera, and rendering constants.
 * All values are plain JavaScript — no TypeScript.
 */

export const PHYSICS = {
  GRAVITY_Y: 1.15,
  FIXED_STEP_MS: 1000 / 60,
  MAX_SUBSTEPS: 5,
  POSITION_ITERATIONS: 10,
  VELOCITY_ITERATIONS: 8,
  CONSTRAINT_ITERATIONS: 4,
  PIXELS_PER_METER: 32,
};

export const VEHICLES = [
  {
    id: "trail-pickup",
    name: "Trail Pickup",
    tagline: "Balanced hill climber",
    price: "FREE",
    wheelRadius: 22,
    chassisSize: { width: 114, height: 24 },
    cabSize: { width: 42, height: 28 },
    chassisDensity: 0.0052,
    wheelDensity: 0.0032,
    wheelBaseHalf: 47,
    suspensionLength: 12,
    suspensionStiffness: 0.28,
    suspensionDamping: 0.42,
    enginePower: 0.22,
    airTiltPower: 0.12,
    color: "#f97316",
    cabColor: "#fb923c",
  },
  {
    id: "heavy-hauler",
    name: "Heavy Hauler",
    tagline: "High traction, planted ride",
    price: "FREE",
    wheelRadius: 25,
    chassisSize: { width: 136, height: 28 },
    cabSize: { width: 46, height: 32 },
    chassisDensity: 0.0072,
    wheelDensity: 0.0045,
    wheelBaseHalf: 56,
    suspensionLength: 11,
    suspensionStiffness: 0.24,
    suspensionDamping: 0.5,
    enginePower: 0.3,
    airTiltPower: 0.16,
    color: "#eab308",
    cabColor: "#fde047",
  },
  {
    id: "dune-buggy",
    name: "Dune Buggy",
    tagline: "Light and nimble",
    price: "FREE",
    wheelRadius: 20,
    chassisSize: { width: 102, height: 20 },
    cabSize: { width: 36, height: 24 },
    chassisDensity: 0.0038,
    wheelDensity: 0.0026,
    wheelBaseHalf: 44,
    suspensionLength: 14,
    suspensionStiffness: 0.3,
    suspensionDamping: 0.36,
    enginePower: 0.19,
    airTiltPower: 0.1,
    color: "#38bdf8",
    cabColor: "#7dd3fc",
  },
];

export const DEFAULT_VEHICLE_ID = VEHICLES[0].id;

export function getVehicleConfig(vehicleId) {
  return VEHICLES.find((vehicle) => vehicle.id === vehicleId) || VEHICLES[0];
}

export const TRUCK = {
  CHASSIS_FRICTION: 0.25,
  CHASSIS_FRICTION_STATIC: 0.4,
  CHASSIS_FRICTION_AIR: 0.022,
  CHASSIS_RESTITUTION: 0.01,
  CHASSIS_CHAMFER: 5,
  WHEEL_FRICTION: 0.78,
  WHEEL_FRICTION_STATIC: 0.9,
  WHEEL_FRICTION_AIR: 0.015,
  WHEEL_RESTITUTION: 0.01,
  REVERSE_TORQUE: 0.12,
  BRAKE_STRENGTH: 0.2,
  MAX_WHEEL_ANGULAR_VELOCITY: 0.3,
  AIR_ANGULAR_DAMPING: 0.06,
  SLOP: 0.08,
};

export const TERRAIN = {
  SEGMENT_WIDTH: 48,
  SEAM_OVERLAP: 5,
  SEAM_CHAMFER: 3,
  GROUND_DEPTH: 320,
  BASE_Y: 360,
  HILL_AMPLITUDE: 32,
  ROLL_AMPLITUDE: 14,
  BUMP_AMPLITUDE: 3,
  HILL_WAVELENGTH: 2200,
  ROLL_WAVELENGTH: 760,
  BUMP_WAVELENGTH: 220,
  SEGMENT_FRICTION: 0.8,
  SEGMENT_FRICTION_STATIC: 0.5,
  SEGMENT_RESTITUTION: 0,
  SEGMENT_SLOP: 0.1,
  DEFAULT_SEED: 1337,
  START_FLAT_LENGTH: 620,
  VIEW_AHEAD: 1600,
  VIEW_BEHIND: 700,
};

export const CAMERA = {
  TRUCK_SCREEN_RATIO: 0.32,
  TRUCK_SCREEN_Y_RATIO: 0.58,
  SMOOTHING: 0.09,
  PARALLAX_FACTOR: 0.22,
};

export const GAMEPLAY = {
  INITIAL_FUEL: 100,
  FUEL_BURN_PER_STEP: 0.018,
  SCORE_PER_METER: 10,
  CRASH_ANGLE_RADIANS: 1.4,
  IMPACT_DAMAGE_THRESHOLD: 8.5,
  IMPACT_DAMAGE_SCALE: 0.75,
  MAX_HEALTH: 100,
};

export const COLORS = {
  SKY_TOP: "#090b14",
  SKY_BOTTOM: "#131a2b",
  MOUNTAIN_FAR: "#1a2236",
  MOUNTAIN_NEAR: "#222d45",
  GROUND_FILL: "#1e293b",
  GROUND_DEEP: "#111827",
  GROUND_EDGE: "#f59e0b",
  GROUND_TEXTURE: "#334155",
  CHASSIS: "#f97316",
  CHASSIS_DARK: "#c2410c",
  CAB: "#fb923c",
  WINDOW: "#0ea5e9",
  WHEEL: "#0f172a",
  WHEEL_RIM: "#94a3b8",
  WHEEL_HUB: "#f59e0b",
  DUST: "rgba(245, 158, 11, 0.45)",
};

export const INPUT_KEYS = {
  THROTTLE: ["ArrowRight", "KeyD", "ArrowUp", "KeyW"],
  BRAKE: ["ArrowLeft", "KeyA", "ArrowDown", "KeyS"],
  RESET: ["KeyR"],
};
