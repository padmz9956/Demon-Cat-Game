#!/usr/bin/env node
// Bakes assets/cat-sheet.png from the procedural cat in src/render.js.
//
// Each frame is drawn at 3x on a scratch canvas (the same drawPlayer the game
// uses), reduced back to one pixel per block by majority colour, and laid out in
// the grid src/sprites.js expects. Run `node tools/bake-cat-sheet.mjs` after
// changing drawPlayer or the frame table; pass a path to write somewhere else.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import {
  CAT_FRAME_SPECS,
  CELL_W,
  CELL_H,
  COLS,
  SUPERSAMPLE,
  ANCHOR_X,
  ANCHOR_Y,
  INK,
  REDUCE,
} from './cat-frames.mjs';

const require = createRequire(import.meta.url);
const { createCanvas } = require('@napi-rs/canvas');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'assets/cat-sheet.png');

const ROWS = Math.ceil(CAT_FRAME_SPECS.length / COLS);

/**
 * drawPlayer is internal to render.js, so import a temporary copy of the module
 * that exports it: the bake then drives exactly the drawing code the game runs.
 */
async function loadDrawPlayer() {
  const source = readFileSync(path.join(ROOT, 'src/render.js'), 'utf8');
  const patched = source.replace('function drawPlayer(', 'export function drawPlayer(');
  if (patched === source) throw new Error('drawPlayer not found in src/render.js');
  const tmp = path.join(ROOT, 'src', `.bake-render-${process.pid}.mjs`);
  writeFileSync(tmp, patched);
  try {
    const mod = await import(`${pathToFileURL(tmp).href}?bake=${process.pid}`);
    return mod.drawPlayer;
  } finally {
    rmSync(tmp, { force: true });
  }
}

const drawPlayer = await loadDrawPlayer();

function isInk(r, g, b) {
  return Math.abs(r - INK[0]) < 8 && Math.abs(g - INK[1]) < 8 && Math.abs(b - INK[2]) < 8;
}

/** Draw one frame at SUPERSAMPLE scale and reduce it to a CELL_W x CELL_H pixel block. */
function bakeCell(spec) {
  const canvas = createCanvas(CELL_W * SUPERSAMPLE, CELL_H * SUPERSAMPLE);
  const ctx = canvas.getContext('2d');
  ctx.scale(SUPERSAMPLE, SUPERSAMPLE);

  const player = {
    x: ANCHOR_X - 5.5, // feet centre lands on (ANCHOR_X, ANCHOR_Y)
    y: ANCHOR_Y - 16,
    w: 11,
    h: 16,
    facing: 1,
    grounded: true,
    vx: 0,
    anim: 0,
    squash: 0,
    invuln: 0,
    hurtTimer: 0,
    attackFlash: 0,
    ...spec.player,
  };
  drawPlayer(ctx, player, { power: spec.power || 'claw', time: spec.time || 0, noFlourish: true });

  const src = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const out = ctx.createImageData(CELL_W, CELL_H);
  let opaque = 0;

  for (let y = 0; y < CELL_H; y++) {
    for (let x = 0; x < CELL_W; x++) {
      const counts = new Map();
      let covered = 0;
      let ink = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const px = ((y * SUPERSAMPLE + sy) * (CELL_W * SUPERSAMPLE) + (x * SUPERSAMPLE + sx)) * 4;
          if (src[px + 3] <= REDUCE.alphaCut) continue;
          covered += 1;
          const key = (src[px] << 16) | (src[px + 1] << 8) | src[px + 2];
          counts.set(key, (counts.get(key) || 0) + 1);
          if (isInk(src[px], src[px + 1], src[px + 2])) ink += 1;
        }
      }

      const o = (y * CELL_W + x) * 4;
      if (!covered) continue;

      let topKey = 0;
      let topCount = 0;
      for (const [key, count] of counts) {
        if (count > topCount) {
          topCount = count;
          topKey = key;
        }
      }

      let r = (topKey >> 16) & 255;
      let g = (topKey >> 8) & 255;
      let b = topKey & 255;
      if (ink / covered >= REDUCE.inkFraction && topCount / covered < REDUCE.dominance) {
        [r, g, b] = INK;
      }

      out.data[o] = r;
      out.data[o + 1] = g;
      out.data[o + 2] = b;
      out.data[o + 3] = 255;
      opaque += 1;
    }
  }

  const cellCanvas = createCanvas(CELL_W, CELL_H);
  cellCanvas.getContext('2d').putImageData(out, 0, 0);
  return { canvas: cellCanvas, opaque };
}

const sheet = createCanvas(CELL_W * COLS, CELL_H * ROWS);
const ctx = sheet.getContext('2d');

CAT_FRAME_SPECS.forEach((spec, index) => {
  const { canvas, opaque } = bakeCell(spec);
  const x = (index % COLS) * CELL_W;
  const y = Math.floor(index / COLS) * CELL_H;
  ctx.drawImage(canvas, x, y);
  console.log(
    `${String(index).padStart(2)} ${spec.name.padEnd(9)} ${String(opaque).padStart(4)} px  @ ${x},${y}`,
  );
});

const png = sheet.toBuffer('image/png');
const digest = createHash('sha256').update(png).digest('hex');
let previous = null;
try {
  previous = createHash('sha256').update(readFileSync(OUT)).digest('hex');
} catch {
  previous = null;
}

writeFileSync(OUT, png);
console.log(
  `\nwrote ${path.relative(ROOT, OUT)}  ${sheet.width}x${sheet.height}  ${png.length} bytes  sha256 ${digest.slice(0, 12)}`,
);
if (previous === digest) console.log('pixels unchanged: identical to the file already on disk');
else if (previous) console.log('replaced the previous sheet');
