// Keyboard, mouse and touch input for Gobble Dash. The game reads a small
// state object each frame (held keys, and one-shot presses), and the menus
// read click positions in canvas coordinates. Nothing here knows about the
// game rules — it only reports what the player did.
export const ACTION = {
  jump: 'jump',
  duck: 'duck',
  dash: 'dash',
  pause: 'pause',
  restart: 'restart',
  mute: 'mute',
  confirm: 'confirm',
};

const KEY_BINDINGS = {
  Space: ACTION.jump,
  ArrowUp: ACTION.jump,
  KeyW: ACTION.jump,
  ArrowDown: ACTION.duck,
  KeyS: ACTION.duck,
  ShiftLeft: ACTION.dash,
  ShiftRight: ACTION.dash,
  KeyX: ACTION.dash,
  KeyP: ACTION.pause,
  Escape: ACTION.pause,
  KeyR: ACTION.restart,
  KeyM: ACTION.mute,
  Enter: ACTION.confirm,
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.click = null;
    this.onFirstGesture = null;
    this._gestured = false;
    this._onKeyDown = (event) => this._key(event, true);
    this._onKeyUp = (event) => this._key(event, false);
    this._onPointerDown = (event) => this._pointer(event);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  _gesture() {
    if (this._gestured) return;
    this._gestured = true;
    if (this.onFirstGesture) this.onFirstGesture();
  }

  _key(event, down) {
    const action = KEY_BINDINGS[event.code];
    if (!action) return;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    this._gesture();
    if (down) {
      if (!event.repeat) this.pressed.add(action);
      this.held.add(action);
    } else {
      this.held.delete(action);
    }
  }

  _pointer(event) {
    this._gesture();
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.click = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
    // A tap on the canvas is a jump, exactly like Space.
    this.pressed.add(ACTION.jump);
    this.held.add(ACTION.jump);
    window.setTimeout(() => this.held.delete(ACTION.jump), 120);
  }

  isHeld(action) {
    return this.held.has(action);
  }

  wasPressed(action) {
    return this.pressed.has(action);
  }

  // Call once per frame after the game has read the presses.
  endFrame() {
    this.pressed.clear();
    this.click = null;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
  }
}

// A rectangular button the menus draw and test clicks against.
export function buttonHit(click, button) {
  if (!click || !button) return false;
  return (
    click.x >= button.x &&
    click.x <= button.x + button.width &&
    click.y >= button.y &&
    click.y <= button.y + button.height
  );
}
