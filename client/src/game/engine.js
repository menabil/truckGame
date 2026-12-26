import Matter from "matter-js";
import {
  CAMERA,
  DEFAULT_VEHICLE_ID,
  GAMEPLAY,
  getVehicleConfig,
  INPUT_KEYS,
  PHYSICS,
  REPLAY,
  TERRAIN,
} from "./constants.js";
import { createTerrain } from "./terrain.js";
import { createTruck } from "./truck.js";

const { Engine, Events } = Matter;

const PICKUP_SPACING = 420;
const COIN_SCORE = 25;
const FUEL_REFILL = 28;
const PICKUP_RADIUS = 15;
const PICKUP_REACH = 34;

function pickupPosition(index, terrain) {
  const x = 340 + index * PICKUP_SPACING;
  const type = index % 3 === 2 ? "fuel" : "coin";
  const hover = type === "coin" ? 42 + Math.sin(index * 1.7) * 8 : 34;
  return { index, type, x, y: terrain.heightAt(x) - hover, radius: PICKUP_RADIUS };
}

/**
 * Owns the Matter.js game loop, camera X follow, keyboard + pointer input,
 * fuel drain, coin/fuel pickups, and flip / gameOver / restart callbacks.
 */
export class GameEngine {
  constructor(options = {}) {
    this.onStateChange = typeof options.onStateChange === "function" ? options.onStateChange : null;
    this.onGameOver = typeof options.onGameOver === "function" ? options.onGameOver : null;
    this.onRestart = typeof options.onRestart === "function" ? options.onRestart : null;
    this.onPickup = typeof options.onPickup === "function" ? options.onPickup : null;

    this.viewport = {
      width: options.canvasWidth ?? 800,
      height: options.canvasHeight ?? 480,
    };
    this.seed = options.seed ?? TERRAIN.DEFAULT_SEED;
    this.spawnX = options.spawnX ?? 140;
    this.vehicleConfig = getVehicleConfig(options.selectedVehicleId ?? DEFAULT_VEHICLE_ID);
    this.selectedVehicleId = this.vehicleConfig.id;

    this.matterEngine = Engine.create({
      gravity: { x: 0, y: PHYSICS.GRAVITY_Y },
      positionIterations: PHYSICS.POSITION_ITERATIONS,
      velocityIterations: PHYSICS.VELOCITY_ITERATIONS,
      constraintIterations: PHYSICS.CONSTRAINT_ITERATIONS,
      // Resting bodies sleep so idle physics produces zero micro-vibration.
      enableSleeping: true,
    });

    this.terrain = createTerrain(this.matterEngine, { seed: this.seed, startX: this.spawnX });
    this.truck = createTruck(
      this.matterEngine.world,
      this.spawnX,
      this.terrain.getTerrainHeightAt(this.spawnX),
      this.vehicleConfig,
      this.terrain.getTerrainHeightAt
    );
    this.isIdleLocked = false;
    this.setIdleLocked(true);

    this.keyboard = { gas: false, brake: false, reverse: false, pause: false };
    this.pointer = { gas: false, brake: false };
    this.accumulator = 0;
    this.status = "ready";
    this.gameOverReason = null;
    this.fuel = GAMEPLAY.INITIAL_FUEL;
    this.health = GAMEPLAY.MAX_HEALTH;
    this.coins = 0;
    this.distanceMeters = 0;
    this.score = 0;
    this.inputHistory = [];
    this.replayComplete = true;
    this.pauseResetPending = false;
    this.pickups = new Map();
    this.nextPickupIndex = 1;
    this.camera = { x: 0, y: 0 };
    this.cameraInitialized = false;

    this.handleCollisionStart = this.handleCollisionStart.bind(this);
    Events.on(this.matterEngine, "collisionStart", this.handleCollisionStart);

    this.spawnPickupsAhead(this.spawnX + TERRAIN.VIEW_AHEAD);
    this.updateCamera();
    this.emitState();
  }

  handleCollisionStart(event) {
    if (this.status !== "running") return;

    for (const pair of event.pairs) {
      const labels = [pair.bodyA.label, pair.bodyB.label];
      if (!labels.includes("truck-chassis") || !labels.includes("terrain")) continue;

      const impactSpeed = Math.hypot(
        this.truck.chassis.velocity.x,
        this.truck.chassis.velocity.y
      );

      if (impactSpeed > GAMEPLAY.IMPACT_DAMAGE_THRESHOLD) {
        this.health = Math.max(
          0,
          this.health - (impactSpeed - GAMEPLAY.IMPACT_DAMAGE_THRESHOLD) * GAMEPLAY.IMPACT_DAMAGE_SCALE
        );
        if (this.health <= 0) {
          this.triggerGameOver("wrecked");
        }
      }
    }
  }

  // Keyboard: configured throttle/brake keys, P/Space pause, and R restart.
  handleKeyDown(code) {
    if (INPUT_KEYS.THROTTLE.includes(code)) {
      if (this.status === "paused" || this.status === "gameOver") return true;
      if (this.status === "ready") this.start();
      this.setIdleLocked(false);
      this.keyboard.gas = true;
      return true;
    }
    if (INPUT_KEYS.BRAKE.includes(code)) {
      if (this.status === "paused" || this.status === "gameOver") return true;
      if (this.status === "ready") this.start();
      this.setIdleLocked(false);
      this.keyboard.brake = true;
      return true;
    }
    if (INPUT_KEYS.REVERSE.includes(code)) {
      if (this.status === "paused" || this.status === "gameOver") return true;
      if (this.status === "ready") this.start();
      this.setIdleLocked(false);
      this.keyboard.reverse = true;
      return true;
    }
    if (code === "Space" || code === "KeyP") {
      if (!this.keyboard.pause) {
        this.keyboard.pause = true;
        if (this.status === "running") this.pause();
        else if (this.status === "paused") this.resume();
      }
      return true;
    }
    if (code === "KeyR") {
      this.restart();
      return true;
    }
    return false;
  }

  handleKeyUp(code) {
    if (INPUT_KEYS.THROTTLE.includes(code)) {
      this.keyboard.gas = false;
      return true;
    }
    if (INPUT_KEYS.BRAKE.includes(code)) {
      this.keyboard.brake = false;
      return true;
    }
    if (INPUT_KEYS.REVERSE.includes(code)) {
      this.keyboard.reverse = false;
      return true;
    }
    if (code === "Space" || code === "KeyP") {
      this.keyboard.pause = false;
      return true;
    }
    return false;
  }

  clearKeyboard() {
    this.keyboard.gas = false;
    this.keyboard.brake = false;
    this.keyboard.reverse = false;
    this.keyboard.pause = false;
  }

  // Pointer flags are driven by the on-screen Gas/Brake controls.
  setPointerFlag(flag, pressed) {
    if (flag !== "gas" && flag !== "brake") return;
    if (pressed && (this.status === "paused" || this.status === "gameOver")) return;
    if (pressed && this.status === "ready") this.start();
    this.pointer[flag] = Boolean(pressed);
    if (pressed) {
      this.setIdleLocked(false);
    }
  }

  setInput(input = {}) {
    this.setPointerFlag("gas", Boolean(input.gas || input.throttle));
    this.setPointerFlag("brake", Boolean(input.brake));
  }

  getCombinedInput() {
    return {
      gas: this.keyboard.gas || this.pointer.gas,
      brake: this.keyboard.brake || this.pointer.brake,
      reverse: this.keyboard.reverse,
    };
  }

  setIdleLocked(locked) {
    this.isIdleLocked = Boolean(locked);
    this.truck.setIdleLocked(this.isIdleLocked);
  }

  setViewport(width, height) {
    this.viewport.width = Math.max(1, width);
    this.viewport.height = Math.max(1, height);
    if (!this.isIdleLocked) {
      this.cameraInitialized = false;
      this.updateCamera();
    }
  }

  getHeightAt(x) {
    return this.terrain.heightAt(x);
  }

  getDrawPoints() {
    return this.terrain.drawPoints;
  }

  drawTerrain(ctx, width, height) {
    this.terrain.draw(ctx, this.camera, width, height);
  }

  getPickups() {
    return Array.from(this.pickups.values());
  }

  /**
   * Removes all old truck bodies/constraints and creates a fresh one for the
   * selected vehicle so vehicle switches and restarts never leak Matter bodies.
   */
  rebuildWorldAtSpawn() {
    if (this.truck) {
      this.truck.destroy();
      this.truck = null;
    }
    if (this.terrain) {
      this.terrain.destroy();
      this.terrain = null;
    }

    this.terrain = createTerrain(this.matterEngine, {
      seed: this.seed,
      startX: this.spawnX,
    });
    this.truck = createTruck(
      this.matterEngine.world,
      this.spawnX,
      this.terrain.getTerrainHeightAt(this.spawnX),
      this.vehicleConfig,
      this.terrain.getTerrainHeightAt
    );
    this.truck.setIdleLocked(this.isIdleLocked);
    this.cameraInitialized = false;
    this.updateCamera();
  }

  setVehicle(vehicleId) {
    const config = getVehicleConfig(vehicleId);
    if (config.id === this.selectedVehicleId) return;
    this.vehicleConfig = config;
    this.selectedVehicleId = config.id;
    this.rebuildWorldAtSpawn();
    this.clearRunState();
    this.emitState();
    if (this.onRestart) this.onRestart(this.getState());
  }

  clearRunState() {
    this.keyboard = { gas: false, brake: false, reverse: false, pause: false };
    this.pointer = { gas: false, brake: false };
    this.accumulator = 0;
    this.status = "ready";
    this.gameOverReason = null;
    this.fuel = GAMEPLAY.INITIAL_FUEL;
    this.health = GAMEPLAY.MAX_HEALTH;
    this.coins = 0;
    this.distanceMeters = 0;
    this.score = 0;
    this.inputHistory = [];
    this.replayComplete = true;
    this.pauseResetPending = false;
    this.pickups.clear();
    this.nextPickupIndex = 1;
    this.spawnPickupsAhead(this.spawnX + TERRAIN.VIEW_AHEAD);
    this.setIdleLocked(true);
  }

  start() {
    if (this.status === "ready") {
      this.rebuildWorldAtSpawn();
      this.clearRunState();
      this.status = "running";
      this.emitState();
    } else if (this.status === "paused") {
      this.status = "running";
      this.emitState();
    }
  }

  pause() {
    if (this.status === "running") {
      this.status = "paused";
      this.accumulator = 0;
      this.keyboard.gas = false;
      this.keyboard.brake = false;
      this.keyboard.reverse = false;
      this.pointer = { gas: false, brake: false };
      this.setIdleLocked(true);
      this.pauseResetPending = true;
      this.emitState();
    }
  }

  resume() {
    if (this.status === "paused") {
      this.status = "running";
      this.emitState();
    }
  }

  triggerGameOver(reason) {
    if (this.status === "gameOver") return;
    this.status = "gameOver";
    this.gameOverReason = reason;
    this.keyboard = { gas: false, brake: false, reverse: false, pause: false };
    this.pointer = { gas: false, brake: false };
    this.isIdleLocked = true;
    this.emitState();
    if (this.onGameOver) {
      this.onGameOver({ ...this.getState(), replay: this.getReplay() });
    }
  }

  spawnPickupsAhead(focusX) {
    let index = this.nextPickupIndex;
    let candidate = pickupPosition(index, this.terrain);
    while (candidate.x <= focusX) {
      this.pickups.set(index, candidate);
      index += 1;
      candidate = pickupPosition(index, this.terrain);
    }
    this.nextPickupIndex = index;
  }

  prunePickups(focusX) {
    const cutoff = focusX - TERRAIN.VIEW_BEHIND;
    for (const [index, pickup] of this.pickups.entries()) {
      if (pickup.x < cutoff) this.pickups.delete(index);
    }
  }

  checkPickups() {
    const targets = [this.truck.chassis, ...this.truck.wheels];

    for (const [index, pickup] of this.pickups.entries()) {
      for (const body of targets) {
        const distance = Math.hypot(
          body.position.x - pickup.x,
          body.position.y - pickup.y
        );
        if (distance > pickup.radius + PICKUP_REACH) continue;

        if (pickup.type === "coin") {
          this.coins += 1;
        } else {
          this.fuel = Math.min(GAMEPLAY.INITIAL_FUEL, this.fuel + FUEL_REFILL);
        }
        this.pickups.delete(index);
        if (this.onPickup) this.onPickup(pickup.type);
        break;
      }
    }
  }

  fixedUpdate() {
    const input = this.getCombinedInput();
    let inputMask = 0;
    if (input.gas) inputMask |= REPLAY.INPUT.GAS;
    if (input.brake) inputMask |= REPLAY.INPUT.BRAKE;
    if (input.reverse) inputMask |= REPLAY.INPUT.REVERSE;
    if (this.pauseResetPending) inputMask |= REPLAY.INPUT.PAUSE_RESET;
    if (this.inputHistory.length < REPLAY.MAX_STEPS) {
      this.inputHistory.push(inputMask);
    } else {
      this.replayComplete = false;
    }
    this.pauseResetPending = false;

    if (input.gas || input.brake || input.reverse) {
      this.setIdleLocked(false);
    } else if (
      Math.hypot(this.truck.chassis.velocity.x, this.truck.chassis.velocity.y) <= 0.08 &&
      Math.abs(this.truck.chassis.angularVelocity) <= 0.008
    ) {
      this.setIdleLocked(true);
    }

    const speedKmh =
      Math.abs(this.truck.chassis.velocity.x) *
      (1000 / PHYSICS.FIXED_STEP_MS / PHYSICS.PIXELS_PER_METER) *
      3.6;

    const activeGas =
      this.fuel > 0 &&
      input.gas &&
      speedKmh < this.vehicleConfig.maxSpeed;
    const activeBrake = input.brake;
    const activeReverse = input.reverse && speedKmh < this.vehicleConfig.maxSpeed;
    const isGrounded = this.truck.wheels.some(
      (wheel) =>
        wheel.position.y + this.vehicleConfig.wheelRadius >=
        this.terrain.getTerrainHeightAt(wheel.position.x) - 3
    );

    // No torque, tilt, or correction forces while idle — the truck rests naturally.
    if (activeGas || activeBrake || activeReverse) {
      this.truck.applyInput({ gas: activeGas, brake: activeBrake, reverse: activeReverse });
      if (activeBrake && !isGrounded) this.truck.applyAirTilt(1, true);
    }

    if (this.fuel > 0 && input.gas) {
      this.fuel = Math.max(0, this.fuel - GAMEPLAY.FUEL_BURN_PER_STEP);
    }

    if (this.isIdleLocked) {
      this.truck.setIdleLocked(true);
    } else {
      this.terrain.update(this.truck.chassis.position.x);
      Engine.update(this.matterEngine, PHYSICS.FIXED_STEP_MS);
      this.truck.clampSuspensionTravel();
      this.truck.clampAngularVelocity();
      if (!input.gas && !input.brake && !input.reverse) this.truck.stabilizeIdle();
    }

    const snapshot = this.truck.getState(this.spawnX);
    this.distanceMeters = snapshot.distanceMeters;
    this.score = this.distanceMeters * GAMEPLAY.SCORE_PER_METER + this.coins * COIN_SCORE;

    this.terrain.update(snapshot.chassis.x);
    this.spawnPickupsAhead(snapshot.chassis.x + TERRAIN.VIEW_AHEAD);
    this.prunePickups(snapshot.chassis.x);
    this.checkPickups();

    if (Math.abs(snapshot.chassis.angle) > GAMEPLAY.CRASH_ANGLE_RADIANS) {
      this.triggerGameOver("flipped");
    } else if (this.fuel <= 0 && snapshot.speedKmh < 2) {
      this.triggerGameOver("out_of_fuel");
    }
  }

  replayStep(inputMask) {
    const validMask =
      REPLAY.INPUT.GAS |
      REPLAY.INPUT.BRAKE |
      REPLAY.INPUT.REVERSE |
      REPLAY.INPUT.PAUSE_RESET;
    if (this.status !== "running" || !Number.isInteger(inputMask) || inputMask & ~validMask) {
      return false;
    }

    if (inputMask & REPLAY.INPUT.PAUSE_RESET) {
      this.setIdleLocked(true);
      this.accumulator = 0;
    }
    this.pauseResetPending = false;
    this.keyboard = {
      gas: Boolean(inputMask & REPLAY.INPUT.GAS),
      brake: Boolean(inputMask & REPLAY.INPUT.BRAKE),
      reverse: Boolean(inputMask & REPLAY.INPUT.REVERSE),
      pause: false,
    };
    this.pointer = { gas: false, brake: false };
    this.fixedUpdate();
    return true;
  }

  updateCamera() {
    const targetCameraX = this.truck.chassis.position.x - this.viewport.width * 0.30;
    const targetCameraY = this.truck.chassis.position.y - this.viewport.height * 0.55;

    if (!this.cameraInitialized) {
      this.camera.x = targetCameraX;
      this.camera.y = targetCameraY;
      this.cameraInitialized = true;
      return;
    }

    if (this.isIdleLocked) return;
    this.camera.x += (targetCameraX - this.camera.x) * CAMERA.SMOOTHING;
    this.camera.y += (targetCameraY - this.camera.y) * CAMERA.SMOOTHING;
  }

  step(deltaMs) {
    if (this.status === "running") {
      const maxDelta = PHYSICS.FIXED_STEP_MS * PHYSICS.MAX_SUBSTEPS;
      const clampedDelta = Math.min(Math.max(deltaMs, 0), maxDelta);
      this.accumulator = Math.min(this.accumulator + clampedDelta, maxDelta);

      let substeps = 0;
      while (this.accumulator >= PHYSICS.FIXED_STEP_MS && substeps < PHYSICS.MAX_SUBSTEPS) {
        this.fixedUpdate();
        this.accumulator -= PHYSICS.FIXED_STEP_MS;
        substeps += 1;
        if (this.status !== "running") break;
      }
    }

    this.updateCamera();
    if (this.status === "running") this.emitState();
  }

  getState() {
    const truckState = this.truck.getState(this.spawnX);
    return {
      status: this.status,
      reason: this.gameOverReason,
      vehicleId: this.selectedVehicleId,
      speedKmh: truckState.speedKmh,
      distanceMeters: this.distanceMeters,
      score: this.score,
      coins: this.coins,
      fuel: Math.ceil(this.fuel),
      health: Math.ceil(this.health),
      camera: { ...this.camera },
      truck: truckState,
      input: this.getCombinedInput(),
    };
  }

  getReplay() {
    return {
      version: REPLAY.VERSION,
      seed: this.seed,
      vehicleId: this.selectedVehicleId,
      complete: this.replayComplete,
      inputs: Uint8Array.from(this.inputHistory),
    };
  }

  emitState() {
    if (this.onStateChange) this.onStateChange(this.getState());
  }

  reset(newSeed, vehicleId) {
    if (vehicleId !== undefined) {
      this.vehicleConfig = getVehicleConfig(vehicleId);
      this.selectedVehicleId = this.vehicleConfig.id;
    }
    if (newSeed !== undefined) this.seed = newSeed;
    this.rebuildWorldAtSpawn();
    this.clearRunState();
    this.emitState();
  }

  restart(newSeed, vehicleId) {
    this.reset(newSeed, vehicleId);
    if (this.onRestart) this.onRestart(this.getState());
  }

  destroy() {
    Events.off(this.matterEngine, "collisionStart", this.handleCollisionStart);
    this.truck.destroy();
    this.terrain.destroy();
    Engine.clear(this.matterEngine);
  }
}
