// Gobble Dash — tuning, stages and spawn tables for the turkey escape run.
// One clear job: every number the game balances on lives here, so tuning never
// means hunting through the physics or the drawing code.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 468;
export const PIXELS_PER_METRE = 24;
export const ESCAPE_DISTANCE = 3000;

export const TURKEY = {
  x: 210,
  width: 62,
  height: 54,
  duckHeight: 32,
  gravity: 2300,
  jumpVelocity: -980,
  dashSpeed: 170,
  dashTime: 0.55,
  dashCooldown: 3.0,
  hideTime: 2.2,
};

export const FARMER = {
  startGap: 165,
  maxGap: 180,
  pressurePerSecond: 1.0,
  hitClosesGap: 26,
  dashOpensGap: 14,
  hideResetsGap: 175,
};

export const RUN = {
  baseSpeed: 285,
  speedPerMetre: 0.055,
  maxSpeed: 540,
  stumbleSlow: 0.55,
  stumbleTime: 1.0,
  invulnerableTime: 1.3,
  startLives: 3,
};

// The run crosses four places on the way out: the farmyard, the barnyard,
// the kitchen, then the forest gate. Each stage brings its own dangers.
export const STAGES = [
  { name: 'The Farmyard', from: 0, to: 900, sky: ['#ffd9a0', '#ff9e5e'], ground: '#8a5a2b' },
  { name: 'The Barnyard', from: 900, to: 1900, sky: ['#ffc98a', '#e8703a'], ground: '#7a4e24' },
  { name: 'The Kitchen', from: 1900, to: 2800, sky: ['#f7b267', '#c65d21'], ground: '#6b4423' },
  { name: 'The Forest Gate', from: 2800, to: 3000, sky: ['#ffe3ae', '#7fae5a'], ground: '#5d7a35' },
];

// Obstacle kinds. `h` is height in px, `w` width; `clear` says how to beat it.
export const OBSTACLES = {
  fence: { w: 26, h: 74, clear: 'jump', score: 5 },
  haybale: { w: 58, h: 52, clear: 'jump-or-hide', score: 5 },
  oven: { w: 72, h: 118, clear: 'jump', score: 10 },
  pitchfork: { w: 20, h: 66, clear: 'jump', score: 5 },
  rollingPin: { w: 64, h: 26, clear: 'jump', score: 5 },
  pot: { w: 56, h: 48, clear: 'jump', score: 5 },
  log: { w: 70, h: 40, clear: 'jump', score: 5 },
  // A low branch hangs overhead: standing it clips the turkey's head,
  // ducking slips under it. `lift` raises it off the ground.
  branch: { w: 90, h: 30, lift: 40, clear: 'duck', score: 5 },
  mud: { w: 96, h: 12, clear: 'jump-or-slow', score: 0 },
};

// A thrown carving knife. High ones fly at head height (duck under them);
// low ones skim the ground (jump over them). A standing turkey's head tops
// out at GROUND_Y - 54 and a ducking one's at GROUND_Y - 32, so a high knife
// at 420 clips a standing bird and clears a ducking one.
export const KNIFE = { w: 46, h: 10, speed: 520, highY: 420, lowY: 446, approach: 180 };

// Pickups.
export const PICKUPS = {
  corn: { w: 26, h: 34, score: 10 },
  goldenCorn: { w: 26, h: 34, score: 50 },
  pumpkin: { w: 34, h: 30, score: 25, life: 1 },
};

// Spawn patterns per stage: each entry is [kind, ...] laid out left to right.
// Carving knives are not in the patterns — the farmer throws those himself,
// from behind, so every knife in the game has a thrower.
export const PATTERNS = {
  farmyard: [
    ['fence'],
    ['haybale'],
    ['fence', 'fence'],
    ['mud'],
    ['haybale', 'fence'],
    ['fence', 'mud'],
    ['pitchfork'],
  ],
  barnyard: [
    ['fence'],
    ['haybale'],
    ['pitchfork', 'fence'],
    ['fence', 'fence', 'mud'],
    ['haybale', 'mud'],
    ['mud', 'pitchfork'],
  ],
  kitchen: [
    ['oven'],
    ['oven', 'pot'],
    ['rollingPin', 'pot'],
    ['oven'],
    ['pot', 'rollingPin', 'pot'],
    ['rollingPin', 'oven'],
  ],
  forest: [
    ['log', 'branch'],
    ['fence', 'log'],
    ['branch', 'branch'],
    ['log'],
  ],
};

export function stageFor(distance) {
  for (const stage of STAGES) {
    if (distance >= stage.from && distance < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

export function patternTableFor(distance) {
  const stage = stageFor(distance);
  if (stage.name === 'The Farmyard') return PATTERNS.farmyard;
  if (stage.name === 'The Barnyard') return PATTERNS.barnyard;
  if (stage.name === 'The Kitchen') return PATTERNS.kitchen;
  return PATTERNS.forest;
}
