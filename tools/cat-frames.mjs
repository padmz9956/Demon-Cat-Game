// Frame table for the baked cat sheet. Index order matches CAT_FRAMES in
// src/sprites.js, and each entry is the player state drawPlayer needs to draw
// that cell.
export const CELL_W = 46;
export const CELL_H = 37;
export const COLS = 8;
export const SUPERSAMPLE = 3;
export const ANCHOR_X = 20;
export const ANCHOR_Y = 33;

// The cat's outline colour, #4a2211; the reduce step snaps thin features to it.
export const INK = [0x4a, 0x22, 0x11];

// Supersampled cells are reduced to one pixel by majority colour, forcing ink
// wherever the block is mostly outline (keeps the chunky cartoon border).
export const REDUCE = { inkFraction: 0.26, dominance: 0.6, alphaCut: 128 };

const still = { grounded: true, vx: 0, anim: 0 };
const run = (anim) => ({ grounded: true, vx: 2.75, anim });

export const CAT_FRAME_SPECS = [
  { name: 'idle0', power: 'claw', player: { ...still, anim: 0 } },
  { name: 'idle1', power: 'claw', player: { ...still, anim: 29 } },
  { name: 'run0', power: 'claw', player: run(0) },
  { name: 'run1', power: 'claw', player: run(1) },
  { name: 'run2', power: 'claw', player: run(2) },
  { name: 'run3', power: 'claw', player: run(3) },
  { name: 'jump', power: 'claw', player: { grounded: false, vx: 0, anim: 1 } },
  { name: 'fall', power: 'claw', player: { grounded: false, vx: 0, anim: 3 } },
  { name: 'claw', power: 'claw', player: { attackFlash: 8 } },
  { name: 'yarn', power: 'yarn', player: { attackFlash: 6 } },
  { name: 'static', power: 'static', player: { attackFlash: 6 } },
  { name: 'bubble', power: 'bubble', player: { attackFlash: 7 } },
  { name: 'beam', power: 'beam', player: { attackFlash: 8 } },
  { name: 'hairball', power: 'hairball', player: { attackFlash: 6 } },
  { name: 'hurt', power: 'claw', player: { hurtTimer: 18, invuln: 99 } },
];
