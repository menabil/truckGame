import Matter from "matter-js";
import { DEFAULT_VEHICLE_ID, getVehicleConfig, PHYSICS, TRUCK } from "./constants.js";

const { Bodies, Body, Composite, Constraint, Sleeping } = Matter;

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawWheel(ctx, wheel, radius) {
  ctx.save();
  ctx.translate(wheel.x, wheel.y);
  ctx.rotate(wheel.angle);

  // Tire
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#0b0f19";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#1e293b";
  ctx.stroke();

  // Rotating tire tread blocks
  const treads = 10;
  for (let index = 0; index < treads; index += 1) {
    ctx.save();
    ctx.rotate((index / treads) * Math.PI * 2);
    ctx.fillStyle = "#334155";
    ctx.fillRect(-3, -radius - 1, 6, 4);
    ctx.restore();
  }

  // Alloy rim
  const rimRadius = radius * 0.6;
  const rimGradient = ctx.createRadialGradient(
    -rimRadius * 0.3,
    -rimRadius * 0.3,
    2,
    0,
    0,
    rimRadius
  );
  rimGradient.addColorStop(0, "#e2e8f0");
  rimGradient.addColorStop(1, "#64748b");
  ctx.beginPath();
  ctx.arc(0, 0, rimRadius, 0, Math.PI * 2);
  ctx.fillStyle = rimGradient;
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Alloy spokes
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  for (let spoke = 0; spoke < 5; spoke += 1) {
    const angle = (spoke / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * rimRadius * 0.85, Math.sin(angle) * rimRadius * 0.85);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#f59e0b";
  ctx.fill();
  ctx.restore();
}

/**
 * Multi-part truck draw helper: cab, cargo bed, windshield, headlights,
 * alloy rims, and rotating tire treads. Deterministic — no time-based jitter.
 */
export function drawTruck(ctx, truckState) {
  const { chassis, wheels, vehicle } = truckState;
  const { width: chassisWidth, height: chassisHeight } = vehicle.chassisSize;
  const { width: cabWidth, height: cabHeight } = vehicle.cabSize;
  const cabOffsetX = -chassisWidth * 0.14;
  const cabOffsetY = -(chassisHeight / 2 + cabHeight / 2 - 2);

  for (const wheel of wheels) {
    drawWheel(ctx, wheel, vehicle.wheelRadius);
  }

  ctx.save();
  ctx.translate(chassis.x, chassis.y);
  ctx.rotate(chassis.angle);

  // Steel underframe
  ctx.fillStyle = "#0f172a";
  roundedRect(ctx, -chassisWidth / 2 - 4, -2, chassisWidth + 8, 10, 3);
  ctx.fill();

  // Cargo bed with side rails
  const bedX = -chassisWidth / 2 + 4;
  const bedY = -chassisHeight / 2 - 13;
  const bedWidth = chassisWidth * 0.42;
  const bedHeight = 14;
  ctx.fillStyle = "#334155";
  roundedRect(ctx, bedX, bedY, bedWidth, bedHeight, 2);
  ctx.fill();
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(bedX + 4, bedY + 5);
  ctx.lineTo(bedX + bedWidth - 4, bedY + 5);
  ctx.moveTo(bedX + 4, bedY + 10);
  ctx.lineTo(bedX + bedWidth - 4, bedY + 10);
  ctx.stroke();
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(bedX - 3, bedY, 4, bedHeight + 3);

  // Main body
  const bodyGradient = ctx.createLinearGradient(0, -chassisHeight / 2, 0, chassisHeight / 2);
  bodyGradient.addColorStop(0, vehicle.cabColor);
  bodyGradient.addColorStop(1, vehicle.color);
  roundedRect(ctx, -chassisWidth / 2, -chassisHeight / 2, chassisWidth, chassisHeight, 5);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Cab shell
  const cabX = cabOffsetX - cabWidth / 2;
  const cabY = cabOffsetY - cabHeight / 2;
  roundedRect(ctx, cabX, cabY, cabWidth, cabHeight, 6);
  ctx.fillStyle = vehicle.cabColor;
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Slanted windshield
  ctx.beginPath();
  ctx.moveTo(cabX + cabWidth - 14, cabY + 4);
  ctx.lineTo(cabX + cabWidth - 3, cabY + 4);
  ctx.lineTo(cabX + cabWidth - 1, cabY + cabHeight - 7);
  ctx.lineTo(cabX + cabWidth - 14, cabY + cabHeight - 7);
  ctx.closePath();
  const glassGradient = ctx.createLinearGradient(0, cabY, 0, cabY + cabHeight);
  glassGradient.addColorStop(0, "#38bdf8");
  glassGradient.addColorStop(1, "#0369a1");
  ctx.fillStyle = glassGradient;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cabX + cabWidth - 11, cabY + 6);
  ctx.lineTo(cabX + cabWidth - 7, cabY + cabHeight - 9);
  ctx.stroke();

  // Side window
  roundedRect(ctx, cabX + 5, cabY + 5, cabWidth - 22, cabHeight - 13, 3);
  ctx.fillStyle = "#0ea5e9";
  ctx.fill();
  ctx.strokeStyle = "#0c4a6e";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Door seam and handle
  ctx.strokeStyle = "rgba(15, 23, 42, 0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cabX + cabWidth - 16, cabY + cabHeight - 2);
  ctx.lineTo(cabX + cabWidth - 16, chassisHeight / 2);
  ctx.stroke();
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(cabX + cabWidth - 22, cabY + cabHeight - 6, 5, 2);

  // Front bumper
  ctx.fillStyle = "#475569";
  roundedRect(ctx, chassisWidth / 2 - 2, chassisHeight / 2 - 8, 9, 8, 2);
  ctx.fill();

  // Headlight with soft static glow
  ctx.fillStyle = "rgba(253, 224, 71, 0.22)";
  ctx.beginPath();
  ctx.arc(chassisWidth / 2 + 4, -chassisHeight / 2 + 5, 12, 0, Math.PI * 2);
  ctx.fill();
  roundedRect(ctx, chassisWidth / 2 - 5, -chassisHeight / 2 + 1, 8, 6, 2);
  ctx.fillStyle = "#fef08a";
  ctx.fill();

  // Rear brake light
  roundedRect(ctx, -chassisWidth / 2 - 3, -chassisHeight / 2 + 2, 5, 6, 1.5);
  ctx.fillStyle = "#ef4444";
  ctx.fill();

  ctx.restore();
}

/**
 * Builds a stable truck from the selected vehicle config: low-slung chassis,
 * 2 wheels, and soft damped suspension constraints with self-collision disabled.
 */
export function createTruck(world, spawnX, groundY, vehicle = getVehicleConfig(DEFAULT_VEHICLE_ID)) {
  const config = vehicle;
  const wheelY = groundY - config.wheelRadius;
  const { width: chassisWidth, height: chassisHeight } = config.chassisSize;
  // Exact suspension rest separation avoids startup preload/oscillation.
  const chassisY = wheelY - (chassisHeight / 2 + config.suspensionLength);
  const suspensionStiffness = Math.min(0.25, Math.max(0.12, config.suspensionStiffness * 0.7));
  const suspensionDamping = Math.min(0.4, Math.max(0.24, config.suspensionDamping));
  // Shared negative group disables collisions between chassis and its own wheels.
  const truckGroup = Body.nextGroup(true);

  const chassis = Bodies.rectangle(
    spawnX,
    chassisY,
    chassisWidth,
    chassisHeight,
    {
      chamfer: { radius: TRUCK.CHASSIS_CHAMFER },
      density: config.chassisDensity,
      friction: TRUCK.CHASSIS_FRICTION,
      frictionStatic: TRUCK.CHASSIS_FRICTION_STATIC,
      frictionAir: Math.max(TRUCK.CHASSIS_FRICTION_AIR, 0.03),
      restitution: 0,
      slop: TRUCK.SLOP,
      collisionFilter: { group: truckGroup },
      label: "truck-chassis",
    }
  );

  const wheelOptions = {
    density: config.wheelDensity,
    friction: TRUCK.WHEEL_FRICTION,
    frictionStatic: TRUCK.WHEEL_FRICTION_STATIC,
    frictionAir: Math.max(TRUCK.WHEEL_FRICTION_AIR, 0.02),
    restitution: 0,
    slop: TRUCK.SLOP,
    collisionFilter: { group: truckGroup },
    label: "truck-wheel",
  };

  const rearWheel = Bodies.circle(
    spawnX - config.wheelBaseHalf,
    wheelY,
    config.wheelRadius,
    wheelOptions
  );

  const frontWheel = Bodies.circle(
    spawnX + config.wheelBaseHalf,
    wheelY,
    config.wheelRadius,
    wheelOptions
  );

  const suspensionOptions = {
    bodyA: chassis,
    stiffness: suspensionStiffness,
    damping: suspensionDamping,
    length: config.suspensionLength,
  };

  const rearSuspension = Constraint.create({
    ...suspensionOptions,
    pointA: { x: -config.wheelBaseHalf, y: chassisHeight / 2 },
    bodyB: rearWheel,
  });

  const frontSuspension = Constraint.create({
    ...suspensionOptions,
    pointA: { x: config.wheelBaseHalf, y: chassisHeight / 2 },
    bodyB: frontWheel,
  });

  const composite = Composite.create({ label: "truck" });
  Composite.add(composite, [
    chassis,
    rearWheel,
    frontWheel,
    rearSuspension,
    frontSuspension,
  ]);
  Composite.add(world, composite);

  const wheels = [rearWheel, frontWheel];
  const spawn = { x: spawnX, y: chassisY, wheelY };
  const vehicleSummary = {
    id: config.id,
    name: config.name,
    color: config.color,
    cabColor: config.cabColor,
    chassisSize: { ...config.chassisSize },
    cabSize: { ...config.cabSize },
    wheelRadius: config.wheelRadius,
  };

  function wake() {
    Sleeping.set(chassis, false);
    for (const wheel of wheels) {
      Sleeping.set(wheel, false);
    }
  }

  function applyInput(input = {}) {
    const gas = Boolean(input.gas || input.throttle);
    const reverse = Boolean(input.reverse);
    const brake = Boolean(input.brake);
    if (!gas && !reverse && !brake) return;

    wake();
    if (gas) {
      for (const wheel of wheels) {
        if (wheel.angularVelocity < TRUCK.MAX_WHEEL_ANGULAR_VELOCITY) {
          wheel.torque += config.enginePower;
        }
      }
    }

    if (reverse) {
      for (const wheel of wheels) {
        if (wheel.angularVelocity > -TRUCK.MAX_WHEEL_ANGULAR_VELOCITY) {
          wheel.torque -= TRUCK.REVERSE_TORQUE;
        }
      }
    }

    if (brake) {
      for (const wheel of wheels) {
        Body.setAngularVelocity(wheel, wheel.angularVelocity * (1 - TRUCK.BRAKE_STRENGTH));
      }
    }
  }

  function applyAirTilt(direction = 0, stabilize = true) {
    if (direction === 0 && !stabilize) return;
    wake();
    if (stabilize) {
      Body.setAngularVelocity(
        chassis,
        chassis.angularVelocity * (1 - TRUCK.AIR_ANGULAR_DAMPING)
      );
    }
    if (direction !== 0) {
      chassis.torque += direction * config.airTiltPower;
    }
  }

  function reset(groundHeight) {
    const targetWheelY = groundHeight - config.wheelRadius;
    const targetChassisY = targetWheelY - (chassisHeight / 2 + config.suspensionLength);

    Body.setPosition(chassis, { x: spawn.x, y: targetChassisY });
    Body.setAngle(chassis, 0);
    Body.setVelocity(chassis, { x: 0, y: 0 });
    Body.setAngularVelocity(chassis, 0);
    chassis.torque = 0;

    Body.setPosition(rearWheel, {
      x: spawn.x - config.wheelBaseHalf,
      y: targetWheelY,
    });
    Body.setPosition(frontWheel, {
      x: spawn.x + config.wheelBaseHalf,
      y: targetWheelY,
    });

    for (const wheel of wheels) {
      Body.setAngle(wheel, 0);
      Body.setVelocity(wheel, { x: 0, y: 0 });
      Body.setAngularVelocity(wheel, 0);
      wheel.torque = 0;
    }
    wake();
  }

  function getState(startX = spawn.x) {
    const velocityX = chassis.velocity.x;
    const pixelsPerSecond = velocityX * (1000 / PHYSICS.FIXED_STEP_MS);
    const metersPerSecond = pixelsPerSecond / PHYSICS.PIXELS_PER_METER;

    return {
      vehicle: vehicleSummary,
      chassis: {
        x: chassis.position.x,
        y: chassis.position.y,
        angle: chassis.angle,
        velocityX,
        velocityY: chassis.velocity.y,
      },
      wheels: wheels.map((wheel) => ({
        x: wheel.position.x,
        y: wheel.position.y,
        angle: wheel.angle,
        radius: config.wheelRadius,
      })),
      speedKmh: Math.round(Math.abs(metersPerSecond) * 3.6),
      distanceMeters: Math.max(0, Math.round((chassis.position.x - startX) / PHYSICS.PIXELS_PER_METER)),
    };
  }

  function destroy() {
    Composite.remove(world, composite);
    Composite.clear(composite, false);
  }

  return {
    composite,
    chassis,
    wheels,
    vehicle: vehicleSummary,
    spawn,
    applyInput,
    applyAirTilt,
    reset,
    getState,
    destroy,
  };
}
