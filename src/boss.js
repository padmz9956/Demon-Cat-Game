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
    this.kind = 'angel';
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

// The living room's boss never leaves the floor: it stalks, charges and pounds
// the boards, sending floor-fire racing out both ways that has to be jumped.
// Its bar is the same sixteen pips as the kitchen's angel.
const FLOOR_SPEED = 0.75;
const FLOOR_SPEED_ENRAGED = 1.15;
const CHARGE_SPEED = 2.7;
const CHARGE_TICKS = 42;
const STALK_TICKS = 120;
// How long it plants itself before the floor moves: long enough to see it.
const WINDUP_TICKS = 34;
const SLAM_EVERY = 150;
const ENRAGED_SLAM_EVERY = 96;
const WAVE_SPEED = 2.35;
const WAVE_H = 10;

/** The living room's hearth mouse: a floor fight rather than a dive from above. */
export class GroundBoss {
  constructor(x, floorY) {
    this.kind = 'hearth';
    this.x = x;
    this.w = 32;
    this.h = 36;
    this.y = floorY - this.h;
    this.dir = 1;
    this.maxHp = 16;
    this.hp = this.maxHp;
    this.flash = 0;
    this.mode = 'stalk';
    this.timer = STALK_TICKS;
    this.slamTimer = SLAM_EVERY;
    // Ticks of wind-up left before the floor gives way.
    this.slam = 0;
    this.windup = WINDUP_TICKS;
    this.t = 0;
  }

  /** The fight quickens once its bar is half gone. */
  get enraged() {
    return this.hp * 2 <= this.maxHp;
  }

  /** One tick: stalk, charge or plant for a slam; hand back any new waves. */
  update(level, playerX) {
    this.t += 1;
    if (this.flash > 0) this.flash -= 1;

    if (this.slam > 0) {
      this.slam -= 1;
      if (this.slam > 0) return null;
      this.slamTimer = this.enraged ? ENRAGED_SLAM_EVERY : SLAM_EVERY;
      // Both ways from its feet: low enough to jump, fast enough to matter.
      const y = this.y + this.h - WAVE_H;
      const x = this.x + this.w / 2 - 6;
      return [
        { kind: 'wave', x, y, w: 12, h: WAVE_H, vx: -WAVE_SPEED },
        { kind: 'wave', x, y, w: 12, h: WAVE_H, vx: WAVE_SPEED },
      ];
    }

    this.slamTimer -= 1;
    if (this.slamTimer <= 0) {
      this.slam = this.windup;
      return null;
    }

    // It always turns to the player, so a charge reads before it starts.
    const gap = playerX - (this.x + this.w / 2);
    if (gap !== 0) this.dir = gap < 0 ? -1 : 1;

    if (this.mode === 'stalk') {
      this.x += this.dir * (this.enraged ? FLOOR_SPEED_ENRAGED : FLOOR_SPEED);
      this.timer -= 1;
      if (this.timer <= 0) {
        this.mode = 'charge';
        this.timer = CHARGE_TICKS;
      }
    } else {
      this.x += this.dir * CHARGE_SPEED;
      this.timer -= 1;
      if (this.timer <= 0) {
        this.mode = 'stalk';
        this.timer = STALK_TICKS;
      }
    }

    const minX = TILE;
    const maxX = level.width * TILE - TILE - this.w;
    if (this.x < minX) {
      this.x = minX;
      this.dir = 1;
      this.mode = 'stalk';
      this.timer = STALK_TICKS;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.dir = -1;
      this.mode = 'stalk';
      this.timer = STALK_TICKS;
    }
    return null;
  }

  hit(dmg = 1) {
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 10;
    return this.hp === 0;
  }
}
