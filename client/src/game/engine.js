import Matter from "matter-js";
import { CAMERA, DEFAULT_VEHICLE_ID, GAMEPLAY, getVehicleConfig, PHYSICS, TERRAIN } from "./constants.js";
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
    this.selectedVehicleId = getVehicleConfig(options.selectedVehicleId ?? DEFAULT_VEHICLE_ID).id;

    this.matterEngine = Engine.create({
      gravity: { x: 0, y: PHYSICS.GRAVITY_Y },
      positionIterations: PHYSICS.POSITION_ITERATIONS,
      velocityIterations: PHYSICS.VELOCITY_ITERATIONS,
      constraintIterations: PHYSICS.CONSTRAINT_ITERATIONS,
      // Resting bodies sleep so idle physics produces zero micro-vibration.
      enableSleeping: true,
    });

    this.terrain = createTerrain(this.matterEngine, { seed: this.seed });
    this.truck = createTruck(
      this.matterEngine.world,
      this.spawnX,
      this.terrain.heightAt(this.spawnX),
      getVehicleConfig(this.selectedVehicleId)
    );

    this.keyboard = { gas: false, brake: false };
    this.pointer = { gas: false, brake: false };
    this.accumulator = 0;
    this.status = "ready";
    this.gameOverReason = null;
    this.fuel = GAMEPLAY.INITIAL_FUEL;
    this.health = GAMEPLAY.MAX_HEALTH;
    this.coins = 0;
    this.distanceMeters = 0;
    this.score = 0;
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

  // Keyboard: ArrowRight/D = gas, ArrowLeft/A = brake, R = restart.
  handleKeyDown(code) {
    if (code === "ArrowRight" || code === "KeyD") {
      this.keyboard.gas = true;
      if (this.status === "ready") this.status = "running";
      return true;
    }
    if (code === "ArrowLeft" || code === "KeyA") {
      this.keyboard.brake = true;
      if (this.status === "ready") this.status = "running";
      return true;
    }
    if (code === "KeyR") {
      this.restart();
      return true;
    }
    return false;
  }

  handleKeyUp(code) {
    if (code === "ArrowRight" || code === "KeyD") {
      this.keyboard.gas = false;
      return true;
    }
    if (code === "ArrowLeft" || code === "KeyA") {
      this.keyboard.brake = false;
      return true;
    }
    return false;
  }

  clearKeyboard() {
    this.keyboard.gas = false;
    this.keyboard.brake = false;
  }

  // Pointer flags come from on-screen Gas/Brake buttons via React props.
  setPointerFlag(flag, pressed) {
    if (flag !== "gas" && flag !== "brake") return;
    this.pointer[flag] = Boolean(pressed);
    if (pressed && this.status === "ready") this.status = "running";
  }

  setInput(input = {}) {
    this.setPointerFlag("gas", Boolean(input.gas || input.throttle));
    this.setPointerFlag("brake", Boolean(input.brake));
  }

  getCombinedInput() {
    return {
      gas: this.keyboard.gas || this.pointer.gas,
      brake: this.keyboard.brake || this.pointer.brake,
    };
  }

  setViewport(width, height) {
    this.viewport.width = Math.max(1, width);
    this.viewport.height = Math.max(1, height);
    this.cameraInitialized = false;
    this.updateCamera();
  }

  getHeightAt(x) {
    return this.terrain.heightAt(x);
  }

  getDrawPoints() {
    return this.terrain.drawPoints;
  }

  getPickups() {
    return Array.from(this.pickups.values());
  }

  /**
   * Removes all old truck bodies/constraints and creates a fresh one for the
   * selected vehicle so vehicle switches and restarts never leak Matter bodies.
   */
  rebuildTruck() {
    if (this.truck) {
      this.truck.destroy();
      this.truck = null;
    }
    this.truck = createTruck(
      this.matterEngine.world,
      this.spawnX,
      this.terrain.heightAt(this.spawnX),
      getVehicleConfig(this.selectedVehicleId)
    );
    this.cameraInitialized = false;
    this.updateCamera();
  }

  setVehicle(vehicleId) {
    const config = getVehicleConfig(vehicleId);
    if (config.id === this.selectedVehicleId) return;
    this.selectedVehicleId = config.id;
    this.rebuildTruck();
    this.clearRunState();
    this.emitState();
    if (this.onRestart) this.onRestart(this.getState());
  }

  clearRunState() {
    this.keyboard = { gas: false, brake: false };
    this.pointer = { gas: false, brake: false };
    this.accumulator = 0;
    this.status = "ready";
    this.gameOverReason = null;
    this.fuel = GAMEPLAY.INITIAL_FUEL;
    this.health = GAMEPLAY.MAX_HEALTH;
    this.coins = 0;
    this.distanceMeters = 0;
    this.score = 0;
    this.pickups.clear();
    this.nextPickupIndex = 1;
    this.spawnPickupsAhead(this.spawnX + TERRAIN.VIEW_AHEAD);
  }

  start() {
    if (this.status === "ready" || this.status === "paused") {
      this.status = "running";
      this.emitState();
    }
  }

  pause() {
    if (this.status === "running") {
      this.status = "paused";
      this.accumulator = 0;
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
    this.keyboard = { gas: false, brake: false };
    this.pointer = { gas: false, brake: false };
    this.emitState();
    if (this.onGameOver) this.onGameOver(this.getState());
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

    const activeGas = this.fuel > 0 && input.gas;
    const activeBrake = input.brake;

    // No torque, tilt, or correction forces while idle — the truck rests naturally.
    if (activeGas || activeBrake) {
      this.truck.applyInput({ gas: activeGas, brake: activeBrake });
      this.truck.applyAirTilt(activeGas ? -1 : 1, true);
    }

    if (this.fuel > 0 && input.gas) {
      this.fuel = Math.max(0, this.fuel - GAMEPLAY.FUEL_BURN_PER_STEP);
    }

    Engine.update(this.matterEngine, PHYSICS.FIXED_STEP_MS);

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

  updateCamera() {
    // Camera X follows the truck; Y follows gently so climbs stay framed.
    const targetX = this.truck.chassis.position.x - this.viewport.width * CAMERA.TRUCK_SCREEN_RATIO;
    const targetY = this.truck.chassis.position.y - this.viewport.height * CAMERA.TRUCK_SCREEN_Y_RATIO;

    if (!this.cameraInitialized) {
      this.camera.x = targetX;
      this.camera.y = targetY;
      this.cameraInitialized = true;
      return;
    }

    // Smooth camera follow with no shake or oscillating offset.
    this.camera.x += (targetX - this.camera.x) * CAMERA.SMOOTHING;
    this.camera.y += (targetY - this.camera.y) * CAMERA.SMOOTHING * 0.5;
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
    this.emitState();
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

  emitState() {
    if (this.onStateChange) this.onStateChange(this.getState());
  }

  reset(newSeed, vehicleId) {
    if (vehicleId !== undefined) {
      this.selectedVehicleId = getVehicleConfig(vehicleId).id;
    }
    if (newSeed !== undefined) {
      this.seed = newSeed;
      this.terrain.destroy();
      this.terrain = createTerrain(this.matterEngine, { seed: this.seed });
    } else {
      this.terrain.reset();
    }

    this.rebuildTruck();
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
