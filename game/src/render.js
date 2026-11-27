// Gobble Dash — every pixel the player sees. All art is drawn here with canvas
// paths: the turkey, the farmer, the farm, the kitchen and the forest. No
// images are loaded, so the game has nothing to fetch.
import { ESCAPE_DISTANCE, GROUND_Y, KNIFE, PIXELS_PER_METRE, TURKEY, VIEW } from './config.js';
import { farmerCloseness } from './world.js';

const INK = '#3a2413';
const CREAM = '#fff3d6';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(ctx, x, y, scale, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, x, y, 34 * scale, 18 * scale);
  ellipse(ctx, x + 26 * scale, y + 4 * scale, 26 * scale, 14 * scale);
  ellipse(ctx, x - 28 * scale, y + 5 * scale, 24 * scale, 13 * scale);
  ctx.restore();
}

function drawSun(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, x, y, 34, 34);
  ctx.fillStyle = '#ffed9e';
  ellipse(ctx, x, y, 26, 26);
  ctx.restore();
}

function drawHills(ctx, offset, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW.width; x += 20) {
    const wave = Math.sin((x + offset) * 0.006) * 26 + Math.sin((x + offset) * 0.013) * 10;
    ctx.lineTo(x, GROUND_Y - 58 + wave);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawBarn(ctx, x, baseY, scale) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#a63d2a';
  ctx.fillRect(-52, -78, 104, 78);
  ctx.fillStyle = '#7e2c1e';
  ctx.beginPath();
  ctx.moveTo(-60, -78);
  ctx.lineTo(0, -112);
  ctx.lineTo(60, -78);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5e2015';
  ctx.fillRect(-18, -46, 36, 46);
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, -46);
  ctx.lineTo(18, 0);
  ctx.moveTo(18, -46);
  ctx.lineTo(-18, 0);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(-40, -66, 16, 14);
  ctx.fillRect(24, -66, 16, 14);
  ctx.restore();
}

function drawTree(ctx, x, baseY, scale, color) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-5, -42, 10, 42);
  ctx.fillStyle = color;
  ellipse(ctx, 0, -62, 34, 30);
  ellipse(ctx, -22, -44, 22, 18);
  ellipse(ctx, 22, -44, 22, 18);
  ctx.restore();
}

function drawFarmhouse(ctx, x, baseY) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(-70, -64, 140, 64);
  ctx.fillStyle = '#8a4a2b';
  ctx.beginPath();
  ctx.moveTo(-78, -64);
  ctx.lineTo(0, -100);
  ctx.lineTo(78, -64);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2413';
  ctx.fillRect(-12, -38, 24, 38);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-56, -50, 22, 18);
  ctx.fillRect(34, -50, 22, 18);
  ctx.restore();
}

function drawOutdoorBackground(ctx, world) {
  const stage = world.stage;
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, stage.sky[0]);
  gradient.addColorStop(0.72, stage.sky[1]);
  gradient.addColorStop(1, '#e8703a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawSun(ctx, 820, 84);
  const clouds = [120, 380, 640, 880];
  clouds.forEach((base, i) => {
    const x = ((base - world.distancePx * 0.12 + i * 277) % (VIEW.width + 240)) - 120;
    drawCloud(ctx, x, 66 + i * 22, 0.9 + (i % 2) * 0.3, 0.85);
  });
  drawHills(ctx, world.distancePx * 0.25, 'rgba(122, 78, 36, 0.55)');
  drawHills(ctx, world.distancePx * 0.45, 'rgba(93, 58, 26, 0.75)');
  // The farm slides past: barn, farmhouse, trees, in a repeating parade.
  const parade = 1100;
  const start = Math.floor((world.distancePx * 0.6 - 200) / parade) * parade;
  for (let x = start; x < world.distancePx * 0.6 + VIEW.width + parade; x += parade) {
    const screenX = x - world.distancePx * 0.6;
    drawBarn(ctx, screenX + 160, GROUND_Y, 0.9);
    drawFarmhouse(ctx, screenX + 620, GROUND_Y);
    drawTree(ctx, screenX + 420, GROUND_Y, 1.1, '#c96a1e');
    drawTree(ctx, screenX + 900, GROUND_Y, 0.8, '#d97b26');
  }
  // Ground: autumn earth with a dirt track and fallen leaves.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  ctx.fillStyle = '#c98a4b';
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 173 - world.distancePx * 1.0) % (VIEW.width + 60) + VIEW.width + 60) % (VIEW.width + 60) - 30;
    const y = GROUND_Y + 14 + ((i * 37) % 52);
    ctx.fillRect(x, y, 7, 3);
  }
}

function drawKitchenBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#f7b267');
  gradient.addColorStop(1, '#c65d21');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Tiled wall.
  ctx.fillStyle = '#f3e2c2';
  ctx.fillRect(0, 0, VIEW.width, 300);
  ctx.strokeStyle = 'rgba(120, 70, 30, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 300; y += 42) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }
  for (let x = 0; x < VIEW.width; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 300);
    ctx.stroke();
  }
  // Window with the farm outside, kept below the HUD bar.
  ctx.fillStyle = '#7fb3d5';
  ctx.fillRect(700, 84, 180, 130);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(700, 184, 180, 30);
  ctx.strokeStyle = '#5e3a1a';
  ctx.lineWidth = 6;
  ctx.strokeRect(700, 84, 180, 130);
  ctx.beginPath();
  ctx.moveTo(790, 84);
  ctx.lineTo(790, 214);
  ctx.moveTo(700, 149);
  ctx.lineTo(880, 149);
  ctx.stroke();
  // Hanging pans and a shelf of jars.
  ctx.fillStyle = '#3a3a3a';
  [120, 200, 280].forEach((x) => {
    ctx.beginPath();
    ctx.arc(x, 150, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 3, 118, 6, 14);
  });
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(60, 220, 260, 10);
  ctx.fillStyle = '#d96a1e';
  ctx.fillRect(80, 192, 22, 28);
  ctx.fillStyle = '#7fae5a';
  ctx.fillRect(120, 192, 22, 28);
  ctx.fillStyle = '#a63d2a';
  ctx.fillRect(160, 192, 22, 28);
  // Wooden floor.
  ctx.fillStyle = '#7a4e24';
  ctx.fillRect(0, 300, VIEW.width, VIEW.height - 300);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  for (let y = 312; y < VIEW.height; y += 34) ctx.fillRect(0, y, VIEW.width, 3);
  ctx.fillStyle = '#5d3a1c';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
}

function drawForestBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#ffe3ae');
  gradient.addColorStop(0.7, '#a8c686');
  gradient.addColorStop(1, '#7fae5a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawSun(ctx, 820, 84);
  const start = Math.floor((world.distancePx * 0.5 - 100) / 260) * 260;
  for (let x = start; x < world.distancePx * 0.5 + VIEW.width + 260; x += 260) {
    const screenX = x - world.distancePx * 0.5;
    drawTree(ctx, screenX, GROUND_Y, 1.5, '#5d8a3c');
    drawTree(ctx, screenX + 130, GROUND_Y, 1.1, '#6b9a44');
  }
  // The forest gate: the finish arch, wreathed in leaves.
  const gateX = (ESCAPE_DISTANCE * PIXELS_PER_METRE - world.distancePx) + 260;
  if (gateX > -200 && gateX < VIEW.width + 200) {
    ctx.save();
    ctx.translate(gateX, GROUND_Y);
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(-90, -190, 22, 190);
    ctx.fillRect(68, -190, 22, 190);
    ctx.beginPath();
    ctx.arc(0, -190, 90, Math.PI, 0);
    ctx.lineTo(90, -170);
    ctx.lineTo(-90, -170);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c96a1e';
    for (let i = 0; i < 12; i += 1) {
      const angle = Math.PI + (i / 11) * Math.PI;
      ellipse(ctx, Math.cos(angle) * 88, -190 + Math.sin(angle) * 88, 10, 7);
    }
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM', 0, -196);
    ctx.restore();
  }
  ctx.fillStyle = '#5d7a35';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
}

function drawBackground(ctx, world) {
  if (world.stage.name === 'The Kitchen') drawKitchenBackground(ctx, world);
  else if (world.stage.name === 'The Forest Gate') drawForestBackground(ctx, world);
  else drawOutdoorBackground(ctx, world);
}

// --- the turkey ----------------------------------------------------------
export function drawTurkey(ctx, world, blink) {
  const turkey = world.turkey;
  const x = TURKEY.x;
  const y = turkey.y;
  const cycle = turkey.runCycle;
  const legSwing = turkey.grounded ? Math.sin(cycle) * 12 : 8;
  ctx.save();
  if (turkey.invulnerable > 0 && blink) ctx.globalAlpha = 0.35;
  if (turkey.hiding) {
    ctx.globalAlpha = 0.25;
  }
  ctx.translate(x + TURKEY.width / 2, y + TURKEY.height);
  // Legs.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(8, -14);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Tail fan.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ellipse(ctx, -26, -34, 9, 22);
    ctx.restore();
  }
  ctx.fillStyle = '#c96a1e';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ellipse(ctx, -26, -30, 5, 14);
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#7a4a22';
  ellipse(ctx, 0, -28, 30, 24);
  ctx.fillStyle = '#a06a35';
  ellipse(ctx, 2, -24, 24, 18);
  // Wing.
  ctx.fillStyle = '#5e3a1a';
  ctx.save();
  ctx.translate(-2, -30);
  ctx.rotate(turkey.grounded ? Math.sin(cycle) * 0.25 : -0.5);
  ellipse(ctx, 0, 0, 16, 9);
  ctx.restore();
  // Head and neck.
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(18, -58, 12, 22);
  ctx.fillStyle = '#e8b06a';
  ellipse(ctx, 26, -62, 13, 12);
  // Beak, wattle, eye.
  ctx.fillStyle = '#e8862e';
  ctx.beginPath();
  ctx.moveTo(36, -64);
  ctx.lineTo(50, -60);
  ctx.lineTo(36, -56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ellipse(ctx, 32, -50, 4, 7);
  ctx.fillStyle = INK;
  ellipse(ctx, 29, -65, 2.5, 2.5);
  // A determined little brow.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, -70);
  ctx.lineTo(32, -68);
  ctx.stroke();
  ctx.restore();
}

// --- the farmer ------------------------------------------------------------
export function drawFarmer(ctx, world) {
  const gap = world.farmer.gap;
  const x = TURKEY.x - gap;
  if (x < -90) return;
  const cycle = world.turkey.runCycle * 1.15;
  const legSwing = Math.sin(cycle) * 14;
  const bob = Math.abs(Math.sin(cycle)) * 3;
  ctx.save();
  ctx.translate(x + 30, GROUND_Y - bob);
  // Legs and boots.
  ctx.strokeStyle = '#2c4a6e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -34);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#2c4a6e';
  ctx.fillRect(-16, -66, 32, 36);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-16, -88, 32, 24);
  ctx.fillStyle = '#2c4a6e';
  ctx.fillRect(-14, -88, 6, 26);
  ctx.fillRect(8, -88, 6, 26);
  // Arms: one pumping, one waving a pitchfork.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-14, -82);
  ctx.lineTo(-26, -62 + Math.sin(cycle) * 6);
  ctx.stroke();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(16, -80);
  ctx.lineTo(34, -116);
  ctx.stroke();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, -122);
  ctx.lineTo(40, -134);
  ctx.moveTo(34, -120);
  ctx.lineTo(44, -130);
  ctx.moveTo(38, -118);
  ctx.lineTo(48, -128);
  ctx.stroke();
  // Head, straw hat, moustache.
  ctx.fillStyle = '#e8b06a';
  ellipse(ctx, 0, -100, 13, 13);
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, 0, -110, 22, 6);
  ctx.fillRect(-8, -126, 16, 12);
  ctx.fillStyle = '#3a2413';
  ellipse(ctx, 0, -96, 10, 3);
  ctx.fillStyle = INK;
  ellipse(ctx, -5, -102, 2, 2);
  ellipse(ctx, 5, -102, 2, 2);
  // Angry brows.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -107);
  ctx.lineTo(-2, -105);
  ctx.moveTo(8, -107);
  ctx.lineTo(2, -105);
  ctx.stroke();
  if (world.farmer.searching) {
    ctx.fillStyle = INK;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, -142);
  }
  ctx.restore();
}

// --- obstacles and pickups -------------------------------------------------
function drawFence(ctx, x, y, w, h) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x, y + 8, w, h - 8);
  ctx.fillStyle = '#a06a35';
  ctx.fillRect(x - 4, y + 18, w + 8, 8);
  ctx.fillRect(x - 4, y + 44, w + 8, 8);
  ctx.fillStyle = '#e8d9b0';
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x + w / 2, y - 6);
  ctx.lineTo(x + w, y + 8);
  ctx.closePath();
  ctx.fill();
}

function drawHaybale(ctx, x, y, w, h) {
  ctx.fillStyle = '#d9a441';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#b07f2a';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 6, y + (h / 4) * i);
    ctx.lineTo(x + w - 6, y + (h / 4) * i);
    ctx.stroke();
  }
  ctx.fillStyle = '#b07f2a';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HIDE!', x + w / 2, y + h - 8);
}

function drawOven(ctx, x, y, w, h) {
  ctx.fillStyle = '#3a3a3a';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#555';
  ctx.fillRect(x + 8, y + 8, w - 16, 18);
  ctx.fillStyle = '#ff8c2e';
  ellipse(ctx, x + w / 2, y + h - 26, 22, 14);
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, x + w / 2, y + h - 24, 12, 8);
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 10, y + 34, w - 20, h - 60);
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', x + w / 2, y + 30);
}

function drawPitchfork(ctx, x, y, w, h) {
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + h);
  ctx.lineTo(x + w / 2, y + 14);
  ctx.stroke();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + w / 2 + i * 7, y + 14);
    ctx.lineTo(x + w / 2 + i * 7, y);
    ctx.stroke();
  }
}

function drawRollingPin(ctx, x, y, w, h) {
  ctx.fillStyle = '#c98a4b';
  roundRect(ctx, x + 6, y, w - 12, h, h / 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x, y + 6, 8, h - 12);
  ctx.fillRect(x + w - 8, y + 6, 8, h - 12);
}

function drawPot(ctx, x, y, w, h) {
  ctx.fillStyle = '#4a4a4a';
  roundRect(ctx, x, y + 10, w, h - 10, 8);
  ctx.fill();
  ctx.fillStyle = '#6b6b6b';
  ctx.fillRect(x - 4, y + 6, w + 8, 8);
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, x + w / 2, y + 10, w / 2 - 6, 4);
}

function drawLog(ctx, x, y, w, h) {
  ctx.fillStyle = '#6b4423';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = '#c98a4b';
  ellipse(ctx, x + w - 4, y + h / 2, 5, h / 2 - 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + w - 4, y + h / 2, 8, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBranch(ctx, x, y, w, h) {
  ctx.fillStyle = '#5d3a1c';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = '#6b9a44';
  for (let i = 0; i < 5; i += 1) {
    ellipse(ctx, x + 12 + i * 16, y + 12, 12, 7);
  }
  ctx.fillStyle = '#c96a1e';
  ellipse(ctx, x + 20, y + 16, 6, 5);
  ellipse(ctx, x + 70, y + 18, 6, 5);
}

function drawMud(ctx, x, y, w, h) {
  ctx.fillStyle = '#5d3a1c';
  ellipse(ctx, x + w / 2, y + h / 2, w / 2, h);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ellipse(ctx, x + w / 3, y + h / 2, 10, 3);
  ctx.fill();
}

function drawObstacle(ctx, obstacle, world) {
  const x = obstacle.worldX - world.distancePx;
  if (x < -160 || x > VIEW.width + 160) return;
  if (obstacle.kind === 'fence') drawFence(ctx, x, obstacle.y, obstacle.width, obstacle.height);
  else if (obstacle.kind === 'haybale') drawHaybale(ctx, x, obstacle.y, obstacle.width, obstacle.height);
  else if (obstacle.kind === 'oven') drawOven(ctx, x, obstacle.y, obstacle.width, obstacle.height);
  else if (obstacle.kind === 'pitchfork') drawPitchfork(ctx, x, obstacle.y, obstacle.width, obstacle.height);
  else if (obstacle.kind === 'rollingPin') drawRollingPin(ctx, x, obstacle.y, obstacle.width, obstacle.height);
  else if (obstacle.kind === 'pot') drawPot(ctx, x, obstacle.y, obstacle.width, obstacle.height);
  else if (obstacle.kind === 'log') drawLog(ctx, x, obstacle.y, obstacle.width, obstacle.height);
  else if (obstacle.kind === 'branch') drawBranch(ctx, x, obstacle.y, obstacle.width, obstacle.height);
  else if (obstacle.kind === 'mud') drawMud(ctx, x, obstacle.y, obstacle.width, obstacle.height);
}

function drawKnife(ctx, knife, world) {
  const x = knife.worldX - world.distancePx;
  if (x < -80 || x > VIEW.width + 80) return;
  ctx.save();
  ctx.translate(x + KNIFE.w / 2, knife.y + KNIFE.h / 2);
  ctx.rotate(knife.thrown ? 0.5 : 0.15);
  ctx.fillStyle = '#c0c0c0';
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.lineTo(8, -4);
  ctx.lineTo(22, 0);
  ctx.lineTo(8, 4);
  ctx.lineTo(-22, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2413';
  ctx.fillRect(-30, -5, 10, 10);
  ctx.restore();
}

function drawPickup(ctx, pickup, world, time) {
  const x = pickup.worldX - world.distancePx;
  if (x < -60 || x > VIEW.width + 60) return;
  const bob = Math.sin(time * 4 + pickup.worldX * 0.01) * 4;
  const y = pickup.y + bob;
  if (pickup.kind === 'pumpkin') {
    ctx.fillStyle = '#e8862e';
    ellipse(ctx, x + 17, y + 16, 17, 14);
    ctx.fillStyle = '#c96a1e';
    ellipse(ctx, x + 10, y + 16, 5, 13);
    ellipse(ctx, x + 24, y + 16, 5, 13);
    ctx.fillStyle = '#5d8a3c';
    ctx.fillRect(x + 14, y - 2, 5, 8);
    return;
  }
  const golden = pickup.kind === 'goldenCorn';
  ctx.fillStyle = golden ? '#ffd94d' : '#f7c948';
  ellipse(ctx, x + 13, y + 17, 9, 15);
  ctx.fill();
  ctx.fillStyle = golden ? '#e8a90c' : '#d9a441';
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      ellipse(ctx, x + 9 + col * 8, y + 8 + row * 9, 2.5, 3.5);
    }
  }
  ctx.fillStyle = '#5d8a3c';
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 30);
  ctx.lineTo(x + 22, y + 30);
  ctx.lineTo(x + 13, y + 38);
  ctx.closePath();
  ctx.fill();
  if (golden) {
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x + 13, y + 17, 20 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// --- HUD ---------------------------------------------------------------------
function drawHud(ctx, world, muted) {
  ctx.save();
  ctx.fillStyle = 'rgba(58, 36, 19, 0.72)';
  roundRect(ctx, 12, 12, 936, 52, 12);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`SCORE ${world.score}`, 28, 34);
  ctx.fillText(`DIST ${Math.floor(world.distance)}m`, 28, 56);
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(world.stage.name.toUpperCase(), 330, 34);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`${Math.floor(world.distance)}/3000m to freedom`, 330, 56);
  // Lives as hearts.
  for (let i = 0; i < 3; i += 1) {
    const x = 640 + i * 34;
    const y = 38;
    ctx.fillStyle = i < world.lives ? '#e84a5f' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 12, y - 4, x - 4, y - 12, x, y - 4);
    ctx.bezierCurveTo(x + 4, y - 12, x + 12, y - 4, x, y + 8);
    ctx.fill();
  }
  // Farmer closeness meter.
  const closeness = farmerCloseness(world);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  roundRect(ctx, 760, 24, 160, 14, 7);
  ctx.fill();
  ctx.fillStyle = closeness > 0.66 ? '#e84a5f' : closeness > 0.4 ? '#f7a832' : '#7fae5a';
  roundRect(ctx, 760, 24, 160 * closeness, 14, 7);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FARMER', 840, 52);
  // Dash status sits below the bar, under the stage name, clear of the
  // meter, the sun and the kitchen window.
  ctx.textAlign = 'left';
  if (world.turkey.dashCooldown > 0) {
    ctx.fillStyle = 'rgba(255, 243, 214, 0.75)';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(`dash ${world.turkey.dashCooldown.toFixed(1)}s`, 330, 88);
  } else {
    ctx.fillStyle = '#9be15d';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('SHIFT = DASH!', 330, 88);
  }
  ctx.textAlign = 'right';
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.8)';
  ctx.fillText(muted ? 'M: sound off' : 'M: sound on', 948, 88);
  if (world.spotted) {
    const flash = Math.sin(world.time * 12) > 0;
    if (flash) {
      ctx.fillStyle = '#e84a5f';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPOTTED! RUN!', VIEW.width / 2, 120);
    }
  }
  ctx.restore();
}

// --- screens -------------------------------------------------------------------
function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(58, 36, 19, 0.82)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#f7c948';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
}

export function drawTitle(ctx, world, best) {
  drawBackground(ctx, world);
  ctx.fillStyle = 'rgba(58, 36, 19, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawPanel(ctx, 180, 70, 600, 400);
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOBBLE DASH', VIEW.width / 2, 150);
  ctx.fillStyle = CREAM;
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText("A turkey's great escape", VIEW.width / 2, 188);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Thanksgiving is coming. The farmer wants dinner.', VIEW.width / 2, 224);
  ctx.fillText('You want the forest. Run, jump, duck — and don\'t get caught.', VIEW.width / 2, 248);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#9be15d';
  ctx.fillText('SPACE / CLICK — jump      DOWN — duck & hide in hay', VIEW.width / 2, 292);
  ctx.fillText('SHIFT — dash      P — pause      M — sound', VIEW.width / 2, 316);
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 22px Georgia, serif';
  const pulse = 0.75 + Math.sin(world.time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS SPACE OR CLICK TO RUN', VIEW.width / 2, 360);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.fillStyle = CREAM;
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`Best escape so far: ${best} points`, VIEW.width / 2, 396);
  }
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.75)';
  ctx.fillText('Dodge the oven and the carving knives. Reach the forest gate at 3000m.', VIEW.width / 2, 428);
  // A little scene: the turkey facing the farmer across the panel's base.
  ctx.save();
  ctx.translate(300, 470);
  ctx.scale(0.9, 0.9);
  ctx.restore();
}

export function drawEnd(ctx, world, best, button) {
  drawBackground(ctx, world);
  const escaped = world.outcome === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(93, 122, 53, 0.5)' : 'rgba(58, 36, 19, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawPanel(ctx, 200, 90, 560, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#9be15d' : '#e84a5f';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 168);
  ctx.fillStyle = CREAM;
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText(world.cause, VIEW.width / 2, 206);
  ctx.font = '19px Georgia, serif';
  ctx.fillText(`Score: ${world.score}`, VIEW.width / 2, 248);
  ctx.fillText(`Distance: ${Math.floor(world.distance)}m of 3000m`, VIEW.width / 2, 276);
  ctx.fillText(`Corn collected: ${world.cornScore} points`, VIEW.width / 2, 304);
  if (world.score >= best && world.score > 0) {
    ctx.fillStyle = '#f7c948';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('NEW BEST ESCAPE!', VIEW.width / 2, 336);
  } else if (best > 0) {
    ctx.fillStyle = 'rgba(255, 243, 214, 0.8)';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`Best: ${best} points`, VIEW.width / 2, 336);
  }
  if (button) {
    ctx.fillStyle = '#f7c948';
    roundRect(ctx, button.x, button.y, button.width, button.height, 10);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('RUN AGAIN  (R)', button.x + button.width / 2, button.y + 32);
  }
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(58, 36, 19, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 48px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Press P or click to keep running', VIEW.width / 2, VIEW.height / 2 + 28);
}

// --- the frame -------------------------------------------------------------------
export function drawWorld(ctx, world, muted) {
  drawBackground(ctx, world);
  for (const pickup of world.pickups) {
    if (pickup.active) drawPickup(ctx, pickup, world, world.time);
  }
  for (const obstacle of world.obstacles) {
    if (obstacle.active) drawObstacle(ctx, obstacle, world);
  }
  for (const knife of world.knives) {
    if (knife.active) drawKnife(ctx, knife, world);
  }
  drawFarmer(ctx, world);
  drawTurkey(ctx, world, Math.floor(world.time * 10) % 2 === 0);
  drawHud(ctx, world, muted);
}
