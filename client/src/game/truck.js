import Matter from "matter-js";
import { DEFAULT_VEHICLE_ID, getVehicleConfig, PHYSICS, TRUCK } from "./constants.js";

const { Bodies, Body, Composite, Constraint } = Matter;

/**
 * Builds a truck from the selected vehicle config: low-slung chassis,
 * 2 driven wheels, and damped spring suspension constraints.
 */
export function createTruck(world, spawnX, groundY, vehicle = getVehicleConfig(DEFAULT_VEHICLE_ID)) {
  const config = vehicle;
  const wheelY = groundY - config.wheelRadius;
  const { width: chassisWidth, height: chassisHeight } = config.chassisSize;
  // Keep the chassis low and close to the axles for a low combined center of mass.
  const chassisY = wheelY - (chassisHeight / 2 + config.suspensionLength);
  // Soft, well-damped suspension prevents idle/start oscillation and landing hops.
  const suspensionStiffness = Math.min(0.25, Math.max(0.12, config.suspensionStiffness * 0.7));
  const suspensionDamping = Math.min(0.4, Math.max(0.24, config.suspensionDamping));
  // Same negative group keeps chassis and its own wheels from colliding.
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
      frictionAir: TRUCK.CHASSIS_FRICTION_AIR,
      restitution: TRUCK.CHASSIS_RESTITUTION,
      slop: TRUCK.SLOP,
      collisionFilter: { group: truckGroup },
      label: "truck-chassis",
    }
  );

  const wheelOptions = {
    density: config.wheelDensity,
    friction: TRUCK.WHEEL_FRICTION,
    frictionStatic: TRUCK.WHEEL_FRICTION_STATIC,
    frictionAir: TRUCK.WHEEL_FRICTION_AIR,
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

  function applyInput(input = {}) {
    const gas = Boolean(input.gas || input.throttle);
    const reverse = Boolean(input.reverse);
    const brake = Boolean(input.brake);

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
