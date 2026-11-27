// Gobble Dash — boot, the frame loop and the screen machine (title, play,
// paused, over). It wires input, sound, the world and the renderer together,
// and stages the screenshot scenes when the page is opened with ?shot=.
import { VIEW } from './config.js';
import { SoundBank } from './audio.js';
import { ACTION, Input, buttonHit } from './input.js';
import {
  EVENT_CAUGHT,
  EVENT_CORN,
  EVENT_DASH,
  EVENT_ESCAPED,
  EVENT_GOLDEN,
  EVENT_HIDE,
  EVENT_HIT,
  EVENT_JUMP,
  EVENT_PUMPKIN,
  EVENT_SPOTTED,
  EVENT_STUMBLE,
  EVENT_THROW,
  createWorld,
  resetWorld,
  stepWorld,
} from './world.js';
import { drawEnd, drawPaused, drawTitle, drawWorld } from './render.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, stageShot } from './shots.js';

const BEST_KEY = 'gobble-dash-best-score';
const RESTART_BUTTON = { x: 380, y: 386, width: 200, height: 48 };

function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch (error) {
    return 0;
  }
}

function writeBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch (error) {
    // Private mode or a host that blocks storage: the game plays on.
  }
}

function playEvent(sounds, event) {
  switch (event) {
    case EVENT_JUMP:
      sounds.jump();
      break;
    case EVENT_DASH:
      sounds.dash();
      break;
    case EVENT_CORN:
      sounds.corn();
      break;
    case EVENT_GOLDEN:
      sounds.goldenCorn();
      break;
    case EVENT_PUMPKIN:
      sounds.corn();
      break;
    case EVENT_HIT:
      sounds.thud();
      break;
    case EVENT_STUMBLE:
      sounds.thud();
      break;
    case EVENT_SPOTTED:
      sounds.spotted();
      break;
    case EVENT_CAUGHT:
      sounds.caught();
      break;
    case EVENT_ESCAPED:
      sounds.escaped();
      break;
    case EVENT_HIDE:
      sounds.gobble();
      break;
    case EVENT_THROW:
      break;
    default:
      break;
  }
}

export function startGame() {
  const canvas = document.getElementById('game');
  const status = document.getElementById('status');
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed')) || 20261127;

  const sounds = new SoundBank();
  const input = new Input(canvas);
  input.onFirstGesture = () => sounds.unlock();

  const world = createWorld(seed);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let lastTime = performance.now();
  let announced = '';

  function announce(text) {
    if (text === announced) return;
    announced = text;
    status.textContent = text;
  }

  function startRun() {
    resetWorld(world, seed + Math.floor(Math.random() * 100000));
    screen = SCREEN_PLAY;
    sounds.gobble();
    announce('Run! Jump the fences, dodge the knives, reach the forest gate.');
  }

  function endRun() {
    screen = SCREEN_OVER;
    if (world.score > best) {
      best = world.score;
      writeBest(best);
    }
    announce(
      world.outcome === 'escaped'
        ? `Escaped! Score ${world.score}. Press R to run again.`
        : `Caught! Score ${world.score}. Press R to run again.`,
    );
  }

  // Screenshot mode: stage the named scene, draw one frame, stop. The page
  // reports readiness so the screenshot driver knows when to shoot.
  if (shot) {
    const staged = stageShot(shot, world);
    screen = staged.screen;
    best = staged.best;
    if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
    else if (screen === SCREEN_OVER) drawEnd(ctx, world, best, null);
    else drawWorld(ctx, world, sounds.muted);
    document.title = `Gobble Dash — ${shot}`;
    window.__shotReady = true;
    window.__game = { world, screen };
    return;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (input.wasPressed(ACTION.mute)) {
      sounds.toggleMute();
    }

    if (screen === SCREEN_TITLE) {
      world.time += dt;
      drawTitle(ctx, world, best);
      if (input.wasPressed(ACTION.confirm) || input.wasPressed(ACTION.jump) || input.click) {
        sounds.unlock();
        startRun();
      }
    } else if (screen === SCREEN_PLAY) {
      if (input.wasPressed(ACTION.pause)) {
        screen = 'paused';
      } else {
        const events = stepWorld(world, dt, {
          jumpPressed: input.wasPressed(ACTION.jump),
          duckHeld: input.isHeld(ACTION.duck),
          dashPressed: input.wasPressed(ACTION.dash),
        });
        for (const event of events) playEvent(sounds, event);
        if (world.outcome !== 'playing') endRun();
        drawWorld(ctx, world, sounds.muted);
      }
    } else if (screen === 'paused') {
      drawWorld(ctx, world, sounds.muted);
      drawPaused(ctx);
      if (input.wasPressed(ACTION.pause) || input.click) screen = SCREEN_PLAY;
    } else if (screen === SCREEN_OVER) {
      drawEnd(ctx, world, best, RESTART_BUTTON);
      if (input.wasPressed(ACTION.restart) || input.wasPressed(ACTION.confirm) || buttonHit(input.click, RESTART_BUTTON)) {
        startRun();
      }
    }

    input.endFrame();
    requestAnimationFrame(frame);
  }

  // Exposed for the play-test driver: state it can read and assert on.
  window.__game = {
    get world() {
      return world;
    },
    get screen() {
      return screen;
    },
    startRun,
  };
  announce('Gobble Dash. Press space or click to run.');
  requestAnimationFrame(frame);
}

startGame();
