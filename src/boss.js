import { TILE } from './world.js';

// Hover band at the top, dive band low enough for a jump and a swipe.
const HOVER_Y = 52;
const DIVE_Y = 92;
const SPEED = 1.05;
// Slower than Mittens, so a player who keeps moving stays out from under it.
const AIM_SPEED = 2;
const HIGH_TICKS = 200;
const LOW_TICKS = 130;
const DROP_EVERY = 54;

/** The kitchen's angel mouse: hovers and drops cheese, then dives into reach. */
export class Boss {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 30;
    this.h = 34;
    this.dir = 1;
    this.maxHp = 16;
    this.hp = this.maxHp;
    this.flash = 0;
    this.mode = 'high';
    this.timer = HIGH_TICKS;
    this.dropTimer = 80;
    this.t = 0;
  }

  /** One tick: track, hover or dive, and return a cheese to drop (or null). */
  update(level, playerX) {
    this.t += 1;
    if (this.flash > 0) this.flash -= 1;

    if (this.mode === 'high') {
      // Hover over Mittens' column, so standing still is not safe.
      const gap = playerX - (this.x + this.w / 2);
      this.dir = gap < 0 ? -1 : 1;
      this.x += this.dir * Math.min(Math.abs(gap), AIM_SPEED);
    } else {
      this.x += this.dir * SPEED;
    }

    const minX = TILE;
    const maxX = level.width * TILE - TILE - this.w;
    if (this.x < minX) {
      this.x = minX;
      this.dir = 1;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.dir = -1;
    }

    this.timer -= 1;
    if (this.timer <= 0) {
      this.mode = this.mode === 'high' ? 'low' : 'high';
      this.timer = this.mode === 'high' ? HIGH_TICKS : LOW_TICKS;
    }

    const target = this.mode === 'high' ? HOVER_Y + Math.sin(this.t * 0.05) * 6 : DIVE_Y;
    const step = target - this.y;
    this.y += Math.sign(step) * Math.min(Math.abs(step), 1.6);

    if (this.mode === 'high' && this.y < HOVER_Y + 12) {
      this.dropTimer -= 1;
      if (this.dropTimer <= 0) {
        this.dropTimer = DROP_EVERY;
        return { x: this.x + this.w / 2 - 5, y: this.y + this.h - 2, w: 10, h: 8, vy: 0.4 };
      }
    }
    return null;
  }

  hit(dmg = 1) {
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 10;
    return this.hp === 0;
  }
}
