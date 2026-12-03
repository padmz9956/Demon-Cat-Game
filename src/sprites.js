// Baked pixel-art sprite sheet for Mittens (generated from the drawing in
// render.js by tools/bake-cat-sheet.mjs). Frames are laid out in a grid;
// anchorX/anchorY mark where the cat's feet centre sits inside a cell.
const COLS = 8;

export const CAT_SHEET = {
  img: null,
  ready: false,
  cellW: 46,
  cellH: 37,
  cols: COLS,
  anchorX: 20,
  anchorY: 33,
};

// Bump the ?v= whenever the sheet is rebaked so players never blit a stale image
// against the current frame grid.
export function loadCatSheet(src = 'assets/cat-sheet.png?v=3') {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    CAT_SHEET.img = img;
    CAT_SHEET.ready = true;
  };
  img.src = src;
}

// Frame indices, row-major in the sheet.
export const CAT_FRAMES = {
  idle0: 0,
  idle1: 1,
  run0: 2,
  run1: 3,
  run2: 4,
  run3: 5,
  jump: 6,
  fall: 7,
  claw: 8,
  yarn: 9,
  static: 10,
  bubble: 11,
  beam: 12,
  hairball: 13,
  hurt: 14,
};

export function catFrameRect(index) {
  const i = Math.max(0, Math.min(CAT_FRAMES.hurt, index | 0));
  return {
    sx: (i % CAT_SHEET.cols) * CAT_SHEET.cellW,
    sy: Math.floor(i / CAT_SHEET.cols) * CAT_SHEET.cellH,
  };
}

/** Which baked frame to show for the current player state. */
export function catFrameFor(game, p) {
  if (p.hurtTimer > 0) return CAT_FRAMES.hurt;
  if (p.attackFlash > 0) {
    const f = CAT_FRAMES[game.power];
    if (f !== undefined) return f;
  }
  if (!p.grounded) return p.vy < 0 ? CAT_FRAMES.jump : CAT_FRAMES.fall;
  if (Math.abs(p.vx) > 0.35) {
    const step = Math.floor(p.anim * 0.7) % 4;
    return CAT_FRAMES.run0 + step;
  }
  return Math.floor(game.time / 34) % 2 === 0 ? CAT_FRAMES.idle0 : CAT_FRAMES.idle1;
}
