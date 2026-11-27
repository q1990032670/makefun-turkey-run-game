// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (jump before anything tall, duck under high knives,
// dash when the farmer closes in), so every frame is what a real run looks
// like and the same seed always gives the same frame.
import { GROUND_Y, TURKEY } from './config.js';
import { createWorld, stepWorld } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const STEP = 1 / 60;
const START_SECONDS = 4;
const PLAY_SECONDS = 11.5;
const KITCHEN_SECONDS = 150;
const END_LIMIT_SECONDS = 600;

function obstacleAhead(world, lookAhead) {
  const turkeyFront = TURKEY.x + TURKEY.width;
  let nearest = null;
  for (const obstacle of world.obstacles) {
    if (!obstacle.active || obstacle.kind === 'mud') continue;
    const x = obstacle.worldX - world.distancePx;
    // Still overlapping the turkey's body counts: a low branch must be
    // ducked under until its far end has passed, not just until its near
    // end reaches the turkey's nose.
    if (x + obstacle.width > TURKEY.x && x < turkeyFront + lookAhead) {
      if (!nearest || x < nearest.x) nearest = { x, kind: obstacle.kind, height: obstacle.height };
    }
  }
  return nearest;
}

function knifeAhead(world, lookAhead) {
  // Knives are thrown by the farmer behind the turkey, so they close in
  // from the left, not from ahead: look behind for the nearest live one.
  let nearest = null;
  for (const knife of world.knives) {
    if (!knife.active) continue;
    const x = knife.worldX - world.distancePx;
    if (x > TURKEY.x - lookAhead && x < TURKEY.x + TURKEY.width) {
      if (!nearest || x > nearest.x) nearest = { x, kind: knife.kind, y: knife.y };
    }
  }
  return nearest;
}

// Decide one frame of input: jump over what is coming, duck under high
// knives and low branches, dash when the farmer closes in. Jumps are timed
// in seconds, not pixels: the turkey must be at the top of its arc while an
// obstacle crosses its body, and that window is the same at any run speed.
export function autopilot(world) {
  const turkey = world.turkey;
  const speed = Math.max(1, world.speed);
  const jumpLeadSeconds = 0.2;
  const duckLead = speed * 0.3;
  const obstacle = obstacleAhead(world, speed * 0.6);
  const knife = knifeAhead(world, duckLead + 90);
  let jumpPressed = false;
  let duckHeld = false;
  let dashPressed = false;

  if (knife) {
    const high = knife.y < GROUND_Y - 30;
    if (high && turkey.grounded) duckHeld = true;
    if (!high && turkey.grounded) jumpPressed = true;
  }
  if (obstacle) {
    if (obstacle.kind === 'branch') {
      if (turkey.grounded) duckHeld = true;
    } else if (obstacle.kind === 'haybale' && world.farmer.gap < 70 && turkey.grounded) {
      // Hide when the farmer is close and a bale is right there.
      duckHeld = true;
    } else if (turkey.grounded) {
      const secondsToReach = (obstacle.x - (TURKEY.x + TURKEY.width)) / speed;
      if (secondsToReach < jumpLeadSeconds) jumpPressed = true;
    }
  }
  if (world.farmer.gap < 120 && turkey.dashCooldown <= 0) dashPressed = true;
  return { jumpPressed, duckHeld, dashPressed };
}

function runForward(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = pilot ? autopilot(world) : { jumpPressed: false, duckHeld: false, dashPressed: false };
    stepWorld(world, STEP, input);
    if (world.outcome !== 'playing') break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. Scenes: start (title), play (farmyard run), kitchen (a run
 * deep in the kitchen stage), end (an escaped run at the forest gate).
 */
export function stageShot(name, world) {
  const fresh = createWorld(7);
  Object.keys(fresh).forEach((key) => {
    world[key] = fresh[key];
  });
  if (name === 'play') {
    runForward(world, PLAY_SECONDS, true);
    return { screen: world.outcome === 'playing' ? SCREEN_PLAY : SCREEN_OVER, best: world.score };
  }
  if (name === 'kitchen') {
    runForward(world, KITCHEN_SECONDS, true);
    return { screen: world.outcome === 'playing' ? SCREEN_PLAY : SCREEN_OVER, best: world.score };
  }
  if (name === 'end') {
    // A careful pilot makes the escape, so the end scene shows the turkey
    // free at the forest gate. If the pilot ever fails, the scene shows the
    // real outcome instead — the frame is never staged by hand.
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      stepWorld(world, STEP, autopilot(world));
      if (world.outcome !== 'playing') break;
    }
    return { screen: SCREEN_OVER, best: world.score };
  }
  // Default: the title scene, with the farm idling behind it.
  runForward(world, START_SECONDS, false);
  return { screen: SCREEN_TITLE, best: 0 };
}
