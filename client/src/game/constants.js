/**
 * Shared gameplay, physics, vehicle, camera, and rendering constants.
 * All values are plain JavaScript — no TypeScript.
 */

export const PHYSICS = {
  GRAVITY_Y: 1.15,
  FIXED_STEP_MS: 1000 / 60,
  MAX_SUBSTEPS: 5,
  POSITION_ITERATIONS: 12,
  VELOCITY_ITERATIONS: 8,
  CONSTRAINT_ITERATIONS: 8,
  PIXELS_PER_METER: 32,
};

export const VEHICLES = [
  {
    id: "truck",
    name: "Truck",
    tagline: "Medium speed · Heavy torque",
    price: "FREE",
    chassisSize: { width: 150, height: 34 },
    cabSize: { width: 48, height: 38 },
    wheelRadius: 26,
    wheelOffsetX: 53,
    suspensionY: 35,
    suspensionLength: 13,
    minSuspensionLength: 8,
    maxSuspensionLength: 18,
    suspensionStiffness: 0.52,
    suspensionDamping: 0.48,
    chassisClearance: 48,
    centerOfMassOffsetY: 4,
    chassisDensity: 0.0072,
    wheelDensity: 0.0045,
    chassisFriction: 0.28,
    wheelFriction: 0.84,
    torque: 0.55,
    maxSpeed: 36,
    maxWheelAngularVelocity: 0.28,
    maxChassisAngularVelocity: 0.18,
    airTilt: 0.1,
    maxAirTilt: 0.1,
    color: "#e87924",
    cabColor: "#f59e0b",
  },
  {
    id: "bus",
    name: "Bus",
    tagline: "Moderate speed · Smooth ride",
    price: "FREE",
    chassisSize: { width: 206, height: 38 },
    cabSize: { width: 0, height: 0 },
    wheelRadius: 25,
    wheelOffsetX: 80,
    suspensionY: 35,
    suspensionLength: 14,
    minSuspensionLength: 9,
    maxSuspensionLength: 19,
    suspensionStiffness: 0.46,
    suspensionDamping: 0.58,
    chassisClearance: 49,
    centerOfMassOffsetY: 6,
    chassisDensity: 0.0065,
    wheelDensity: 0.0042,
    chassisFriction: 0.3,
    wheelFriction: 0.86,
    torque: 0.45,
    maxSpeed: 30,
    maxWheelAngularVelocity: 0.24,
    maxChassisAngularVelocity: 0.12,
    airTilt: 0.055,
    maxAirTilt: 0.06,
    color: "#2563eb",
    cabColor: "#60a5fa",
  },
  {
    id: "car",
    name: "Car",
    tagline: "Fast acceleration · Agile",
    price: "FREE",
    chassisSize: { width: 124, height: 22 },
    cabSize: { width: 66, height: 30 },
    wheelRadius: 19,
    wheelOffsetX: 43,
    suspensionY: 24,
    suspensionLength: 10,
    minSuspensionLength: 6,
    maxSuspensionLength: 14,
    suspensionStiffness: 0.54,
    suspensionDamping: 0.52,
    chassisClearance: 34,
    centerOfMassOffsetY: 2,
    chassisDensity: 0.0042,
    wheelDensity: 0.0028,
    chassisFriction: 0.23,
    wheelFriction: 0.74,
    torque: 0.5,
    maxSpeed: 48,
    maxWheelAngularVelocity: 0.38,
    maxChassisAngularVelocity: 0.22,
    airTilt: 0.12,
    maxAirTilt: 0.15,
    color: "#dc2626",
    cabColor: "#f87171",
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

export const REPLAY = {
  VERSION: 1,
  MAX_STEPS: 20000,
  INPUT: {
    GAS: 1,
    BRAKE: 2,
    REVERSE: 4,
    PAUSE_RESET: 8,
  },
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
  BRAKE: ["ArrowLeft", "KeyA"],
  REVERSE: ["ArrowDown", "KeyS"],
  RESET: ["KeyR"],
};
