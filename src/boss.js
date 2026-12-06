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
// Close in, the floor stays still: it rears back and swipes with a paw. The
// paw reaches further than the range that starts it, so backing off is the
// only way to make the swing miss; it lands low, so a jump clears it too.
const MELEE_RANGE = 46;
// It keeps the boards between you: it closes in only while there is more room
// than this left, so backing off to fight at range still brings the floor waves.
const HOLD_DISTANCE = 70;
// Long enough that the glint reads before the paw lands, even up close: at the
// range that starts it, stepping away clears the reach with ticks to spare.
const STRIKE_WINDUP = 42;
const STRIKE_ACTIVE = 8;
const STRIKE_REST = 34;
const STRIKE_REACH = 30;
// The paw comes down this much below its own height, always on the boards.
const STRIKE_H = 22;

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
    // Ticks of rear-back left, then of the paw being out, then before the
    // next swing. The hitbox only exists while the paw is out.
    this.strike = 0;
    this.strikeWindup = STRIKE_WINDUP;
    this.paw = 0;
    this.pawRest = 0;
    this.hitbox = null;
    this.t = 0;
  }

  /** The fight quickens once its bar is half gone. */
  get enraged() {
    return this.hp * 2 <= this.maxHp;
  }

  /**
   * One tick: swipe when close, slam the floor when the player is far away;
   * hand back any new waves.
   */
  update(level, playerX) {
    this.t += 1;
    if (this.flash > 0) this.flash -= 1;

    // A paw already coming down finishes its swing, wherever the player runs.
    if (this.paw > 0) {
      this.paw -= 1;
      if (this.paw === 0) {
        this.hitbox = null;
        this.pawRest = STRIKE_REST;
      }
      return null;
    }
    if (this.strike > 0) {
      this.strike -= 1;
      if (this.strike === 0) {
        this.paw = STRIKE_ACTIVE;
        // Low and in front: a jump clears it, standing next to it does not.
        const x = this.dir < 0 ? this.x - STRIKE_REACH : this.x + this.w - 8;
        this.hitbox = { x, y: this.y + this.h - STRIKE_H, w: STRIKE_REACH + 8, h: STRIKE_H };
      }
      return null;
    }
    if (this.pawRest > 0) this.pawRest -= 1;

    // It always turns to the player, so a charge or a swing reads first.
    const gap = playerX - (this.x + this.w / 2);
    if (gap !== 0) this.dir = gap < 0 ? -1 : 1;

    // Up close the boards stay still: it walks in and swipes instead. The
    // slam timer keeps its countdown, so backing off brings the floor back.
    if (Math.abs(gap) <= MELEE_RANGE) {
      this.slam = 0;
      this.mode = 'stalk';
      this.timer = STALK_TICKS;
      if (this.pawRest === 0) {
        this.strike = STRIKE_WINDUP;
        return null;
      }
      // While it catches its breath it closes in, so its fur still bites.
      if (Math.abs(gap) > 16) this.x += this.dir * FLOOR_SPEED;
      this.stayOnFloor(level);
      return null;
    }

    // Far enough again: the floor moves come back.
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

    const hunt = Math.abs(gap) > HOLD_DISTANCE;
    if (this.mode === 'stalk') {
      if (hunt) this.x += this.dir * (this.enraged ? FLOOR_SPEED_ENRAGED : FLOOR_SPEED);
      this.timer -= 1;
      if (this.timer <= 0) {
        this.mode = 'charge';
        this.timer = CHARGE_TICKS;
      }
    } else {
      if (hunt) this.x += this.dir * CHARGE_SPEED;
      this.timer -= 1;
      if (this.timer <= 0) {
        this.mode = 'stalk';
        this.timer = STALK_TICKS;
      }
    }

    this.stayOnFloor(level);
    return null;
  }

  /** The boards stop it at either wall, and it turns back into the room. */
  stayOnFloor(level) {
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
  }

  hit(dmg = 1) {
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 10;
    return this.hp === 0;
  }
}
