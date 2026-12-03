import { moveX, moveY } from './world.js';

const ACCEL = 0.55;
const AIR_ACCEL = 0.36;
const FRICTION = 0.42;
const MAX_SPEED = 2.75;
const GRAVITY = 0.46;
const MAX_FALL = 10;
const JUMP_VEL = -7.6;
const COYOTE = 7;
const BUFFER = 8;
// Ticks the knockback pose holds after a hit (~0.3s: long enough to read, short
// enough that it never fights the player's control).
export const HURT_TICKS = 18;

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
    this.anim = 0;
    this.squash = 0;
    this.justLanded = false;
    this.invuln = 0;
    this.hurtTimer = 0;
    this.prevInvuln = 0;
    this.attackCooldown = 0;
    this.attackFlash = 0;
    this.lastSafe = { x, y };
    this.safeTimer = 0;
  }

  update(inp, level) {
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

    if (this.buffer > 0 && this.coyote > 0) {
      this.vy = JUMP_VEL;
      this.grounded = false;
      this.coyote = 0;
      this.buffer = 0;
      this.squash = 1;
    }

    if (!inp.jump && this.vy < -2.2) this.vy = -2.2;

    this.vy = Math.min(this.vy + GRAVITY, MAX_FALL);

    const wasGrounded = this.grounded;
    moveX(level, this, this.vx);
    this.grounded = false;
    moveY(level, this, this.vy);

    this.justLanded = this.grounded && !wasGrounded;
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
