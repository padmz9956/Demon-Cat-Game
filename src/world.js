export const TILE = 16;
export const VIEW_W = 320;
export const VIEW_H = 224;

const BLOCKS = '#B';
const PLATFORM = '=';

export function charAt(level, col, row) {
  if (row < 0 || row >= level.height) return ' ';
  if (col < 0 || col >= level.width) return ' ';
  return level.tiles[row][col];
}

export function isBlock(level, col, row) {
  if (row < 0 || row >= level.height) return false;
  if (col < 0 || col >= level.width) return true;
  return BLOCKS.includes(level.tiles[row][col]);
}

export function isPlank(level, col, row) {
  return charAt(level, col, row) === PLATFORM;
}

/** Ground the player can stand on: solid blocks or one-way planks. */
export function isFloor(level, col, row) {
  return isBlock(level, col, row) || isPlank(level, col, row);
}

export function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function moveX(level, e, dx) {
  e.x += dx;
  e.hitWall = 0;
  if (dx === 0) return;

  const top = Math.floor((e.y + 1) / TILE);
  const bottom = Math.floor((e.y + e.h - 1) / TILE);

  if (dx > 0) {
    const col = Math.floor((e.x + e.w - 1) / TILE);
    for (let r = top; r <= bottom; r++) {
      if (isBlock(level, col, r)) {
        e.x = col * TILE - e.w;
        e.vx = 0;
        e.hitWall = 1;
        return;
      }
    }
  } else {
    const col = Math.floor(e.x / TILE);
    for (let r = top; r <= bottom; r++) {
      if (isBlock(level, col, r)) {
        e.x = (col + 1) * TILE;
        e.vx = 0;
        e.hitWall = -1;
        return;
      }
    }
  }
}

export function moveY(level, e, dy) {
  const prevBottom = e.y + e.h;
  e.y += dy;
  e.grounded = false;
  e.ceiling = false;
  if (dy === 0) return;

  const left = Math.floor((e.x + 1) / TILE);
  const right = Math.floor((e.x + e.w - 2) / TILE);

  if (dy > 0) {
    const row = Math.floor((e.y + e.h - 1) / TILE);
    for (let c = left; c <= right; c++) {
      if (isBlock(level, c, row)) {
        e.y = row * TILE - e.h;
        e.vy = 0;
        e.grounded = true;
        return;
      }
    }
    for (let c = left; c <= right; c++) {
      if (isPlank(level, c, row) && prevBottom <= row * TILE + 4) {
        e.y = row * TILE - e.h;
        e.vy = 0;
        e.grounded = true;
        return;
      }
    }
  } else {
    const row = Math.floor(e.y / TILE);
    for (let c = left; c <= right; c++) {
      if (isBlock(level, c, row)) {
        e.y = (row + 1) * TILE;
        e.vy = 0;
        e.ceiling = true;
        return;
      }
    }
  }
}
