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

  const tireGradient = ctx.createRadialGradient(-radius * 0.3, -radius * 0.35, 2, 0, 0, radius);
  tireGradient.addColorStop(0, "#475569");
  tireGradient.addColorStop(0.35, "#1f2937");
  tireGradient.addColorStop(0.78, "#090d15");
  tireGradient.addColorStop(1, "#020408");
  const tireStrokeWidth = Math.max(2, radius * 0.1);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = tireGradient;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, radius - tireStrokeWidth / 2, 0, Math.PI * 2);
  ctx.lineWidth = tireStrokeWidth;
  ctx.strokeStyle = "#020408";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const treads = 14;
  for (let index = 0; index < treads; index += 1) {
    ctx.save();
    ctx.rotate((index / treads) * Math.PI * 2);
    ctx.fillStyle = index % 2 === 0 ? "#334155" : "#1e293b";
    roundedRect(ctx, -radius * 0.12, -radius + 1, radius * 0.24, radius * 0.16, 1.5);
    ctx.fill();
    ctx.restore();
  }

  const rimRadius = radius * 0.62;
  const rimDepth = ctx.createRadialGradient(0, 0, rimRadius * 0.55, 0, 0, rimRadius);
  rimDepth.addColorStop(0, "#020617");
  rimDepth.addColorStop(0.72, "#334155");
  rimDepth.addColorStop(1, "#020617");
  ctx.beginPath();
  ctx.arc(0, 0, rimRadius + 2, 0, Math.PI * 2);
  ctx.fillStyle = rimDepth;
  ctx.fill();

  const rimGradient = ctx.createRadialGradient(
    -rimRadius * 0.34,
    -rimRadius * 0.36,
    2,
    0,
    0,
    rimRadius
  );
  rimGradient.addColorStop(0, "#e2e8f0");
  rimGradient.addColorStop(0.5, "#94a3b8");
  rimGradient.addColorStop(0.82, "#475569");
  rimGradient.addColorStop(1, "#cbd5e1");
  ctx.beginPath();
  ctx.arc(0, 0, rimRadius, 0, Math.PI * 2);
  ctx.fillStyle = rimGradient;
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = Math.max(1.5, radius * 0.08);
  for (let spoke = 0; spoke < 6; spoke += 1) {
    const angle = (spoke / 6) * Math.PI * 2;
    const inner = rimRadius * 0.22;
    const outer = rimRadius * 0.84;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle + 0.12) * outer, Math.sin(angle + 0.12) * outer);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.12, 0, Math.PI * 2);
  const hubGradient = ctx.createRadialGradient(-2, -2, 1, 0, 0, radius * 0.12);
  hubGradient.addColorStop(0, "#f8fafc");
  hubGradient.addColorStop(1, "#64748b");
  ctx.fillStyle = hubGradient;
  ctx.fill();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawGroundShadow(ctx, chassis, vehicle) {
  const { width } = vehicle.chassisSize;
  const centerY = vehicle.suspensionY + vehicle.suspensionLength + vehicle.wheelRadius * 0.65;
  ctx.save();
  ctx.translate(chassis.x, chassis.y);
  ctx.rotate(chassis.angle);
  ctx.translate(0, -(vehicle.centerOfMassOffsetY || 0));
  const shadow = ctx.createRadialGradient(0, centerY, 2, 0, centerY, width * 0.52);
  shadow.addColorStop(0, "rgba(2, 6, 23, 0.55)");
  shadow.addColorStop(0.65, "rgba(2, 6, 23, 0.28)");
  shadow.addColorStop(1, "rgba(2, 6, 23, 0)");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(0, centerY, width * 0.52, vehicle.wheelRadius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function beginChassisLayer(ctx, chassis, vehicle) {
  ctx.save();
  ctx.translate(chassis.x, chassis.y);
  ctx.rotate(chassis.angle);
  ctx.translate(0, -(vehicle.centerOfMassOffsetY || 0));
}

function drawWheelWells(ctx, vehicle, color = "#020617") {
  const wellY = vehicle.suspensionY + vehicle.suspensionLength;
  for (const x of [-vehicle.wheelOffsetX, vehicle.wheelOffsetX]) {
    const radius = vehicle.wheelRadius + 4;
    const well = ctx.createLinearGradient(0, wellY - radius, 0, wellY);
    well.addColorStop(0, "#020617");
    well.addColorStop(1, color);
    ctx.beginPath();
    ctx.arc(x, wellY, radius, Math.PI, Math.PI * 2);
    ctx.lineTo(x - radius, wellY);
    ctx.closePath();
    ctx.fillStyle = well;
    ctx.fill();
  }
}

function drawWheelSet(ctx, wheels, vehicle) {
  for (const wheel of wheels) drawWheel(ctx, wheel, vehicle.wheelRadius);
}

function drawWheelArchTrim(ctx, vehicle, color) {
  const wheelY = vehicle.suspensionY + vehicle.suspensionLength;
  for (const x of [-vehicle.wheelOffsetX, vehicle.wheelOffsetX]) {
    ctx.beginPath();
    ctx.arc(x, wheelY, vehicle.wheelRadius + 2, Math.PI, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, wheelY, vehicle.wheelRadius + 5, Math.PI, Math.PI * 2);
    ctx.strokeStyle = "rgba(226, 232, 240, 0.22)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawHeadlamp(ctx, x, y, width, height, color = "#fff7c2") {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  roundedRect(ctx, x, y, width, height, Math.min(3, height / 2));
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/**
 * Multi-part truck draw helper: cab, cargo bed, windshield, headlights,
 * alloy rims, and rotating tire treads. Deterministic — no time-based jitter.
 */
export function drawTruck(ctx, truckState) {
  if (truckState.vehicle.id === "bus") return drawBus(ctx, truckState);
  if (truckState.vehicle.id === "car") return drawCar(ctx, truckState);

  const { chassis, wheels, vehicle } = truckState;
  const { width: chassisWidth, height: chassisHeight } = vehicle.chassisSize;
  const { width: cabWidth, height: cabHeight } = vehicle.cabSize;
  const cabOffsetX = -chassisWidth * 0.14;
  const cabOffsetY = -(chassisHeight / 2 + cabHeight / 2 - 2);

  drawGroundShadow(ctx, chassis, vehicle);
  beginChassisLayer(ctx, chassis, vehicle);

  const underframe = ctx.createLinearGradient(0, chassisHeight / 2 - 4, 0, chassisHeight / 2 + 11);
  underframe.addColorStop(0, "#64748b");
  underframe.addColorStop(0.35, "#1e293b");
  underframe.addColorStop(1, "#020617");
  roundedRect(ctx, -chassisWidth / 2 - 5, chassisHeight / 2 - 4, chassisWidth + 10, 12, 3);
  ctx.fillStyle = underframe;
  ctx.fill();

  // Cargo trailer side and raised roof plane.
  const bedX = -chassisWidth / 2 + 4;
  const bedY = -chassisHeight / 2 - 24;
  const bedWidth = chassisWidth * 0.58;
  const bedHeight = 30;
  ctx.beginPath();
  ctx.moveTo(bedX, bedY);
  ctx.lineTo(bedX + bedWidth, bedY);
  ctx.lineTo(bedX + bedWidth + 5, bedY - 5);
  ctx.lineTo(bedX + 5, bedY - 5);
  ctx.closePath();
  const trailerTop = ctx.createLinearGradient(0, bedY - 5, 0, bedY);
  trailerTop.addColorStop(0, "#f8fafc");
  trailerTop.addColorStop(1, vehicle.cabColor);
  ctx.fillStyle = trailerTop;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(bedX + bedWidth, bedY);
  ctx.lineTo(bedX + bedWidth + 5, bedY - 5);
  ctx.lineTo(bedX + bedWidth + 5, bedY + bedHeight - 4);
  ctx.lineTo(bedX + bedWidth, bedY + bedHeight);
  ctx.closePath();
  ctx.fillStyle = "#7c2d12";
  ctx.fill();
  roundedRect(ctx, bedX, bedY, bedWidth, bedHeight, 2);
  const trailerSide = ctx.createLinearGradient(0, bedY, 0, bedY + bedHeight);
  trailerSide.addColorStop(0, "#fed7aa");
  trailerSide.addColorStop(0.22, vehicle.color);
  trailerSide.addColorStop(0.76, "#c2410c");
  trailerSide.addColorStop(1, "#7c2d12");
  ctx.fillStyle = trailerSide;
  ctx.fill();
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bedX + 4, bedY + 3);
  ctx.lineTo(bedX + bedWidth - 4, bedY + 3);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.62)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bedX + 4, bedY + bedHeight - 4);
  ctx.lineTo(bedX + bedWidth - 4, bedY + bedHeight - 4);
  ctx.strokeStyle = "rgba(15, 23, 42, 0.5)";
  ctx.stroke();
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(bedX + 8, bedY + 7, 4, 4);
  ctx.fillRect(bedX + bedWidth - 12, bedY + 7, 4, 4);

  // Beveled chassis side with a bright shoulder and deep lower rocker.
  const bodyGradient = ctx.createLinearGradient(0, -chassisHeight / 2, 0, chassisHeight / 2);
  bodyGradient.addColorStop(0, "#fff7ed");
  bodyGradient.addColorStop(0.14, vehicle.cabColor);
  bodyGradient.addColorStop(0.42, vehicle.color);
  bodyGradient.addColorStop(0.72, "#c2410c");
  bodyGradient.addColorStop(1, "#431407");
  roundedRect(ctx, -chassisWidth / 2, -chassisHeight / 2, chassisWidth, chassisHeight, 5);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
  ctx.fillRect(-chassisWidth / 2 + 8, -chassisHeight / 2 + 2, chassisWidth - 16, 2);
  ctx.fillStyle = "#7c2d12";
  roundedRect(ctx, -chassisWidth / 2 + 9, chassisHeight / 2 - 7, chassisWidth - 18, 4, 2);
  ctx.fill();

  // High cargo cab with a sloped roof and beveled front.
  const cabX = cabOffsetX - cabWidth / 2;
  const cabY = cabOffsetY - cabHeight / 2;
  ctx.beginPath();
  ctx.moveTo(cabX, cabY + cabHeight);
  ctx.lineTo(cabX + 2, cabY + 8);
  ctx.lineTo(cabX + 10, cabY);
  ctx.lineTo(cabX + cabWidth - 5, cabY + 2);
  ctx.lineTo(cabX + cabWidth + 2, cabY + cabHeight - 5);
  ctx.lineTo(cabX + cabWidth - 1, cabY + cabHeight);
  ctx.closePath();
  const cabGradient = ctx.createLinearGradient(cabX, cabY, cabX + cabWidth, cabY + cabHeight);
  cabGradient.addColorStop(0, "#fff7ed");
  cabGradient.addColorStop(0.3, vehicle.cabColor);
  cabGradient.addColorStop(0.7, vehicle.color);
  cabGradient.addColorStop(1, "#7c2d12");
  ctx.fillStyle = cabGradient;
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cabX + 8, cabY + 2);
  ctx.lineTo(cabX + cabWidth - 8, cabY + 3);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Slanted windshield
  ctx.beginPath();
  ctx.moveTo(cabX + cabWidth - 17, cabY + 5);
  ctx.lineTo(cabX + cabWidth - 5, cabY + 6);
  ctx.lineTo(cabX + cabWidth - 3, cabY + cabHeight - 7);
  ctx.lineTo(cabX + cabWidth - 19, cabY + cabHeight - 7);
  ctx.closePath();
  const glassGradient = ctx.createLinearGradient(cabX + cabWidth - 17, cabY, cabX + cabWidth - 3, cabY + cabHeight);
  glassGradient.addColorStop(0, "#e0f2fe");
  glassGradient.addColorStop(0.18, "#7dd3fc");
  glassGradient.addColorStop(0.6, "#075985");
  glassGradient.addColorStop(1, "#082f49");
  ctx.fillStyle = glassGradient;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cabX + cabWidth - 14, cabY + 8);
  ctx.lineTo(cabX + cabWidth - 9, cabY + cabHeight - 10);
  ctx.stroke();

  // Side window
  roundedRect(ctx, cabX + 5, cabY + 7, cabWidth - 25, cabHeight - 16, 3);
  const sideGlass = ctx.createLinearGradient(cabX, cabY, cabX, cabY + cabHeight);
  sideGlass.addColorStop(0, "#bae6fd");
  sideGlass.addColorStop(0.25, "#0e7490");
  sideGlass.addColorStop(1, "#082f49");
  ctx.fillStyle = sideGlass;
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
  ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
  ctx.beginPath();
  ctx.moveTo(cabX + 9, cabY + 9);
  ctx.lineTo(cabX + cabWidth - 25, cabY + 9);
  ctx.lineTo(cabX + cabWidth - 28, cabY + 12);
  ctx.lineTo(cabX + 12, cabY + 12);
  ctx.closePath();
  ctx.fill();

  // Front grille and chrome bumper.
  const grille = ctx.createLinearGradient(chassisWidth / 2 - 10, 0, chassisWidth / 2 + 2, 0);
  grille.addColorStop(0, "#020617");
  grille.addColorStop(0.5, "#64748b");
  grille.addColorStop(1, "#0f172a");
  roundedRect(ctx, chassisWidth / 2 - 12, -chassisHeight / 2 + 8, 9, 13, 2);
  ctx.fillStyle = grille;
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.stroke();
  for (let line = 0; line < 3; line += 1) {
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(chassisWidth / 2 - 11, -chassisHeight / 2 + 10 + line * 3, 7, 1);
  }

  // Front bumper
  const bumper = ctx.createLinearGradient(0, chassisHeight / 2 - 8, 0, chassisHeight / 2 + 2);
  bumper.addColorStop(0, "#e2e8f0");
  bumper.addColorStop(0.45, "#64748b");
  bumper.addColorStop(1, "#1e293b");
  roundedRect(ctx, chassisWidth / 2 - 5, chassisHeight / 2 - 8, 12, 8, 2);
  ctx.fillStyle = bumper;
  ctx.fill();

  drawHeadlamp(ctx, chassisWidth / 2 - 5, -chassisHeight / 2 + 1, 8, 6);

  // Rear brake light
  drawHeadlamp(ctx, -chassisWidth / 2 - 3, -chassisHeight / 2 + 2, 5, 6, "#ef4444");

  drawWheelWells(ctx, vehicle, "#1e293b");
  ctx.restore();

  drawWheelSet(ctx, wheels, vehicle);
  beginChassisLayer(ctx, chassis, vehicle);
  drawWheelArchTrim(ctx, vehicle, "#0f172a");
  ctx.restore();
}

function drawBusWindow(ctx, x, y, width, height) {
  roundedRect(ctx, x, y, width, height, 3);
  ctx.fillStyle = "#164e63";
  ctx.fill();
  ctx.strokeStyle = "rgba(186, 230, 253, 0.75)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 3);
  ctx.lineTo(x + width - 4, y + 3);
  ctx.stroke();
}

export function drawBus(ctx, truckState) {
  const { chassis, wheels, vehicle } = truckState;
  const { width, height } = vehicle.chassisSize;
  const left = -width / 2;
  const top = -height / 2;

  drawGroundShadow(ctx, chassis, vehicle);
  beginChassisLayer(ctx, chassis, vehicle);

  const underbody = ctx.createLinearGradient(0, height / 2 - 4, 0, height / 2 + 8);
  underbody.addColorStop(0, "#94a3b8");
  underbody.addColorStop(0.35, "#334155");
  underbody.addColorStop(1, "#020617");
  roundedRect(ctx, left - 6, height / 2 - 4, width + 12, 12, 3);
  ctx.fillStyle = underbody;
  ctx.fill();

  const bodyGradient = ctx.createLinearGradient(0, top, 0, height / 2);
  bodyGradient.addColorStop(0, "#eff6ff");
  bodyGradient.addColorStop(0.12, vehicle.cabColor);
  bodyGradient.addColorStop(0.45, vehicle.color);
  bodyGradient.addColorStop(0.76, "#1e40af");
  bodyGradient.addColorStop(1, "#0b1c46");
  roundedRect(ctx, left, top - 7, width, height + 7, 9);
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = "#172554";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(left + 8, top - 4);
  ctx.lineTo(width / 2 - 7, top - 4);
  ctx.lineTo(width / 2 - 2, top + 1);
  ctx.lineTo(left + 10, top + 1);
  ctx.closePath();
  const roofPlane = ctx.createLinearGradient(0, top - 7, 0, top + 2);
  roofPlane.addColorStop(0, "#f8fafc");
  roofPlane.addColorStop(1, "#3b82f6");
  ctx.fillStyle = roofPlane;
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(left + 8, top - 8, width - 16, 2);
  ctx.fillStyle = "#1e3a8a";
  ctx.fillRect(left + 5, height / 2 - 9, width - 10, 5);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fillRect(left + 8, height / 2 - 10, width - 16, 1);

  drawBusWindow(ctx, left + 11, top + 3, 24, height - 14);
  drawBusWindow(ctx, left + 42, top + 3, 24, height - 14);
  drawBusWindow(ctx, left + 73, top + 3, 24, height - 14);
  drawBusWindow(ctx, left + 104, top + 3, 24, height - 14);
  drawBusWindow(ctx, left + 135, top + 3, 24, height - 14);
  drawBusWindow(ctx, left + 166, top + 3, 13, height - 14);

  ctx.beginPath();
  ctx.moveTo(width / 2 - 30, top + 3);
  ctx.lineTo(width / 2 - 9, top + 4);
  ctx.lineTo(width / 2 - 7, height / 2 - 7);
  ctx.lineTo(width / 2 - 28, height / 2 - 9);
  ctx.closePath();
  const windshield = ctx.createLinearGradient(width / 2 - 29, top, width / 2 - 8, height / 2);
  windshield.addColorStop(0, "#e0f2fe");
  windshield.addColorStop(0.18, "#7dd3fc");
  windshield.addColorStop(0.62, "#075985");
  windshield.addColorStop(1, "#082f49");
  ctx.fillStyle = windshield;
  ctx.fill();
  ctx.strokeStyle = "rgba(186, 230, 253, 0.75)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(width / 2 - 24, top + 8);
  ctx.lineTo(width / 2 - 20, top + 8);
  ctx.lineTo(width / 2 - 14, height / 2 - 13);
  ctx.lineTo(width / 2 - 18, height / 2 - 13);
  ctx.closePath();
  ctx.fillStyle = "rgba(255,255,255,0.48)";
  ctx.fill();

  // Coach destination board and roof-mounted air-conditioning pods.
  roundedRect(ctx, width / 2 - 35, top - 1, 25, 7, 2);
  ctx.fillStyle = "#020617";
  ctx.fill();
  ctx.fillStyle = "#fde68a";
  ctx.font = "bold 4px sans-serif";
  ctx.fillText("HILL", width / 2 - 31, top + 4);

  for (const x of [-44, -12, 20]) {
    const podGradient = ctx.createLinearGradient(0, top - 15, 0, top - 8);
    podGradient.addColorStop(0, "#f8fafc");
    podGradient.addColorStop(0.5, "#64748b");
    podGradient.addColorStop(1, "#1e293b");
    roundedRect(ctx, x, top - 16, 18, 7, 3);
    ctx.fillStyle = podGradient;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + 4, top - 10, 10, 1);
  }

  const bumper = ctx.createLinearGradient(0, height / 2 - 12, 0, height / 2);
  bumper.addColorStop(0, "#e2e8f0");
  bumper.addColorStop(0.5, "#64748b");
  bumper.addColorStop(1, "#1e293b");
  roundedRect(ctx, width / 2 - 5, height / 2 - 12, 13, 9, 2);
  ctx.fillStyle = bumper;
  ctx.fill();
  roundedRect(ctx, -width / 2 - 7, height / 2 - 12, 11, 9, 2);
  ctx.fill();
  drawHeadlamp(ctx, -width / 2 - 1, top + 8, 5, 7, "#ef4444");

  ctx.fillStyle = "#0f172a";
  roundedRect(ctx, width / 2 - 18, height / 2 - 22, 8, 8, 2);
  ctx.fill();
  ctx.fillRect(width / 2 - 17, height / 2 - 19, 6, 1);
  drawHeadlamp(ctx, width / 2 - 4, top + 8, 5, 7);
  drawWheelWells(ctx, vehicle, "#1e3a8a");
  ctx.restore();

  drawWheelSet(ctx, wheels, vehicle);
  beginChassisLayer(ctx, chassis, vehicle);
  drawWheelArchTrim(ctx, vehicle, "#172554");
  ctx.restore();
}

export function drawCar(ctx, truckState) {
  const { chassis, wheels, vehicle } = truckState;
  const { width, height } = vehicle.chassisSize;
  const { width: roofWidth, height: roofHeight } = vehicle.cabSize;
  const left = -width / 2;
  const top = -height / 2;

  drawGroundShadow(ctx, chassis, vehicle);
  beginChassisLayer(ctx, chassis, vehicle);

  const underbody = ctx.createLinearGradient(0, height / 2 - 3, 0, height / 2 + 7);
  underbody.addColorStop(0, "#94a3b8");
  underbody.addColorStop(0.35, "#334155");
  underbody.addColorStop(1, "#020617");
  roundedRect(ctx, left - 5, height / 2 - 3, width + 10, 9, 3);
  ctx.fillStyle = underbody;
  ctx.fill();

  const bodyGradient = ctx.createLinearGradient(0, top, 0, height / 2);
  bodyGradient.addColorStop(0, "#fff1f2");
  bodyGradient.addColorStop(0.16, vehicle.cabColor);
  bodyGradient.addColorStop(0.46, vehicle.color);
  bodyGradient.addColorStop(0.78, "#991b1b");
  bodyGradient.addColorStop(1, "#450a0a");
  ctx.beginPath();
  ctx.moveTo(left, height / 2 - 2);
  ctx.lineTo(left + 5, top + 4);
  ctx.lineTo(left + 22, top);
  ctx.lineTo(width * 0.23, top);
  ctx.lineTo(width * 0.38, height / 2 - 1);
  ctx.lineTo(width / 2 - 2, height / 2 - 1);
  ctx.lineTo(width / 2, height / 2 - 7);
  ctx.lineTo(width / 2 - 8, height / 2 - 12);
  ctx.lineTo(left + 4, height / 2 - 12);
  ctx.closePath();
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = "#450a0a";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.moveTo(left + 15, top + 5);
  ctx.lineTo(-8, top + 2);
  ctx.lineTo(22, top + 4);
  ctx.lineTo(width / 2 - 13, top + 9);
  ctx.lineTo(width / 2 - 18, top + 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#7f1d1d";
  ctx.beginPath();
  ctx.moveTo(left + 7, height / 2 - 6);
  ctx.lineTo(width / 2 - 4, height / 2 - 7);
  ctx.lineTo(width / 2 - 1, height / 2 - 2);
  ctx.lineTo(left + 10, height / 2 - 2);
  ctx.closePath();
  ctx.fill();

  const roofTop = top - roofHeight + 5;
  ctx.beginPath();
  ctx.moveTo(-roofWidth / 2 - 4, top + 2);
  ctx.lineTo(-roofWidth / 2 + 8, roofTop);
  ctx.lineTo(roofWidth / 2 - 8, roofTop);
  ctx.lineTo(roofWidth / 2 + 10, top + 4);
  ctx.closePath();
  ctx.fillStyle = vehicle.cabColor;
  ctx.fill();
  ctx.strokeStyle = "#450a0a";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-roofWidth / 2 + 5, top - 1);
  ctx.lineTo(-roofWidth / 2 + 14, roofTop + 3);
  ctx.lineTo(-2, roofTop + 3);
  ctx.lineTo(8, top - 1);
  ctx.closePath();
  ctx.fillStyle = "#0e7490";
  ctx.fill();
  ctx.strokeStyle = "rgba(186, 230, 253, 0.8)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, roofTop + 3);
  ctx.lineTo(roofWidth / 2 - 10, roofTop + 3);
  ctx.lineTo(roofWidth / 2 + 6, top + 2);
  ctx.lineTo(20, top - 1);
  ctx.closePath();
  ctx.fillStyle = "#164e63";
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, roofTop + 6);
  ctx.lineTo(roofWidth / 2 - 13, roofTop + 6);
  ctx.lineTo(roofWidth / 2 + 2, top + 4);
  ctx.lineTo(23, top + 2);
  ctx.closePath();
  ctx.fillStyle = "rgba(255,255,255,0.44)";
  ctx.fill();

  ctx.strokeStyle = "rgba(226,232,240,0.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-roofWidth / 2 + 5, height / 2 - 5);
  ctx.lineTo(roofWidth / 2 - 5, height / 2 - 5);
  ctx.stroke();
  ctx.fillStyle = "#cbd5e1";
  roundedRect(ctx, 3, height / 2 - 13, 7, 2, 1);
  ctx.fill();

  const bumper = ctx.createLinearGradient(0, height / 2 - 12, 0, height / 2 - 2);
  bumper.addColorStop(0, "#f8fafc");
  bumper.addColorStop(0.45, "#64748b");
  bumper.addColorStop(1, "#1e293b");
  roundedRect(ctx, width / 2 - 7, height / 2 - 11, 12, 6, 2);
  ctx.fillStyle = bumper;
  ctx.fill();
  roundedRect(ctx, left - 5, height / 2 - 11, 10, 6, 2);
  ctx.fill();
  roundedRect(ctx, width / 2 - 17, height / 2 - 13, 9, 3, 1);
  ctx.fillStyle = "#020617";
  ctx.fill();
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(width / 2 - 16, height / 2 - 12, 7, 1);
  drawHeadlamp(ctx, width / 2 - 3, top + 1, 6, 5);
  drawHeadlamp(ctx, left - 2, top + 1, 5, 4, "#ef4444");

  drawWheelWells(ctx, vehicle, "#450a0a");
  ctx.restore();

  drawWheelSet(ctx, wheels, vehicle);
  beginChassisLayer(ctx, chassis, vehicle);
  drawWheelArchTrim(ctx, vehicle, "#450a0a");
  ctx.restore();
}

/**
 * Builds the selected vehicle from its dimensions and suspension preset.
 */
export function createTruck(
  world,
  spawnX,
  groundY,
  vehicle = getVehicleConfig(DEFAULT_VEHICLE_ID),
  getTerrainHeightAt = () => groundY
) {
  const config = vehicle;
  const { width: chassisWidth, height: chassisHeight } = config.chassisSize;
  const heightAt = typeof getTerrainHeightAt === "function" ? getTerrainHeightAt : () => groundY;
  const centerOfMassOffsetY = config.centerOfMassOffsetY || 0;
  const chassisClearance = config.chassisClearance ?? chassisHeight / 2 + config.suspensionLength;
  const calculateSpawn = (centerGroundY = heightAt(spawnX)) => {
    const rearX = spawnX - config.wheelOffsetX;
    const frontX = spawnX + config.wheelOffsetX;
    const rearGroundY = heightAt(rearX);
    const frontGroundY = heightAt(frontX);
    const angle = Math.atan2(frontGroundY - rearGroundY, frontX - rearX);
    const geometryY = centerGroundY - config.wheelRadius - chassisClearance;
    const centerOffsetX = -Math.sin(angle) * centerOfMassOffsetY;
    const centerOffsetY = Math.cos(angle) * centerOfMassOffsetY;

    return {
      x: spawnX,
      y: geometryY,
      angle,
      chassisPosition: { x: spawnX + centerOffsetX, y: geometryY + centerOffsetY },
      rearWheel: { x: rearX, y: rearGroundY - config.wheelRadius },
      frontWheel: { x: frontX, y: frontGroundY - config.wheelRadius },
      wheelY: centerGroundY - config.wheelRadius,
    };
  };
  let spawn = calculateSpawn(groundY);
  // Shared negative group disables collisions between chassis and its own wheels.
  const truckGroup = Body.nextGroup(true);

  const chassis = Bodies.rectangle(
    spawnX,
    spawn.y,
    chassisWidth,
    chassisHeight,
    {
      angle: spawn.angle,
      chamfer: { radius: TRUCK.CHASSIS_CHAMFER },
      density: config.chassisDensity,
      friction: config.chassisFriction,
      frictionStatic: TRUCK.CHASSIS_FRICTION_STATIC,
      frictionAir: Math.max(TRUCK.CHASSIS_FRICTION_AIR, 0.03),
      restitution: 0,
      slop: TRUCK.SLOP,
      collisionFilter: { group: truckGroup },
      label: "truck-chassis",
    }
  );
  if (centerOfMassOffsetY !== 0) {
    Body.setCentre(
      chassis,
      {
        x: -Math.sin(spawn.angle) * centerOfMassOffsetY,
        y: Math.cos(spawn.angle) * centerOfMassOffsetY,
      },
      true
    );
    Body.setVelocity(chassis, { x: 0, y: 0 });
    Body.setAngularVelocity(chassis, 0);
  }

  const wheelOptions = {
    density: config.wheelDensity,
    friction: config.wheelFriction,
    frictionStatic: TRUCK.WHEEL_FRICTION_STATIC,
    frictionAir: Math.max(TRUCK.WHEEL_FRICTION_AIR, 0.02),
    restitution: 0,
    slop: TRUCK.SLOP,
    collisionFilter: { group: truckGroup },
    label: "truck-wheel",
  };

  const rearWheel = Bodies.circle(
    spawn.rearWheel.x,
    spawn.rearWheel.y,
    config.wheelRadius,
    wheelOptions
  );

  const frontWheel = Bodies.circle(
    spawn.frontWheel.x,
    spawn.frontWheel.y,
    config.wheelRadius,
    wheelOptions
  );

  const suspensionOptions = {
    bodyA: chassis,
    stiffness: config.suspensionStiffness,
    damping: Math.min(0.6, config.suspensionDamping + 0.04),
    length: config.suspensionLength,
  };

  const rearSuspension = Constraint.create({
    ...suspensionOptions,
    pointA: { x: -config.wheelOffsetX, y: config.suspensionY - centerOfMassOffsetY },
    bodyB: rearWheel,
  });

  const frontSuspension = Constraint.create({
    ...suspensionOptions,
    pointA: { x: config.wheelOffsetX, y: config.suspensionY - centerOfMassOffsetY },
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
  let isIdleLocked = false;
  const vehicleSummary = {
    id: config.id,
    name: config.name,
    color: config.color,
    cabColor: config.cabColor,
    chassisSize: { ...config.chassisSize },
    cabSize: { ...config.cabSize },
    wheelRadius: config.wheelRadius,
    wheelOffsetX: config.wheelOffsetX,
    suspensionY: config.suspensionY,
    suspensionLength: config.suspensionLength,
    centerOfMassOffsetY,
  };

  function wake() {
    Sleeping.set(chassis, false);
    for (const wheel of wheels) {
      Sleeping.set(wheel, false);
    }
  }

  function setIdleLocked(locked) {
    const nextLocked = Boolean(locked);
    if (isIdleLocked === nextLocked) {
      if (nextLocked) zeroMotion();
      return;
    }

    isIdleLocked = nextLocked;
    for (const body of [chassis, ...wheels]) {
      Body.setStatic(body, isIdleLocked);
      Body.setVelocity(body, { x: 0, y: 0 });
      Body.setAngularVelocity(body, 0);
      body.torque = 0;
      body.force.x = 0;
      body.force.y = 0;
      Sleeping.set(body, isIdleLocked);
    }
  }

  function zeroMotion() {
    for (const body of [chassis, ...wheels]) {
      Body.setVelocity(body, { x: 0, y: 0 });
      Body.setAngularVelocity(body, 0);
      body.torque = 0;
      body.force.x = 0;
      body.force.y = 0;
    }
  }

  function applyInput(input = {}) {
    const gas = Boolean(input.gas || input.throttle);
    const reverse = Boolean(input.reverse);
    const brake = Boolean(input.brake);
    if (!gas && !reverse && !brake) return;

    setIdleLocked(false);
    wake();
    const maxSpeedVelocity =
      (config.maxSpeed * PHYSICS.PIXELS_PER_METER) / (3.6 * (1000 / PHYSICS.FIXED_STEP_MS));
    if (gas && chassis.velocity.x < maxSpeedVelocity) {
      for (const wheel of wheels) {
        if (wheel.angularVelocity > -config.maxWheelAngularVelocity) {
          wheel.torque -= config.torque;
        }
      }
    }

    if (reverse) {
      for (const wheel of wheels) {
        if (wheel.angularVelocity < TRUCK.MAX_WHEEL_ANGULAR_VELOCITY) {
          wheel.torque += TRUCK.REVERSE_TORQUE;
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
      if (Math.abs(chassis.angularVelocity) < config.maxAirTilt) {
        chassis.torque += direction * config.airTilt;
      }
    }
  }

  function clampAngularVelocity() {
    const chassisLimit = config.maxChassisAngularVelocity;
    if (Math.abs(chassis.angularVelocity) > chassisLimit) {
      Body.setAngularVelocity(chassis, Math.sign(chassis.angularVelocity) * chassisLimit);
    }

    const sharedWheelAngle = (wheels[0].angle + wheels[1].angle) / 2;
    const wheelSpeed = (wheels[0].angularVelocity + wheels[1].angularVelocity) / 2;
    const sharedWheelSpeed = Math.max(
      -config.maxWheelAngularVelocity,
      Math.min(config.maxWheelAngularVelocity, wheelSpeed)
    );
    for (const wheel of wheels) {
      Body.setAngle(wheel, sharedWheelAngle);
      Body.setAngularVelocity(wheel, sharedWheelSpeed);
    }
  }

  function clampSuspensionTravel() {
    const angle = chassis.angle;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const anchorY = config.suspensionY - centerOfMassOffsetY;
    const bodyBottom = chassisHeight / 2 - centerOfMassOffsetY;
    const minLength = Math.max(
      config.minSuspensionLength ?? config.suspensionLength * 0.6,
      bodyBottom + config.wheelRadius + 0.75 - anchorY
    );
    const maxLength = Math.max(
      minLength,
      config.maxSuspensionLength ?? config.suspensionLength * 1.4
    );

    for (let index = 0; index < wheels.length; index += 1) {
      const wheel = wheels[index];
      const side = index === 0 ? -1 : 1;
      const deltaX = wheel.position.x - chassis.position.x;
      const deltaY = wheel.position.y - chassis.position.y;
      const localX = deltaX * cosine + deltaY * sine;
      const localY = -deltaX * sine + deltaY * cosine;
      const travel = localY - anchorY;
      const clampedTravel = Math.max(minLength, Math.min(maxLength, travel));
      const targetX = side * config.wheelOffsetX;
      const targetY = anchorY + clampedTravel;
      const targetPosition = {
        x: chassis.position.x + targetX * cosine - targetY * sine,
        y: chassis.position.y + targetX * sine + targetY * cosine,
      };

      if (Math.abs(localX - targetX) > 0.01 || Math.abs(localY - targetY) > 0.01) {
        Body.setPosition(wheel, targetPosition);
      }

      const offsetX = wheel.position.x - chassis.position.x;
      const offsetY = wheel.position.y - chassis.position.y;
      const anchorVelocityX = chassis.velocity.x - chassis.angularVelocity * offsetY;
      const anchorVelocityY = chassis.velocity.y + chassis.angularVelocity * offsetX;
      const relativeX = wheel.velocity.x - anchorVelocityX;
      const relativeY = wheel.velocity.y - anchorVelocityY;
      const relativeLocalY = -relativeX * sine + relativeY * cosine;
      const atLowerLimit = clampedTravel <= minLength + 0.01;
      const atUpperLimit = clampedTravel >= maxLength - 0.01;

      if ((atLowerLimit && relativeLocalY < 0) || (atUpperLimit && relativeLocalY > 0)) {
        const relativeLocalX = relativeX * cosine + relativeY * sine;
        const adjustedX = relativeLocalX * cosine;
        const adjustedY = relativeLocalX * sine;
        Body.setVelocity(wheel, {
          x: anchorVelocityX + adjustedX,
          y: anchorVelocityY + adjustedY,
        });
      }
    }
  }

  function stabilizeIdle() {
    if (
      Math.hypot(chassis.velocity.x, chassis.velocity.y) > 0.08 ||
      Math.abs(chassis.angularVelocity) > 0.008
    ) {
      return false;
    }
    setIdleLocked(true);
    return isIdleLocked;
  }

  function reset(groundHeight = heightAt(spawnX)) {
    spawn = calculateSpawn(groundHeight);
    Body.setPosition(chassis, spawn.chassisPosition);
    Body.setAngle(chassis, spawn.angle);
    Body.setVelocity(chassis, { x: 0, y: 0 });
    Body.setAngularVelocity(chassis, 0);
    chassis.torque = 0;

    Body.setPosition(rearWheel, spawn.rearWheel);
    Body.setPosition(frontWheel, spawn.frontWheel);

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
    clampAngularVelocity,
    clampSuspensionTravel,
    stabilizeIdle,
    setIdleLocked,
    reset,
    getState,
    destroy,
  };
}
