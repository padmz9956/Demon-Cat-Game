const MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  KeyZ: 'jump',
  KeyX: 'attack',
  KeyE: 'attack',
  KeyK: 'attack',
};

// Xbox-style gamepad (Standard Gamepad layout): A jumps, X fires the power,
// Start pauses, d-pad and the left stick steer.
const PAD_BUTTONS = {
  0: 'jump', // A
  2: 'attack', // X
  12: 'jump', // d-pad up
  14: 'left', // d-pad left
  15: 'right', // d-pad right
};
const STICK_DEADZONE = 0.5;

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.touchDown = new Set();
    this.touchPressed = new Set();
    this.padDown = new Set();
    this.padPressed = new Set();
    this.padPrev = new Set();
    this.menu = new Set();
    this.padPrevMenu = { confirm: false, cancel: false, pause: false };
    this.padConnected = false;

    window.addEventListener('keydown', (e) => {
      const action = MAP[e.code];
      if (!action) return;
      if (!e.repeat) this.pressed.add(action);
      this.keys.add(action);
      e.preventDefault();
    });

    window.addEventListener('keyup', (e) => {
      const action = MAP[e.code];
      if (!action) return;
      this.keys.delete(action);
      e.preventDefault();
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressed.clear();
      this.touchDown.clear();
      this.touchPressed.clear();
      this.padDown.clear();
      this.padPressed.clear();
      this.padPrev.clear();
    });
  }

  /** Read the first connected gamepad and merge it into the key state. */
  poll() {
    const list =
      typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const p of list) {
      if (p && p.connected) {
        pad = p;
        break;
      }
    }
    this.padConnected = !!pad;

    const held = new Set();
    const nowMenu = { confirm: false, cancel: false, pause: false };
    if (pad) {
      for (const index of Object.keys(PAD_BUTTONS)) {
        const button = pad.buttons[index];
        if (button && button.pressed) held.add(PAD_BUTTONS[index]);
      }
      nowMenu.confirm = !!(pad.buttons[0] && pad.buttons[0].pressed);
      nowMenu.cancel = !!(pad.buttons[1] && pad.buttons[1].pressed);
      nowMenu.pause = !!(pad.buttons[9] && pad.buttons[9].pressed);

      const ax = pad.axes[0] || 0;
      const ay = pad.axes[1] || 0;
      if (ax < -STICK_DEADZONE) held.add('left');
      if (ax > STICK_DEADZONE) held.add('right');
      if (ay < -STICK_DEADZONE) held.add('jump');
    }

    for (const action of held) {
      if (!this.padPrev.has(action)) this.padPressed.add(action);
    }
    this.padPrev = held;
    this.padDown = held;

    for (const name of ['confirm', 'cancel', 'pause']) {
      if (nowMenu[name] && !this.padPrevMenu[name]) this.menu.add(name);
    }
    this.padPrevMenu = nowMenu;
  }

  /** A phone's on-screen button: held, and one-shot, like a key press. */
  press(action) {
    this.touchDown.add(action);
    this.touchPressed.add(action);
  }

  release(action) {
    this.touchDown.delete(action);
  }

  /** A tapped menu control, read once by the menu handler like a pad press. */
  pressMenu(name) {
    this.menu.add(name);
  }

  isDown(action) {
    return this.keys.has(action) || this.padDown.has(action) || this.touchDown.has(action);
  }

  wasPressed(action) {
    return (
      this.pressed.has(action) || this.padPressed.has(action) || this.touchPressed.has(action)
    );
  }

  menuWasPressed(name) {
    return this.menu.has(name);
  }

  /** Menu presses are one-shot: drop them whether or not the game stepped. */
  endMenu() {
    this.menu.clear();
  }

  endStep() {
    this.pressed.clear();
    this.padPressed.clear();
    this.touchPressed.clear();
    this.menu.clear();
  }
}
