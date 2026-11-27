// Gobble Dash — the world: physics, spawning, the chasing farmer, collisions
// and scoring. Pure logic, no canvas and no DOM, so a run can be simulated
// headlessly (the screenshot scenes and the play-tests do exactly that).
import {
  ESCAPE_DISTANCE,
  FARMER,
  GROUND_Y,
  KNIFE,
  OBSTACLES,
  PATTERNS,
  PICKUPS,
  PIXELS_PER_METRE,
  RUN,
  TURKEY,
  VIEW,
  patternTableFor,
  stageFor,
} from './config.js';
import { chance, makeRandom, pick, range } from './random.js';

export const OUTCOME_PLAYING = 'playing';
export const OUTCOME_CAUGHT = 'caught';
export const OUTCOME_ESCAPED = 'escaped';

export const EVENT_JUMP = 'jump';
export const EVENT_DASH = 'dash';
export const EVENT_CORN = 'corn';
export const EVENT_GOLDEN = 'golden';
export const EVENT_PUMPKIN = 'pumpkin';
export const EVENT_HIT = 'hit';
export const EVENT_STUMBLE = 'stumble';
export const EVENT_SPOTTED = 'spotted';
export const EVENT_CAUGHT = 'caught';
export const EVENT_ESCAPED = 'escaped';
export const EVENT_HIDE = 'hide';
export const EVENT_THROW = 'throw';

const GROUND_TOP = GROUND_Y - 0;

export function createWorld(seed = 20261127) {
  const random = makeRandom(seed);
  const world = {
    seed,
    random,
    time: 0,
    distance: 0,
    distancePx: 0,
    score: 0,
    cornScore: 0,
    lives: RUN.startLives,
    outcome: OUTCOME_PLAYING,
    cause: '',
    speed: RUN.baseSpeed,
    stage: stageFor(0),
    turkey: {
      y: GROUND_TOP - TURKEY.height,
      vy: 0,
      grounded: true,
      ducking: false,
      hiding: false,
      hideTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      invulnerable: 0,
      stumbleTimer: 0,
      runCycle: 0,
    },
    farmer: { gap: FARMER.startGap, throwTimer: 2.5, searching: false },
    obstacles: [],
    knives: [],
    pickups: [],
    nextSpawnAt: 14,
    spawnCursor: 0,
    spotted: false,
    bestCombo: 0,
    events: [],
  };
  return world;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed === undefined ? world.seed : seed);
  Object.keys(fresh).forEach((key) => {
    world[key] = fresh[key];
  });
}

function turkeyBox(world) {
  const turkey = world.turkey;
  const height = turkey.ducking || turkey.hiding ? TURKEY.duckHeight : TURKEY.height;
  return {
    x: TURKEY.x,
    y: turkey.y + (TURKEY.height - height),
    width: TURKEY.width,
    height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function screenX(world, worldX) {
  return worldX - world.distancePx;
}

function spawnPattern(world) {
  const table = patternTableFor(world.distance);
  const pattern = pick(world.random, table);
  const baseX = world.distancePx + VIEW.width + 140;
  let cursor = 0;
  for (const kind of pattern) {
    const spec = OBSTACLES[kind];
    world.obstacles.push({
      kind,
      worldX: baseX + cursor,
      width: spec.w,
      height: spec.h,
      y: GROUND_Y - spec.h - (spec.lift || 0),
      active: true,
      passed: false,
      triggered: false,
    });
    // Items sit far enough apart that the turkey can land from one jump
    // before the next obstacle arrives, even at the top run speed, where a
    // jump carries it 459 px: 480 px between items leaves a grounded beat.
    cursor += 480;
  }
  // Corn often trails a pattern: a little arc the turkey can hop through.
  if (chance(world.random, 0.75)) {
    const cornY = GROUND_Y - 120;
    const count = 3 + Math.floor(world.random() * 3);
    for (let i = 0; i < count; i += 1) {
      const golden = chance(world.random, 0.12);
      world.pickups.push({
        kind: golden ? 'goldenCorn' : 'corn',
        worldX: baseX + cursor + 40 + i * 34,
        y: cornY - Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 46,
        width: PICKUPS.corn.w,
        height: PICKUPS.corn.h,
        active: true,
      });
    }
  }
  if (chance(world.random, 0.06)) {
    world.pickups.push({
      kind: 'pumpkin',
      worldX: baseX + cursor + 220,
      y: GROUND_Y - PICKUPS.pumpkin.h,
      width: PICKUPS.pumpkin.w,
      height: PICKUPS.pumpkin.h,
      active: true,
    });
  }
  const patternWidth = cursor + 260;
  world.nextSpawnAt = world.distance + (patternWidth + range(world.random, 300, 560)) / PIXELS_PER_METRE;
}

function throwKnife(world) {
  const high = chance(world.random, 0.5);
  world.knives.push({
    worldX: world.distancePx + TURKEY.x - world.farmer.gap + 40,
    y: high ? KNIFE.highY : KNIFE.lowY,
    width: KNIFE.w,
    height: KNIFE.h,
    active: true,
    kind: high ? 'knifeHigh' : 'knifeLow',
    thrown: true,
  });
  world.events.push(EVENT_THROW);
}

function hitTurkey(world, cause) {
  const turkey = world.turkey;
  if (turkey.invulnerable > 0 || turkey.hiding) return;
  world.lives -= 1;
  world.farmer.gap = Math.max(0, world.farmer.gap - FARMER.hitClosesGap);
  turkey.invulnerable = RUN.invulnerableTime;
  world.events.push(EVENT_HIT);
  if (world.lives <= 0) {
    world.outcome = OUTCOME_CAUGHT;
    world.cause = cause;
    world.events.push(EVENT_CAUGHT);
  }
}

function currentSpeed(world) {
  const turkey = world.turkey;
  if (turkey.hiding) return 0;
  let speed = Math.min(RUN.maxSpeed, RUN.baseSpeed + world.distance * RUN.speedPerMetre);
  if (turkey.stumbleTimer > 0) speed *= RUN.stumbleSlow;
  if (turkey.dashTimer > 0) speed += TURKEY.dashSpeed;
  return speed;
}

// One fixed step. `input` is { jumpPressed, duckHeld, dashPressed }.
export function stepWorld(world, dt, input) {
  world.events = [];
  if (world.outcome !== OUTCOME_PLAYING) return world.events;
  const turkey = world.turkey;
  world.time += dt;

  // --- player actions -------------------------------------------------
  turkey.ducking = Boolean(input.duckHeld) && turkey.grounded && !turkey.hiding;
  if (input.jumpPressed) {
    if (turkey.hiding) {
      turkey.hiding = false;
      turkey.hideTimer = 0;
    } else if (turkey.grounded) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.grounded = false;
      turkey.ducking = false;
      world.events.push(EVENT_JUMP);
    }
  }
  if (input.dashPressed && turkey.dashCooldown <= 0 && !turkey.hiding) {
    turkey.dashTimer = TURKEY.dashTime;
    turkey.dashCooldown = TURKEY.dashCooldown;
    world.farmer.gap = Math.min(FARMER.maxGap, world.farmer.gap + FARMER.dashOpensGap);
    world.events.push(EVENT_DASH);
  }

  // --- hide in a haybale ----------------------------------------------
  if (!turkey.hiding && turkey.ducking && turkey.grounded) {
    const box = turkeyBox(world);
    for (const obstacle of world.obstacles) {
      if (!obstacle.active || obstacle.kind !== 'haybale') continue;
      const obstacleBox = { x: screenX(world, obstacle.worldX), y: obstacle.y, width: obstacle.width, height: obstacle.height };
      if (boxesOverlap(box, obstacleBox)) {
        turkey.hiding = true;
        turkey.hideTimer = TURKEY.hideTime;
        turkey.ducking = false;
        world.farmer.searching = true;
        world.events.push(EVENT_HIDE);
        break;
      }
    }
  }
  if (turkey.hiding) {
    turkey.hideTimer -= dt;
    world.farmer.gap = Math.min(FARMER.maxGap, world.farmer.gap + 70 * dt);
    if (turkey.hideTimer <= 0) {
      turkey.hiding = false;
      world.farmer.searching = false;
    }
  }

  // --- timers ----------------------------------------------------------
  turkey.dashTimer = Math.max(0, turkey.dashTimer - dt);
  turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
  turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
  turkey.stumbleTimer = Math.max(0, turkey.stumbleTimer - dt);

  // --- vertical physics -------------------------------------------------
  if (!turkey.grounded) {
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_TOP - TURKEY.height) {
      turkey.y = GROUND_TOP - TURKEY.height;
      turkey.vy = 0;
      turkey.grounded = true;
    }
  }
  turkey.runCycle += dt * (turkey.grounded ? 11 : 4);

  // --- scroll ------------------------------------------------------------
  world.speed = currentSpeed(world);
  const travelled = (world.speed * dt) / PIXELS_PER_METRE;
  world.distance += travelled;
  world.distancePx += world.speed * dt;
  world.score = Math.floor(world.distance) + world.cornScore;
  world.stage = stageFor(world.distance);

  // --- farmer pressure ----------------------------------------------------
  if (!turkey.hiding) {
    world.farmer.gap -= FARMER.pressurePerSecond * dt;
  }
  const wasSpotted = world.spotted;
  world.spotted = world.farmer.gap < 60;
  if (world.spotted && !wasSpotted) world.events.push(EVENT_SPOTTED);
  if (world.farmer.gap <= 0) {
    world.outcome = OUTCOME_CAUGHT;
    world.cause = 'The farmer caught up with you.';
    world.events.push(EVENT_CAUGHT);
    return world.events;
  }

  // --- farmer throws knives from the barnyard on ---------------------------
  // He only throws while the turkey is on the ground and the lane ahead is
  // clear: a knife thrown at a bird mid-jump, or one that arrives together
  // with a fence, would be impossible to dodge, and this is a fair chase.
  world.farmer.throwTimer -= dt;
  const laneClear = !world.obstacles.some(
    (obstacle) =>
      obstacle.active &&
      screenX(world, obstacle.worldX) > TURKEY.x &&
      screenX(world, obstacle.worldX) < TURKEY.x + 550,
  );
  if (world.farmer.throwTimer <= 0 && world.distance > 850 && !turkey.hiding && turkey.grounded && laneClear) {
    throwKnife(world);
    world.farmer.throwTimer = range(world.random, 2.4, 3.8);
  }

  // --- spawning -------------------------------------------------------------
  if (world.distance >= world.nextSpawnAt) spawnPattern(world);

  // --- collisions ------------------------------------------------------------
  const box = turkeyBox(world);
  const cullX = world.distancePx - 300;
  for (const obstacle of world.obstacles) {
    if (!obstacle.active) continue;
    const obstacleBox = { x: screenX(world, obstacle.worldX), y: obstacle.y, width: obstacle.width, height: obstacle.height };
    if (obstacle.worldX < cullX) {
      obstacle.active = false;
      continue;
    }
    if (obstacle.kind === 'mud') {
      if (!obstacle.triggered && turkey.grounded && boxesOverlap(box, obstacleBox)) {
        obstacle.triggered = true;
        turkey.stumbleTimer = RUN.stumbleTime;
        world.farmer.gap = Math.max(0, world.farmer.gap - 10);
        world.events.push(EVENT_STUMBLE);
      }
      continue;
    }
    if (obstacle.kind === 'haybale' && turkey.hiding) continue;
    if (!obstacle.passed && screenX(world, obstacle.worldX) + obstacle.width < TURKEY.x) {
      obstacle.passed = true;
      world.cornScore += OBSTACLES[obstacle.kind].score;
    }
    if (boxesOverlap(box, obstacleBox)) {
      hitTurkey(world, `You tripped over a ${obstacle.kind}.`);
      obstacle.active = false;
      if (world.outcome !== OUTCOME_PLAYING) return world.events;
    }
  }
  for (const knife of world.knives) {
    if (!knife.active) continue;
    // A thrown knife flies forward, toward the turkey: it closes on screen
    // at a steady approach speed whatever the run's speed is.
    if (knife.thrown) knife.worldX += (world.speed + KNIFE.approach) * dt;
    const knifeBox = { x: screenX(world, knife.worldX), y: knife.y, width: knife.width, height: knife.height };
    if (knife.worldX < cullX || screenX(world, knife.worldX) > VIEW.width + 200) {
      knife.active = false;
      continue;
    }
    if (boxesOverlap(box, knifeBox)) {
      hitTurkey(world, 'A carving knife caught you.');
      knife.active = false;
      if (world.outcome !== OUTCOME_PLAYING) return world.events;
    }
  }
  for (const pickup of world.pickups) {
    if (!pickup.active) continue;
    const pickupBox = { x: screenX(world, pickup.worldX), y: pickup.y, width: pickup.width, height: pickup.height };
    if (pickup.worldX < cullX) {
      pickup.active = false;
      continue;
    }
    if (boxesOverlap(box, pickupBox)) {
      pickup.active = false;
      if (pickup.kind === 'corn') {
        world.cornScore += PICKUPS.corn.score;
        world.events.push(EVENT_CORN);
      } else if (pickup.kind === 'goldenCorn') {
        world.cornScore += PICKUPS.goldenCorn.score;
        world.events.push(EVENT_GOLDEN);
      } else if (pickup.kind === 'pumpkin') {
        world.cornScore += PICKUPS.pumpkin.score;
        world.lives = Math.min(3, world.lives + PICKUPS.pumpkin.life);
        world.events.push(EVENT_PUMPKIN);
      }
    }
  }

  // --- escape ------------------------------------------------------------------
  if (world.distance >= ESCAPE_DISTANCE) {
    world.outcome = OUTCOME_ESCAPED;
    world.cause = 'You reached the forest gate — free at last!';
    world.events.push(EVENT_ESCAPED);
  }
  return world.events;
}

// How close the farmer is, 0 (caught) to 1 (far behind).
export function farmerCloseness(world) {
  return 1 - world.farmer.gap / FARMER.maxGap;
}
