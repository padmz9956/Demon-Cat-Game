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
  KeyJ: 'attack',
  KeyK: 'attack',
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();

    window.addEventListener('keydown', (e) => {
      const action = MAP[e.code];
      if (!action) return;
      if (!e.repeat) this.pressed.add(action);
      this.down.add(action);
      e.preventDefault();
    });

    window.addEventListener('keyup', (e) => {
      const action = MAP[e.code];
      if (!action) return;
      this.down.delete(action);
      e.preventDefault();
    });

    window.addEventListener('blur', () => {
      this.down.clear();
      this.pressed.clear();
    });
  }

  isDown(action) {
    return this.down.has(action);
  }

  wasPressed(action) {
    return this.pressed.has(action);
  }

  endStep() {
    this.pressed.clear();
  }
}
