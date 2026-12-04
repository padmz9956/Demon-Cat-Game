import { TILE, moveX, moveY, isFloor } from './world.js';

const ACCEL = 0.55;
const AIR_ACCEL = 0.36;
const FRICTION = 0.42;
const MAX_SPEED = 2.75;
const GRAVITY = 0.46;
const MAX_FALL = 10;
const JUMP_VEL = -7.6;
const AIR_JUMP_VEL = -6.4;
// Ticks after a jump tap in which a second tap counts as the double jump (~0.4s).
const DOUBLE_JUMP_WINDOW = 24;
const COYOTE = 7;
const BUFFER = 8;
// Ticks the hurt frame holds after a hit (~0.23s at 60fps).
const HURT_TICKS = 14;

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 11;
    this.h = 16;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.coyote = 0;
    this.buffer = 0;
    this.airJumps = 1;
    this.jumpWindow = 0;
    this.jumpCut = false;
    this.anim = 0;
    this.squash = 0;
    this.justLanded = false;
    this.justJumped = false;
    this.invuln = 0;
    this.hurtTimer = 0;
    this.prevInvuln = 0;
    this.attackCooldown = 0;
    this.attackFlash = 0;
    this.lastSafe = { x, y };
    this.safeTimer = 0;
  }

  update(inp, level) {
    this.justJumped = false;
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);

    if (dir !== 0) {
      this.vx += dir * (this.grounded ? ACCEL : AIR_ACCEL);
      this.facing = dir;
      if (Math.abs(this.vx) > MAX_SPEED) this.vx = Math.sign(this.vx) * MAX_SPEED;
    } else if (this.grounded) {
      if (Math.abs(this.vx) <= FRICTION) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * FRICTION;
    } else {
      this.vx *= 0.995;
    }

    this.coyote = this.grounded ? COYOTE : Math.max(0, this.coyote - 1);
    this.buffer = inp.jumpPressed ? BUFFER : Math.max(0, this.buffer - 1);
    this.jumpWindow = Math.max(0, this.jumpWindow - 1);

    if (this.buffer > 0 && this.coyote > 0) {
      this.vy = JUMP_VEL;
      this.grounded = false;
      this.coyote = 0;
      this.buffer = 0;
      this.squash = 1;
      this.airJumps = 1;
      this.jumpWindow = DOUBLE_JUMP_WINDOW;
      this.jumpCut = true;
      this.justJumped = true;
    } else if (inp.jumpPressed && this.jumpWindow > 0 && this.airJumps > 0) {
      // A second tap right after the jump: one extra hop in mid-air.
      this.vy = AIR_JUMP_VEL;
      this.grounded = false;
      this.buffer = 0;
      this.squash = 1;
      this.airJumps = 0;
      this.jumpWindow = DOUBLE_JUMP_WINDOW;
      this.jumpCut = false;
      this.justJumped = true;
    }

    if (!inp.jump && this.jumpCut && this.vy < -2.2) this.vy = -2.2;

    this.vy = Math.min(this.vy + GRAVITY, MAX_FALL);

    const wasGrounded = this.grounded;
    moveX(level, this, this.vx);
    this.grounded = false;
    moveY(level, this, this.vy);
    // Standing still sinks a fraction of a pixel per tick before moveY snaps back,
    // so `grounded` used to flicker and report a landing every other tick. Probe
    // the floor just under the feet to keep it steady.
    if (!this.grounded && this.vy >= 0) {
      const row = Math.floor((this.y + this.h + 1) / TILE);
      const c0 = Math.floor((this.x + 1) / TILE);
      const c1 = Math.floor((this.x + this.w - 2) / TILE);
      for (let c = c0; c <= c1; c++) {
        if (isFloor(level, c, row)) {
          this.y = row * TILE - this.h;
          this.vy = 0;
          this.grounded = true;
          break;
        }
      }
    }

    this.justLanded = this.grounded && !wasGrounded;
    if (this.grounded) {
      this.airJumps = 1;
      this.jumpWindow = 0;
      this.jumpCut = false;
    }
    if (this.grounded) this.anim += Math.abs(this.vx) * 0.17 + 0.02;
    else this.anim += 0.05;

    if (this.squash > 0) this.squash = Math.max(0, this.squash - 0.12);
    if (this.invuln > 0) this.invuln--;
    if (this.hurtTimer > 0) this.hurtTimer--;
    // A fresh invulnerability window means Mittens just got hit: play the hurt frame.
    if (this.invuln > this.prevInvuln) this.hurtTimer = HURT_TICKS;
    this.prevInvuln = this.invuln;
    if (this.attackFlash > 0) this.attackFlash--;
  }
}
