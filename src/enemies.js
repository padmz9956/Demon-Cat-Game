import { TILE, moveX, moveY, isFloor } from './world.js';

export class Enemy {
  constructor(data) {
    this.type = data.type;
    this.x = data.x;
    this.y = data.y;
    this.startX = data.x;
    this.startY = data.y;
    this.seed = Math.random() * 6.28;
    this.t = this.seed;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.dead = false;
    this.flash = 0;
    this.range = (data.range || 3) * TILE;

    if (this.type === 'guard') {
      this.w = 15;
      this.h = 14;
      this.speed = 0.42;
      this.hp = 2;
    } else if (this.type === 'flyer') {
      this.w = 13;
      this.h = 12;
      this.speed = 0.4;
      this.hp = 1;
    } else {
      this.w = 12;
      this.h = 11;
      this.speed = 0.5;
      this.hp = 1;
    }

    this.vx = this.dir * this.speed;
    this.vy = 0;
    this.grounded = false;
    this.hitWall = 0;
  }

  update(level) {
    this.t += 1;
    if (this.flash > 0) this.flash--;

    if (this.type === 'flyer') {
      this.x = this.startX + Math.sin(this.t * 0.018) * this.range;
      this.y = this.startY + Math.sin(this.t * 0.055) * 7;
      return;
    }

    this.vy = Math.min(this.vy + 0.42, 8);
    moveX(level, this, this.dir * this.speed);
    if (this.hitWall) this.dir *= -1;

    this.grounded = false;
    moveY(level, this, this.vy);

    if (this.grounded) {
      const aheadX = this.dir > 0 ? this.x + this.w + 2 : this.x - 2;
      const col = Math.floor(aheadX / TILE);
      const row = Math.floor((this.y + this.h + 2) / TILE);
      if (!isFloor(level, col, row)) this.dir *= -1;
    }

    if (this.y > level.height * TILE + 60) this.dead = true;
    this.vx = this.dir * this.speed;
  }

  hit(dmg = 1) {
    this.hp -= dmg;
    this.flash = 10;
    if (this.hp <= 0) this.dead = true;
    return this.dead;
  }
}
