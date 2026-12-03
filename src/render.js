import { TILE, VIEW_W, VIEW_H, charAt, isBlock, isPlank } from './world.js';
import { POWERS } from './powers.js';
import { CAT_SHEET, catFrameFor, catFrameRect, loadCatSheet } from './sprites.js';

// Start loading the baked sprite sheet; until it lands drawPlayer falls back to
// the procedural cat below, so the game never shows a missing cat.
loadCatSheet();

const CAT = {
  ink: '#4a2211',
  fur: '#f2892f',
  furLight: '#ffb35e',
  furDark: '#bd5417',
  furShade: '#8f3a0e',
  cream: '#ffe6ba',
  creamLight: '#fff7e2',
  creamShade: '#e0b981',
  freckle: '#c68a54',
  pink: '#f0a0ac',
  white: '#fffdf5',
  iris: '#4ccb5f',
  irisLight: '#9df0a6',
  irisRim: '#1d6d31',
  pupil: '#241a1e',
  nose: '#f47f95',
  fang: '#fffdf0',
};

const MOUSE = {
  ink: '#3b3352',
  fur: '#fdfbff',
  shade: '#d9d4ea',
  pink: '#ffb3c6',
  gold: '#ffd166',
  goldDark: '#c99433',
  robe: '#e7dcff',
  eye: '#54406b',
};

function ellipse(ctx, x, y, rx, ry, fill, stroke, lw = 1.6) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function poly(ctx, pts, fill, stroke, lw = 1.6) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

/* ------------------------------------------------------------------ */
/* Scene                                                              */
/* ------------------------------------------------------------------ */

export function drawWorld(ctx, game) {
  const level = game.level;
  if (!level) return;

  ctx.save();
  if (game.shake > 0) {
    const s = game.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }

  drawBackground(ctx, level, game.camX, game.time);

  const camX = Math.round(game.camX);
  ctx.save();
  ctx.translate(-camX, 0);

  drawTiles(ctx, level, camX, game.time);
  drawGoal(ctx, level, game.time);
  drawPickups(ctx, game);
  for (const e of game.enemies) if (!e.dead) drawMouse(ctx, e, game.time);
  drawProjectiles(ctx, game);
  if (game.player) drawPlayer(ctx, game.player, game);
  drawParticles(ctx, game);

  ctx.restore();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Backgrounds                                                        */
/* ------------------------------------------------------------------ */

function drawBackground(ctx, level, camX, time) {
  const pal = level.palette;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, pal.wall1);
  grad.addColorStop(1, pal.wall2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  if (level.room === 'kitchen') kitchenBackground(ctx, pal, camX, time);
  else if (level.room === 'living') livingBackground(ctx, pal, camX, time);
  else if (level.room === 'bath') bathBackground(ctx, pal, camX, time);
  else atticBackground(ctx, pal, camX, time);
  ctx.restore();

  // Floor shadow under the play area
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, VIEW_H - 46, VIEW_W, 46);
}

function kitchenBackground(ctx, pal, camX, time) {
  const ox = -((camX * 0.32) % 36);
  ctx.strokeStyle = pal.pattern;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  for (let x = ox; x < VIEW_W + 36; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW_H - 46);
    ctx.stroke();
  }
  for (let y = 14; y < VIEW_H - 46; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Window
  const wx = 34 - ((camX * 0.5) % 900);
  for (const base of [wx, wx + 470, wx + 940]) {
    ctx.fillStyle = '#2a1c3d';
    ctx.fillRect(base - 4, 26, 74, 62);
    const sky = ctx.createLinearGradient(0, 30, 0, 84);
    sky.addColorStop(0, '#8ddcff');
    sky.addColorStop(1, '#c9f2ff');
    ctx.fillStyle = sky;
    ctx.fillRect(base, 30, 66, 54);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const drift = (time * 0.14) % 90;
    ctx.fillRect(base + 8 + drift * 0.4, 44, 20, 5);
    ctx.fillRect(base + 16 + drift * 0.4, 49, 12, 4);
    ctx.fillRect(base + 34, 62, 16, 4);
    ctx.fillStyle = pal.wall1;
    ctx.fillRect(base + 31, 30, 4, 54);
    ctx.fillRect(base, 54, 66, 4);
    // curtains
    ctx.fillStyle = pal.blockBody2;
    ctx.beginPath();
    ctx.moveTo(base - 10, 24);
    ctx.quadraticCurveTo(base - 1, 56, base - 8, 92);
    ctx.lineTo(base - 18, 92);
    ctx.lineTo(base - 18, 24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(base + 76, 24);
    ctx.quadraticCurveTo(base + 67, 56, base + 74, 92);
    ctx.lineTo(base + 84, 92);
    ctx.lineTo(base + 84, 24);
    ctx.closePath();
    ctx.fill();
  }

  // Hanging pots
  const px = -((camX * 0.6) % 420);
  ctx.globalAlpha = 0.55;
  for (const base of [px, px + 420]) {
    ctx.strokeStyle = pal.silhouette;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(base + 120, 0);
    ctx.lineTo(base + 120, 26);
    ctx.stroke();
    ctx.fillStyle = pal.silhouette;
    ctx.beginPath();
    ctx.ellipse(base + 120, 38, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(base + 120, 22, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Wainscot
  ctx.fillStyle = pal.pattern;
  ctx.fillRect(0, VIEW_H - 52, VIEW_W, 6);
}

function livingBackground(ctx, pal, camX, time) {
  const ox = -((camX * 0.3) % 28);
  ctx.fillStyle = pal.pattern;
  for (let x = ox - 28; x < VIEW_W + 28; x += 28) {
    for (let y = 8; y < VIEW_H - 40; y += 28) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.globalAlpha = 0.35;
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;

  // Framed pictures
  const px = -((camX * 0.55) % 560);
  for (const base of [px, px + 560]) {
    ctx.fillStyle = '#241533';
    ctx.fillRect(base + 60, 30, 44, 52);
    ctx.fillStyle = pal.accent;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(base + 64, 34, 36, 44);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#241533';
    ctx.fillRect(base + 150, 22, 34, 42);
    ctx.fillStyle = '#ffd166';
    ctx.globalAlpha = 0.4;
    ctx.fillRect(base + 153, 25, 28, 36);
    ctx.globalAlpha = 1;

    // Floor lamp glow
    const glow = ctx.createRadialGradient(base + 250, 70, 2, base + 250, 70, 70);
    glow.addColorStop(0, 'rgba(255,210,130,0.35)');
    glow.addColorStop(1, 'rgba(255,210,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(base + 170, 0, 160, 160);
    ctx.fillStyle = '#241533';
    ctx.fillRect(base + 248, 60, 4, 70);
    poly(ctx, [[base + 232, 62], [base + 268, 62], [base + 258, 40], [base + 242, 40]], '#241533');
    ctx.fillStyle = '#ffe6a8';
    ctx.fillRect(base + 240, 58, 20, 5);
  }

  ctx.fillStyle = pal.pattern;
  ctx.fillRect(0, VIEW_H - 54, VIEW_W, 5);
}

function bathBackground(ctx, pal, camX, time) {
  const ox = -((camX * 0.28) % 24);
  ctx.strokeStyle = pal.pattern;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1;
  for (let x = ox; x < VIEW_W + 24; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW_H - 44);
    ctx.stroke();
  }
  for (let y = 6; y < VIEW_H - 44; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Mirror
  const mx = 40 - ((camX * 0.5) % 520);
  for (const base of [mx, mx + 520]) {
    ctx.fillStyle = '#153340';
    ctx.beginPath();
    ctx.roundRect(base - 3, 22, 60, 70, 26);
    ctx.fill();
    const sky = ctx.createLinearGradient(0, 26, 0, 88);
    sky.addColorStop(0, '#d6fbff');
    sky.addColorStop(1, '#8fd4e8');
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.roundRect(base, 25, 54, 64, 24);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.moveTo(base + 12, 28);
    ctx.lineTo(base + 26, 28);
    ctx.lineTo(base + 8, 84);
    ctx.lineTo(base, 84);
    ctx.closePath();
    ctx.fill();
  }

  // Floating bubbles
  ctx.strokeStyle = 'rgba(220,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const bx = ((i * 97 + 40 - camX * 0.45) % (VIEW_W + 60)) - 30;
    const by = 40 + ((i * 53 + time * 0.35) % 110);
    ctx.beginPath();
    ctx.arc(bx, by, 3 + (i % 4), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shower curtain
  const sx = -((camX * 0.62) % 700) + 250;
  for (const base of [sx, sx + 700]) {
    ctx.fillStyle = pal.pattern;
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = i % 2 === 0 ? 0.5 : 0.25;
      ctx.fillRect(base + i * 12, 0, 8, 96);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1b3b4a';
    ctx.fillRect(base, 94, 74, 5);
  }
}

function atticBackground(ctx, pal, camX, time) {
  // Roof slope
  ctx.fillStyle = pal.pattern;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, 74);
  ctx.lineTo(VIEW_W, 40);
  ctx.lineTo(VIEW_W, 84);
  ctx.lineTo(0, 118);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Rafters
  const ox = -((camX * 0.4) % 80);
  ctx.strokeStyle = pal.silhouette;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 7;
  for (let x = ox - 40; x < VIEW_W + 80; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x + 26, VIEW_H - 40);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Round window with moon
  const wx = 60 - ((camX * 0.52) % 620);
  for (const base of [wx, wx + 620]) {
    ctx.fillStyle = '#120c1e';
    ctx.beginPath();
    ctx.arc(base, 62, 30, 0, Math.PI * 2);
    ctx.fill();
    const sky = ctx.createLinearGradient(0, 34, 0, 90);
    sky.addColorStop(0, '#2b2350');
    sky.addColorStop(1, '#5a4a8a');
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.arc(base, 62, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdf3c8';
    ctx.beginPath();
    ctx.arc(base + 8, 54, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdf3c8';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.7;
      ctx.fillRect(base + Math.cos(a) * 18, 62 + Math.sin(a) * 18, 2, 2);
    }
    ctx.fillStyle = '#120c1e';
    ctx.fillRect(base - 2, 36, 4, 52);
    ctx.fillRect(base - 26, 60, 52, 4);
  }

  // Hanging bulb
  const bx = 200 - ((camX * 0.62) % 520);
  for (const base of [bx, bx + 520]) {
    ctx.strokeStyle = '#0b0714';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(base, 0);
    ctx.lineTo(base, 44);
    ctx.stroke();
    const glow = ctx.createRadialGradient(base, 54, 2, base, 54, 46);
    glow.addColorStop(0, 'rgba(255,220,140,0.45)');
    glow.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(base - 46, 8, 92, 92);
    ctx.fillStyle = '#ffe6a8';
    ctx.beginPath();
    ctx.ellipse(base, 52, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cobwebs
  ctx.strokeStyle = 'rgba(220,210,255,0.28)';
  ctx.lineWidth = 1;
  for (const corner of [[0, 108], [VIEW_W, 108]]) {
    const dir = corner[0] === 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(corner[0], corner[1]);
    ctx.lineTo(corner[0] + 34 * dir, corner[1] - 34);
    ctx.moveTo(corner[0], corner[1]);
    ctx.lineTo(corner[0] + 40 * dir, corner[1] - 4);
    ctx.moveTo(corner[0], corner[1]);
    ctx.lineTo(corner[0] + 18 * dir, corner[1] - 20);
    ctx.stroke();
  }
}

/* ------------------------------------------------------------------ */
/* Tiles                                                              */
/* ------------------------------------------------------------------ */

function drawTiles(ctx, level, camX, time) {
  const pal = level.palette;
  const c0 = Math.max(0, Math.floor(camX / TILE) - 1);
  const c1 = Math.min(level.width - 1, Math.ceil((camX + VIEW_W) / TILE) + 1);

  for (let r = 0; r < level.height; r++) {
    for (let c = c0; c <= c1; c++) {
      const ch = charAt(level, c, r);
      const x = c * TILE;
      const y = r * TILE;
      if (ch === '#') drawBlock(ctx, level, pal, c, r, x, y);
      else if (ch === '=') drawPlank(ctx, level, pal, c, r, x, y);
      else if (ch === '^') drawFlame(ctx, pal, x, y, time + c * 3);
      else if (ch === '~') drawWater(ctx, level, pal, x, y, time, c, r);
    }
  }
}

function drawBlock(ctx, level, pal, c, r, x, y) {
  const alt = (c + r) % 2 === 0;
  ctx.fillStyle = alt ? pal.blockBody : pal.blockBody2;
  ctx.fillRect(x, y, TILE, TILE);

  if (!isBlock(level, c, r - 1)) {
    ctx.fillStyle = pal.blockTop;
    ctx.fillRect(x, y, TILE, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y, TILE, 1);
  } else {
    ctx.fillStyle = pal.blockLine;
    ctx.fillRect(x, y, TILE, 1);
  }

  if (!isBlock(level, c - 1, r)) {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y + 3, 1, TILE - 3);
  }
  if (!isBlock(level, c + 1, r)) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(x + TILE - 1, y + 3, 1, TILE - 3);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(x, y + TILE - 1, TILE, 1);
  ctx.fillRect(x + TILE - 1, y, 1, TILE);
}

function drawPlank(ctx, level, pal, c, r, x, y) {
  ctx.fillStyle = pal.plankDark;
  ctx.fillRect(x, y + 7, TILE, 4);
  ctx.fillStyle = pal.plank;
  ctx.fillRect(x, y + 3, TILE, 5);
  ctx.fillStyle = pal.plankTop;
  ctx.fillRect(x, y + 1, TILE, 3);

  if (!isPlank(level, c - 1, r)) {
    ctx.fillStyle = pal.plankTop;
    ctx.fillRect(x, y + 1, 2, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, y + 9, 2, 2);
  }
  if (!isPlank(level, c + 1, r)) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x + TILE - 2, y + 3, 2, 8);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(x, y + 6, TILE, 1);
}

function drawFlame(ctx, pal, x, y, t) {
  const flicker = Math.sin(t * 0.22) * 2;
  const glow = ctx.createRadialGradient(x + 8, y + 10, 1, x + 8, y + 10, 14);
  glow.addColorStop(0, 'rgba(255,170,80,0.4)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 8, y - 6, 32, 32);

  for (let i = 0; i < 3; i++) {
    const bx = x + 3 + i * 5;
    const h = 9 + Math.sin(t * 0.3 + i * 1.7) * 3 + flicker * 0.4;
    ctx.fillStyle = i % 2 ? pal.hazard1 : pal.hazard2;
    ctx.beginPath();
    ctx.moveTo(bx - 2.5, y + 14);
    ctx.quadraticCurveTo(bx - 3, y + 14 - h * 0.6, bx, y + 15 - h);
    ctx.quadraticCurveTo(bx + 3, y + 14 - h * 0.6, bx + 2.5, y + 14);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, level, pal, x, y, time, c, r) {
  ctx.fillStyle = pal.water2;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = pal.water1;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(x, y + 3, TILE, TILE - 3);
  ctx.globalAlpha = 1;
  const above = charAt(level, c, r - 1) !== '~';
  if (above) {
    ctx.fillStyle = pal.water1;
    const wob = Math.sin(time * 0.12 + c * 0.8) * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + 2 + wob);
    ctx.quadraticCurveTo(x + 8, y - 1 + wob, x + TILE, y + 2 + wob);
    ctx.lineTo(x + TILE, y + 6);
    ctx.lineTo(x, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x + 2, y + 2 + wob, TILE - 4, 1);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  const bob = Math.sin(time * 0.08 + c) * 2;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 10 + bob);
  ctx.lineTo(x + 12, y + 10 + bob);
  ctx.stroke();
}

/* ------------------------------------------------------------------ */
/* Goal door                                                          */
/* ------------------------------------------------------------------ */

function drawGoal(ctx, level, time) {
  const g = level.goal;
  const cx = g.x + g.w / 2;

  const glow = ctx.createRadialGradient(cx, g.y + g.h / 2, 2, cx, g.y + g.h / 2, 46);
  glow.addColorStop(0, 'rgba(255,226,150,0.42)');
  glow.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 46, g.y - 26, 92, g.h + 52);

  // frame
  ctx.fillStyle = '#412a55';
  ctx.beginPath();
  ctx.moveTo(g.x - 5, g.y + g.h);
  ctx.lineTo(g.x - 5, g.y + 14);
  ctx.quadraticCurveTo(cx, g.y - 16, g.x + g.w + 5, g.y + 14);
  ctx.lineTo(g.x + g.w + 5, g.y + g.h);
  ctx.closePath();
  ctx.fill();

  // door
  ctx.fillStyle = '#f6c463';
  ctx.beginPath();
  ctx.moveTo(g.x + 1, g.y + g.h);
  ctx.lineTo(g.x + 1, g.y + 15);
  ctx.quadraticCurveTo(cx, g.y - 10, g.x + g.w - 1, g.y + 15);
  ctx.lineTo(g.x + g.w - 1, g.y + g.h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(g.x + 4, g.y + 16, 3, g.h - 18);

  // round window
  ctx.fillStyle = '#3b2a4f';
  ctx.beginPath();
  ctx.arc(cx, g.y + 16, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c2';
  ctx.beginPath();
  ctx.arc(cx, g.y + 16, 4, 0, Math.PI * 2);
  ctx.fill();

  // knob
  ctx.fillStyle = '#8f5d2b';
  ctx.beginPath();
  ctx.arc(g.x + g.w - 6, g.y + g.h - 12, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // sparkles
  for (let i = 0; i < 3; i++) {
    const t = time * 0.04 + i * 2.1;
    const px = cx + Math.cos(t) * 18;
    const py = g.y + 8 + Math.sin(t * 1.3) * 16;
    ctx.fillStyle = 'rgba(255,240,180,0.9)';
    ctx.fillRect(px, py, 2, 2);
  }
}

/* ------------------------------------------------------------------ */
/* Pickups                                                            */
/* ------------------------------------------------------------------ */

function drawPickups(ctx, game) {
  for (const pk of game.pickups) {
    if (pk.taken) continue;
    const bob = Math.sin(game.time * 0.08 + pk.x * 0.05) * 2;
    const cx = pk.x + pk.w / 2;
    const cy = pk.y + pk.h / 2 + bob;

    if (pk.type === 'fish') {
      ctx.save();
      ctx.translate(cx, cy);
      if (Math.sin(game.time * 0.1 + pk.x) > 0.65) ctx.rotate(0.2);
      poly(ctx, [[-5, 0], [-9, -4], [-9, 4]], '#4fb3c9', '#123640', 1.4);
      ellipse(ctx, 0, 0, 5.5, 3.4, '#7ef0d6', '#123640', 1.4);
      ctx.fillStyle = '#123640';
      ctx.fillRect(1.6, -1.2, 1.6, 1.6);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(-2, -2, 2, 1);
      ctx.restore();
    } else if (pk.type === 'heart') {
      ctx.save();
      ctx.translate(cx, cy);
      const pulse = 1 + Math.sin(game.time * 0.15) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ff5d7d';
      ctx.beginPath();
      ctx.moveTo(0, 5);
      ctx.bezierCurveTo(-8, -2, -4, -8, 0, -3.5);
      ctx.bezierCurveTo(4, -8, 8, -2, 0, 5);
      ctx.fill();
      ctx.strokeStyle = '#5b1024';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(-3.5, -3.5, 2, 2);
      ctx.restore();
    } else {
      const power = POWERS[pk.kind] || POWERS.claw;
      ctx.save();
      ctx.translate(cx, cy);
      const pulse = 1 + Math.sin(game.time * 0.12 + pk.x) * 0.1;
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = power.color;
      ctx.beginPath();
      ctx.arc(0, 0, 11 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = power.color;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff8e6';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fff8e6';
      poly(ctx, [[0, -4], [2.4, 0], [0, 4], [-2.4, 0]], '#fff8e6');
      for (let i = 0; i < 3; i++) {
        const a = game.time * 0.06 + i * 2.1;
        ctx.fillStyle = '#fff8e6';
        ctx.fillRect(Math.cos(a) * 10, Math.sin(a) * 10, 1.6, 1.6);
      }
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ */
/* Heavenly mice                                                      */
/* ------------------------------------------------------------------ */

function drawMouse(ctx, e, time) {
  const cx = Math.round(e.x + e.w / 2);
  const feet = Math.round(e.y + e.h);
  const t = time * 0.12 + e.seed;
  const scale = e.type === 'guard' ? 1.25 : 1;
  const flying = e.type === 'flyer';
  const walk = flying ? 0 : Math.sin(t * 1.6) * 1.6;
  const bob = flying ? Math.sin(t) * 1.5 : Math.abs(Math.sin(t * 1.6)) * 1.2;
  const wing = Math.sin(time * 0.45 + e.seed) * 0.6;

  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#000';
  if (!flying) {
    ctx.beginPath();
    ctx.ellipse(cx, feet - 1, 8 * scale, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(cx, feet - bob);
  ctx.scale(scale * (e.dir > 0 ? 1 : -1), scale);

  if (e.flash > 0) ctx.globalAlpha = 0.55;

  // halo
  const haloY = -27;
  ctx.globalAlpha *= 1;
  ctx.strokeStyle = 'rgba(255,220,130,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, haloY, 8, 2.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = MOUSE.gold;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, haloY, 8, 2.6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // wings (flyer and guard)
  if (flying) {
    ctx.save();
    ctx.translate(-3, -15);
    ctx.rotate(-0.5 + wing);
    poly(ctx, [[0, 0], [-9, -6], [-11, 2], [-4, 6]], '#ffffff', '#b9b0d6', 1.2);
    ctx.restore();
    ctx.save();
    ctx.translate(3, -15);
    ctx.rotate(0.4 - wing);
    poly(ctx, [[0, 0], [8, -7], [11, 1], [4, 6]], '#ffffff', '#b9b0d6', 1.2);
    ctx.restore();
  }

  // tail
  ctx.strokeStyle = MOUSE.shade;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5, -7);
  ctx.quadraticCurveTo(-12, -6 + Math.sin(t * 1.2) * 2, -11, -13);
  ctx.stroke();

  // robe
  poly(ctx, [[-6, -11], [6, -11], [7, -2], [-7, -2]], MOUSE.robe, MOUSE.ink, 1.4);
  ctx.fillStyle = MOUSE.gold;
  ctx.fillRect(-7, -5, 14, 2);
  ctx.fillRect(-2, -11, 4, 10);

  // feet
  if (!flying) {
    ctx.fillStyle = MOUSE.pink;
    ctx.beginPath();
    ctx.ellipse(-3 + walk, -1, 2.6, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(3 - walk, -1, 2.6, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ears
  ellipse(ctx, -5, -22, 3.6, 3.6, MOUSE.fur, MOUSE.ink, 1.2);
  ellipse(ctx, 5, -22, 3.6, 3.6, MOUSE.fur, MOUSE.ink, 1.2);
  ellipse(ctx, -5, -22, 2, 2, MOUSE.pink);
  ellipse(ctx, 5, -22, 2, 2, MOUSE.pink);

  // head
  ellipse(ctx, 1, -17, 6, 5.4, MOUSE.fur, MOUSE.ink, 1.4);
  // muzzle
  ellipse(ctx, 2.5, -14.5, 3.4, 2.4, MOUSE.shade);

  // eyes
  ctx.fillStyle = MOUSE.eye;
  ctx.fillRect(0.5, -18.5, 1.7, 2.2);
  ctx.fillRect(4.2, -18.5, 1.7, 2.2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0.9, -18.2, 0.8, 0.8);
  ctx.fillRect(4.6, -18.2, 0.8, 0.8);

  // nose + whiskers
  ctx.fillStyle = MOUSE.pink;
  ctx.fillRect(3.6, -14.4, 1.6, 1.4);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(5, -13.6);
  ctx.lineTo(9.5, -15);
  ctx.moveTo(5, -13);
  ctx.lineTo(9.5, -12.4);
  ctx.stroke();

  // guard armour
  if (e.type === 'guard') {
    ctx.fillStyle = MOUSE.goldDark;
    ctx.fillRect(-6, -12, 12, 3);
    poly(ctx, [[-6, -27], [-3, -31], [0, -27], [3, -31], [6, -27]], MOUSE.gold, MOUSE.goldDark, 1.2);
  }

  if (e.flash > 0) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, 0, -14, 9, 12, '#ffffff');
  }

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Mittens the cat                                                    */
/* ------------------------------------------------------------------ */

/** Body movement for each power's attack, k = 0..1 through the swing. */
function attackPose(power, k) {
  if (k <= 0) return { dx: 0, dy: 0, crouch: 0, lean: 0 };
  const punch = Math.sin(Math.min(1, k * 1.6) * Math.PI);
  switch (power) {
    case 'claw':
      return { dx: punch * 3.2, dy: -punch * 1.4, crouch: punch * 0.35, lean: punch * 2.2, paw: punch };
    case 'yarn':
      return { dx: punch * 0.4, dy: punch * 2.6, crouch: punch * 1.1, lean: -punch * 1.6, paw: punch * 0.4 };
    case 'static':
      return { dx: 0, dy: -punch * 2.2, crouch: 0, lean: 0, puff: punch };
    case 'bubble':
      return { dx: -punch * 0.8, dy: -punch * 1.2, crouch: 0, lean: -punch * 1.2, paw: punch * 0.9 };
    case 'beam':
      return { dx: punch * 1.4, dy: punch * 0.4, crouch: 0, lean: punch * 1.2, aim: punch };
    case 'hairball':
      return { dx: punch * 1.1, dy: punch * 2.4, crouch: punch * 0.9, lean: -punch * 1.4, hack: punch };
    default:
      return { dx: 0, dy: 0, crouch: 0, lean: 0 };
  }
}

/** Per-power flourish drawn over the cat while it attacks. */
function drawPowerFlourish(ctx, power, k, pose, hx, hy, game) {
  const fade = Math.max(0, 1 - k);
  if (k <= 0) return;

  if (power === 'claw') {
    ctx.globalAlpha = fade;
    ctx.fillStyle = CAT.cream;
    ctx.strokeStyle = CAT.ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(hx + 9, hy + 5, 4.2, 3.2, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d9d2c4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = -0.9 + i * 0.9;
      ctx.moveTo(hx + 11 + Math.cos(a) * 2, hy + 5 + Math.sin(a) * 2);
      ctx.lineTo(hx + 15 + Math.cos(a) * 3, hy + 5 + Math.sin(a) * 3);
    }
    ctx.stroke();
    ctx.strokeStyle = '#fff8dc';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(hx + 6, hy + 3, 8 + i * 4 + k * 7, -1.1 + i * 0.25, 1.1 + i * 0.25);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(hx + 6, hy + 3, 8 + k * 9, -0.9, 0.9);
    ctx.stroke();
  } else if (power === 'yarn') {
    ctx.globalAlpha = fade;
    ctx.save();
    ctx.translate(-2 + k * 18, -3 + k * 2);
    ctx.rotate(game.time * 0.4);
    ellipse(ctx, 0, 0, 4.6, 4.6, '#ff6b9d', '#5d1a34', 1.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 1 + i * 1.4, i * 2, i * 2 + 2.6);
      ctx.stroke();
    }
    ctx.restore();
  } else if (power === 'static') {
    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#8be9fd';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      const a = i * 1.25 + 0.4 + k * 2;
      const r0 = 7 + Math.sin(i * 2.3) * 2;
      const bx = -1 + Math.cos(a) * r0;
      const by = -12 + Math.sin(a) * r0;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + 0.4) * k * 7, by + Math.sin(a + 0.4) * k * 7);
      ctx.lineTo(bx + Math.cos(a) * k * 7, by + Math.sin(a) * k * 7);
      ctx.stroke();
    }
    ctx.fillStyle = '#e6ffff';
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + k * 3;
      ctx.fillRect(-1 + Math.cos(a) * (10 + k * 5), -12 + Math.sin(a) * (9 + k * 5), 1.8, 1.8);
    }
  } else if (power === 'bubble') {
    ctx.globalAlpha = fade;
    ctx.fillStyle = CAT.cream;
    ctx.strokeStyle = CAT.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(hx + 7, hy + 4.5, 3.4, 2.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d8fff4';
    ctx.fillStyle = 'rgba(160,242,208,0.4)';
    ctx.beginPath();
    ctx.arc(hx + 12, hy + 4 - k * 6, 1.5 + k * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx + 10, hy + 2 - k * 6, 1, 1);
  } else if (power === 'beam') {
    ctx.globalAlpha = fade;
    const y = hy + 3;
    ctx.fillStyle = 'rgba(255,209,102,0.5)';
    ctx.fillRect(hx + 6, y - 2.4, 16, 4.8);
    ctx.fillStyle = '#fffdf0';
    ctx.fillRect(hx + 6, y - 1, 17, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx + 21, y - 0.8, 3, 1.6);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(hx + 0.2, hy - 2.8, 2, 2);
    ctx.fillRect(hx + 4.2, hy - 2.8, 2, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      ctx.moveTo(hx + 4, hy + 2 + i);
      ctx.lineTo(hx + 13, hy + 1.4 + i * 1.2);
    }
    ctx.stroke();
  } else if (power === 'hairball') {
    ctx.globalAlpha = fade;
    ctx.fillStyle = CAT.cream;
    ctx.strokeStyle = CAT.ink;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(hx + 3.4, hy + 4.6, 3.6 + k * 1.2, 2.8 + k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c9a0ff';
    ctx.beginPath();
    ctx.arc(hx + 8.4, hy + 4.6, 1.4 + k * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,160,255,0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = -0.7 + i * 0.7;
      ctx.moveTo(hx + 10, hy + 4.6);
      ctx.lineTo(hx + 10 + Math.cos(a) * (4 + k * 3), hy + 4.6 + Math.sin(a) * (4 + k * 3));
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, p, game) {
  const cx = Math.round(p.x + p.w / 2);
  const feet = Math.round(p.y + p.h);

  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(cx, feet, p.grounded ? 9 : 6, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (p.invuln > 0 && p.hurtTimer <= 0 && Math.floor(game.time / 3) % 2 === 0) return;

  const running = p.grounded && Math.abs(p.vx) > 0.35;
  const phase = p.anim * 1.6;
  const legA = running ? Math.sin(phase) * 2.6 : 0;
  const legB = running ? Math.sin(phase + Math.PI) * 2.6 : 0;
  const bob = running ? Math.abs(Math.sin(phase)) * 1.1 : Math.sin(p.anim * 0.5) * 0.5;
  const air = !p.grounded;
  const squash = p.squash * 0.16;
  // Damage recoil: for the first ticks after a hit the hurt frame plays instead of the blink.
  const hurt = p.hurtTimer > 0 ? Math.min(1, p.hurtTimer / 14) : 0;
  const tailWag = Math.sin(p.anim * 1.1) * 2.4 + hurt * 3.4;
  const attack = p.attackFlash > 0 ? 1 - p.attackFlash / 10 : 0;
  const pose = attackPose(game.power, attack);
  if (hurt > 0) {
    // knocked back: shoved away from the hit, chin up, tail whipped up
    pose.dx -= 1.9 * hurt;
    pose.dy -= 1.3 * hurt;
    pose.lean -= 2.6 * hurt;
  }
  const puff = pose.puff || 0;

  // Baked pixel sprite (assets/cat-sheet.png); the procedural cat below is the fallback
  // until the sheet finishes loading.
  if (CAT_SHEET.ready) {
    const rect = catFrameRect(catFrameFor(game, p));
    ctx.save();
    ctx.translate(cx, feet);
    ctx.scale(p.facing, 1);
    ctx.scale(1 + squash, 1 - squash);
    ctx.drawImage(
      CAT_SHEET.img,
      rect.sx, rect.sy, CAT_SHEET.cellW, CAT_SHEET.cellH,
      -CAT_SHEET.anchorX, -CAT_SHEET.anchorY, CAT_SHEET.cellW, CAT_SHEET.cellH,
    );
    if (!game.noFlourish) {
      drawPowerFlourish(ctx, game.power, attack, pose, 5 + pose.lean * 2, -18, game);
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(p.facing, 1);
  ctx.scale(1 + squash + pose.crouch * 0.14, 1 - squash - pose.crouch * 0.12);
  ctx.translate(pose.dx, pose.dy - bob);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // ================= tail =================
  const tw = 4.8 + puff * 2;
  const tailX0 = -4.4, tailY0 = -7.4;
  const tailX1 = -19.6, tailY1 = -11 + tailWag;
  const tailX2 = -11.4, tailY2 = -23.8 + tailWag;
  const tailCurl = () => {
    ctx.beginPath();
    ctx.moveTo(tailX0, tailY0);
    ctx.quadraticCurveTo(tailX1, tailY1, tailX2, tailY2);
  };
  ctx.strokeStyle = CAT.ink;
  ctx.lineWidth = tw;
  tailCurl();
  ctx.stroke();
  ctx.strokeStyle = CAT.fur;
  ctx.lineWidth = tw - 2.1;
  tailCurl();
  ctx.stroke();
  // top highlight down the tail
  ctx.strokeStyle = CAT.furLight;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-5.4, -8.8);
  ctx.quadraticCurveTo(-16.6, -13.4 + tailWag, -11.8, -21.8 + tailWag);
  ctx.stroke();
  // dark bands across the tail
  ctx.strokeStyle = CAT.furDark;
  ctx.lineWidth = tw - 2.4;
  for (const bandT of [0.44, 0.64, 0.83]) {
    const mt = 1 - bandT;
    const bx = mt * mt * tailX0 + 2 * mt * bandT * tailX1 + bandT * bandT * tailX2;
    const by = mt * mt * tailY0 + 2 * mt * bandT * tailY1 + bandT * bandT * tailY2;
    const dx = 2 * mt * (tailX1 - tailX0) + 2 * bandT * (tailX2 - tailX1);
    const dy = 2 * mt * (tailY1 - tailY0) + 2 * bandT * (tailY2 - tailY1);
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const half = tw * 0.46;
    ctx.beginPath();
    ctx.moveTo(bx - nx * half, by - ny * half);
    ctx.lineTo(bx + nx * half, by + ny * half);
    ctx.stroke();
  }
  // cream tipped end
  ellipse(ctx, -11.5, -23.4 + tailWag, 2.4, 2.3, CAT.cream, CAT.ink, 1.4);
  ellipse(ctx, -12, -24 + tailWag, 1, 0.8, CAT.creamLight);
  ctx.strokeStyle = CAT.creamShade;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-13.4, -23.8 + tailWag);
  ctx.lineTo(-11.2, -22.4 + tailWag);
  ctx.stroke();
  if (puff > 0) {
    ctx.strokeStyle = CAT.furLight;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -2.6 + i * 0.42;
      const bx = -12 + Math.cos(a) * 3.4;
      const by = -16 + tailWag + Math.sin(a) * 3.4;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a) * 4 * puff, by + Math.sin(a) * 4 * puff);
    }
    ctx.stroke();
  }

  // ================= legs =================
  const legY = air ? -5 : -7;
  for (const [dx, off] of [[-7.4, legA], [2, legB]]) {
    ctx.fillStyle = CAT.fur;
    ctx.strokeStyle = CAT.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(dx + off, legY, 5, air ? 5.2 : 7.4, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CAT.furDark;
    ctx.fillRect(dx + off + 1, legY + 2.1, 3, 1);
    ctx.fillStyle = CAT.furShade;
    ctx.fillRect(dx + off + 3.6, legY + 2.1, 0.9, 1);
    // glove paw
    const py = legY + (air ? 2.6 : 4.2);
    ctx.fillStyle = CAT.cream;
    ctx.strokeStyle = CAT.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(dx + off - 0.7, py, 6.2, 3.4, 1.7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CAT.creamLight;
    ctx.fillRect(dx + off + 0.2, py + 0.5, 4.4, 1);
    ctx.fillStyle = CAT.creamShade;
    ctx.fillRect(dx + off + 0.5, py + 2.1, 1, 1.2);
    ctx.fillRect(dx + off + 2.4, py + 2.1, 1, 1.2);
    ctx.fillRect(dx + off + 4.3, py + 2.1, 1, 1.2);
  }

  // ================= body =================
  const bodyPath = () => {
    ctx.beginPath();
    ctx.ellipse(-1, -11, 8.2, 6.8, 0, 0, Math.PI * 2);
  };
  bodyPath();
  ctx.fillStyle = CAT.fur;
  ctx.fill();
  ctx.strokeStyle = CAT.ink;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  ctx.save();
  bodyPath();
  ctx.clip();
  ctx.fillStyle = CAT.furLight;
  ctx.globalAlpha = 0.45;
  ellipse(ctx, -2.4, -14.6, 6.6, 2.6, CAT.furLight);
  ctx.globalAlpha = 1;
  ellipse(ctx, -1, -7.4, 8.4, 3.2, CAT.furShade);
  // back stripes: crescents wrapping the barrel
  ctx.strokeStyle = CAT.furDark;
  ctx.lineWidth = 2.4;
  for (const [ax, ay, cx1, cy1, bx, by] of [
    [-9.4, -13.6, -6.2, -11, -7.4, -7.2],
    [-8.4, -16.6, -4.8, -13.4, -5.6, -9.6],
    [-5.6, -17.2, -2.2, -14.2, -3, -10.4],
    [-2.6, -16.2, 0.4, -13.8, -0.4, -11],
  ]) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(cx1, cy1, bx, by);
    ctx.stroke();
  }
  // cream chest plate
  ctx.fillStyle = CAT.cream;
  ctx.beginPath();
  ctx.ellipse(3.4, -9.4, 3.1, 3.6, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CAT.creamShade;
  ctx.beginPath();
  ctx.ellipse(3.6, -7.8, 2.4, 1.2, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CAT.creamLight;
  ctx.beginPath();
  ctx.ellipse(2.4, -11, 1.5, 1.3, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // chest fluff line
  ctx.strokeStyle = CAT.creamShade;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(2, -12.6);
  ctx.lineTo(1, -10.8);
  ctx.lineTo(2.2, -9.4);
  ctx.stroke();
  ctx.restore();

  // front boxing glove raised over the chest
  ctx.fillStyle = CAT.cream;
  ctx.strokeStyle = CAT.ink;
  ctx.lineWidth = 1.3;
  ellipse(ctx, 1, -8.8, 2.6, 2.5, 0.15, CAT.cream, CAT.ink, 1.3);
  ctx.fillStyle = CAT.creamLight;
  ellipse(ctx, 0.4, -9.8, 1.2, 0.8, CAT.creamLight);
  ctx.fillStyle = CAT.creamShade;
  ctx.fillRect(-0.3, -7.8, 0.9, 0.9);
  ctx.fillRect(0.8, -7.5, 0.9, 0.9);
  ctx.fillRect(1.9, -7.9, 0.9, 0.9);

  // ================= head =================
  const hx = 5 + pose.lean * 2;
  const hy = -18 + (pose.hack || 0) * 1.6;

  // ears
  poly(ctx, [[hx - 7, hy - 3.2], [hx - 5.6, hy - 11.4], [hx + 0.7, hy - 6.5]], CAT.fur, CAT.ink, 1.9);
  poly(ctx, [[hx + 2.4, hy - 6.4], [hx + 6.3, hy - 12], [hx + 8.4, hy - 3.2]], CAT.fur, CAT.ink, 1.9);
  poly(ctx, [[hx - 5.5, hy - 4.6], [hx - 4.8, hy - 9.4], [hx - 1.4, hy - 6.2]], CAT.pink, CAT.ink, 1);
  poly(ctx, [[hx - 5.1, hy - 5.4], [hx - 4.7, hy - 8.4], [hx - 3.4, hy - 7]], 'rgba(255,255,255,0.35)');
  poly(ctx, [[hx + 3.7, hy - 6], [hx + 5.9, hy - 10.2], [hx + 7.2, hy - 4.7]], CAT.pink, CAT.ink, 1);
  poly(ctx, [[hx + 4.8, hy - 6.6], [hx + 5.9, hy - 9], [hx + 6.6, hy - 5.8]], 'rgba(255,255,255,0.3)');

  // head fur tuft between the ears
  poly(ctx, [[hx - 2.6, hy - 6.2], [hx - 1.2, hy - 8.8], [hx + 0.4, hy - 6.4]], CAT.fur, CAT.ink, 1);
  poly(ctx, [[hx + 0.6, hy - 6.4], [hx + 2, hy - 9.2], [hx + 3.4, hy - 6.2]], CAT.fur, CAT.ink, 1);
  poly(ctx, [[hx - 4.2, hy - 5.4], [hx - 3.6, hy - 7.4], [hx - 2.4, hy - 5.8]], CAT.fur, CAT.ink, 0.9);

  // head base
  const headPath = () => {
    ctx.beginPath();
    ctx.ellipse(hx, hy, 7.2, 6.6, -0.06, 0, Math.PI * 2);
  };
  headPath();
  ctx.fillStyle = CAT.fur;
  ctx.fill();
  ctx.strokeStyle = CAT.ink;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  ctx.save();
  headPath();
  ctx.clip();
  ctx.globalAlpha = 0.5;
  ellipse(ctx, hx - 1.4, hy - 3.6, 5.2, 2.4, CAT.furLight);
  ctx.globalAlpha = 1;
  ellipse(ctx, hx + 1.2, hy + 5.2, 6.4, 2.4, CAT.furShade);
  // forehead stripes
  ctx.strokeStyle = CAT.furDark;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(hx - 3.2, hy - 5.6);
  ctx.lineTo(hx - 2.4, hy - 3.2);
  ctx.moveTo(hx - 0.8, hy - 6.1);
  ctx.lineTo(hx - 0.4, hy - 3.5);
  ctx.moveTo(hx + 1.8, hy - 6);
  ctx.lineTo(hx + 2.4, hy - 3.4);
  ctx.stroke();
  // side head stripes
  ctx.beginPath();
  ctx.moveTo(hx - 6.6, hy - 1.4);
  ctx.lineTo(hx - 4.6, hy - 0.2);
  ctx.moveTo(hx - 6.8, hy + 0.8);
  ctx.lineTo(hx - 4.8, hy + 1.6);
  ctx.stroke();
  ctx.restore();

  // cheek fur jags
  poly(ctx, [[hx - 5.4, hy + 3.4], [hx - 3.8, hy + 5], [hx - 6, hy + 5.2]], CAT.fur, CAT.ink, 0.9);
  poly(ctx, [[hx + 0.8, hy + 3.8], [hx + 2.6, hy + 5.6], [hx - 0.2, hy + 5.2]], CAT.fur, CAT.ink, 0.9);

  // muzzle with shading and freckles
  ellipse(ctx, hx + 2.8, hy + 2.4, 5, 3.6, CAT.cream, CAT.ink, 1.3);
  ctx.fillStyle = CAT.creamLight;
  ellipse(ctx, hx + 2.2, hy + 1.4, 2.6, 1.6, CAT.creamLight);
  ctx.fillStyle = CAT.creamShade;
  ellipse(ctx, hx + 3.4, hy + 4.4, 3.2, 1.2, CAT.creamShade);
  ctx.fillStyle = CAT.freckle;
  for (const [fx, fy] of [[hx + 0.7, hy + 2.7], [hx + 1.1, hy + 3.9], [hx + 1.7, hy + 4.5], [hx + 6, hy + 3.7], [hx + 6.4, hy + 4.5]]) {
    ctx.fillRect(fx, fy, 0.7, 0.7);
  }

  // eyes
  const blink = Math.sin(game.time * 0.021) > 0.985;
  for (const ex of [hx + 1.1, hx + 5.3]) {
    if (blink || hurt > 0.35) {
      ctx.strokeStyle = CAT.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ex - 1.8, hy - 0.6);
      ctx.lineTo(ex + 1.8, hy - 0.6);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, hy - 0.6, 2.3, 2.7, CAT.irisRim, CAT.ink, 0.8);
      ellipse(ctx, ex + 0.3, hy - 0.4, 1.7, 2.2, CAT.iris);
      ellipse(ctx, ex + 0.1, hy + 0.8, 1.2, 0.9, CAT.irisLight);
      ctx.fillStyle = CAT.pupil;
      ctx.fillRect(ex + 0.1, hy - 1.9, 0.9, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 1.1, hy - 1.8, 0.7, 0.7);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(ex + 0.6, hy + 0.8, 0.5, 0.5);
    }
  }

  // determined brows
  ctx.strokeStyle = CAT.furDark;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(hx - 1.6, hy - 4.6);
  ctx.lineTo(hx + 2.2, hy - 3.3);
  ctx.moveTo(hx + 4.2, hy - 3.3);
  ctx.lineTo(hx + 7.4, hy - 5);
  ctx.stroke();

  // nose with highlight and outlined trim
  poly(ctx, [[hx + 4.2, hy + 1.2], [hx + 6.2, hy + 1.2], [hx + 5.2, hy + 2.6]], CAT.nose, CAT.ink, 0.8);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(hx + 4.7, hy + 1.4, 0.9, 0.6);
  // mouth
  ctx.strokeStyle = CAT.ink;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(hx + 5.2, hy + 2.8);
  ctx.lineTo(hx + 3.8, hy + 3.8);
  ctx.moveTo(hx + 5.2, hy + 2.8);
  ctx.lineTo(hx + 6.9, hy + 3.8);
  ctx.moveTo(hx + 3.8, hy + 3.8);
  ctx.lineTo(hx + 5.2, hy + 4.4);
  ctx.lineTo(hx + 6.9, hy + 3.8);
  ctx.stroke();
  if (hurt > 0.35) {
    // yelling open mouth while knocked back
    ellipse(ctx, hx + 5.3, hy + 4.5, 1.5, 1.2 + hurt * 0.8, CAT.ink);
  }

  // bared fangs
  poly(ctx, [[hx + 3.3, hy + 3.6], [hx + 4.5, hy + 3.6], [hx + 3.9, hy + 5.4]], CAT.fang, CAT.ink, 0.6);
  poly(ctx, [[hx + 6.1, hy + 3.6], [hx + 7.3, hy + 3.6], [hx + 6.7, hy + 5.4]], CAT.fang, CAT.ink, 0.6);

  // whiskers
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(hx + 6.6, hy + 2);
  ctx.quadraticCurveTo(hx + 9.6, hy + 1.4, hx + 12.4, hy + 0.4);
  ctx.moveTo(hx + 6.8, hy + 2.8);
  ctx.quadraticCurveTo(hx + 9.8, hy + 3, hx + 13, hy + 3.2);
  ctx.moveTo(hx + 6.6, hy + 3.6);
  ctx.quadraticCurveTo(hx + 9.4, hy + 4.5, hx + 12, hy + 5.6);
  ctx.stroke();

  // each power gets its own attack pose and flourish
  if (!game.noFlourish) drawPowerFlourish(ctx, game.power, attack, pose, hx, hy, game);

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Projectiles + particles                                            */
/* ------------------------------------------------------------------ */

function drawProjectiles(ctx, game) {
  for (const pr of game.projectiles) {
    const life = 1 - pr.life / pr.maxLife;
    const cx = pr.x + pr.w / 2;
    const cy = pr.y + pr.h / 2;

    if (pr.kind === 'claw') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pr.dir, 1);
      ctx.globalAlpha = 1 - life * 0.7;
      ctx.strokeStyle = '#fff8dc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 12 + life * 7, -1.15, 1.15);
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 16 + life * 7, -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
    } else if (pr.kind === 'static') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 1 - life;
      ctx.strokeStyle = '#8be9fd';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 10 + life * 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 14 + life * 44, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + life * 4;
        const r = 12 + life * 40;
        ctx.fillStyle = '#e6ffff';
        ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2.4, 2.4);
      }
      ctx.restore();
    } else if (pr.kind === 'yarn') {
      const spin = game.time * 0.3;
      ellipse(ctx, cx, cy, 5, 5, '#ff6b9d', '#5d1a34', 1.4);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, spin, spin + 3.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 1.6, spin + 2, spin + 5);
      ctx.stroke();
    } else if (pr.kind === 'bubble') {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#d8fff4';
      ctx.lineWidth = 1.6;
      ctx.fillStyle = 'rgba(160,242,208,0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 3, cy - 3.5, 2, 2);
      ctx.restore();
    } else if (pr.kind === 'beam') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(pr.x - 10, cy - 4, pr.w + 16, 8);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fffdf0';
      ctx.fillRect(pr.x, cy - 2, pr.w, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pr.x + pr.w - 4, cy - 1.5, 4, 3);
      ctx.restore();
    } else if (pr.kind === 'hairball') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(game.time * 0.2);
      ellipse(ctx, 0, 0, 5.5, 5, '#c9a0ff', '#3d2456', 1.4);
      ctx.strokeStyle = '#e8d4ff';
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 2, Math.sin(a) * 2);
        ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    const a = Math.max(0, pt.life / pt.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    if (pt.shape === 'star') {
      ctx.fillRect(pt.x - 1, pt.y - 3, 2, 6);
      ctx.fillRect(pt.x - 3, pt.y - 1, 6, 2);
    } else if (pt.shape === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, (1 - a) * 12 + 2, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    }
  }
  ctx.globalAlpha = 1;
}

