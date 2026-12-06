import { TILE, VIEW_W, VIEW_H, charAt, isBlock, isPlank } from './world.js';
import { POWERS } from './powers.js';
import { loadCatSheet } from './sprites.js';
import { ellipse, poly } from './draw-utils.js';
import { drawPlayer } from './cat-art.js';
import { drawMouse } from './mouse-art.js';

// Start loading the baked sprite sheet; until it lands drawPlayer (in cat-art.js)
// falls back to the procedural cat, so the game never shows a missing cat.
loadCatSheet();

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
  if (game.boss) drawBoss(ctx, game.boss, game.time);
  drawCheeses(ctx, game);
  drawWaves(ctx, game);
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
/* Boss                                                               */
/* ------------------------------------------------------------------ */

function drawBoss(ctx, boss, time) {
  const cx = Math.round(boss.x + boss.w / 2);
  const feet = Math.round(boss.y + boss.h);

  if (boss.kind === 'hearth') {
    drawHearthBoss(ctx, boss, time, cx, feet);
    drawBossHealth(ctx, boss);
    return;
  }

  // Holy light around the wings, so the dive reads as coming into reach.
  const glow = ctx.createRadialGradient(cx, feet - 22, 4, cx, feet - 22, 48);
  glow.addColorStop(0, 'rgba(255,240,190,0.32)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 48, feet - 70, 96, 96);

  // Twice the size of a mouse, drawn around its centre so the mirror is exact.
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(2 * (boss.dir < 0 ? -1 : 1), 2);
  drawMouse(
    ctx,
    { x: -boss.w / 4, y: -boss.h / 2, w: boss.w / 2, h: boss.h / 2, type: 'flyer', dir: 1, seed: 2.4, flash: boss.flash },
    time
  );
  ctx.restore();

  drawBossHealth(ctx, boss);
}

/** The hearth mouse: planted on the floor, with a growing ring as it winds up. */
function drawHearthBoss(ctx, boss, time, cx, feet) {
  if (boss.slam > 0) {
    const charge = 1 - boss.slam / boss.windup;
    const r = 10 + charge * 30;
    const ring = ctx.createRadialGradient(cx, feet - 2, 2, cx, feet - 2, r);
    ring.addColorStop(0, `rgba(255, 170, 90, ${0.28 + charge * 0.3})`);
    ring.addColorStop(1, 'rgba(255, 170, 90, 0)');
    ctx.fillStyle = ring;
    ctx.fillRect(cx - r, feet - r, r * 2, r * 2);

    // The boards crack open under it as the wind-up runs out.
    ctx.strokeStyle = `rgba(255, 209, 102, ${0.3 + charge * 0.6})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, feet - 1, 6 + charge * 22, 2 + charge * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // A floor shadow instead of the angel's holy glow: it never leaves the boards.
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(cx, feet - 1, 17, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // The close strike, drawn under the body so the paw reaches out of it.
  drawPawStrike(ctx, boss);

  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(2 * (boss.dir < 0 ? -1 : 1), 2);
  drawMouse(
    ctx,
    { x: -boss.w / 4, y: -boss.h / 2, w: boss.w / 2, h: boss.h / 2, type: 'guard', dir: 1, seed: 1.7, flash: boss.flash },
    time
  );
  ctx.restore();
}

/**
 * The close strike: a glint while it rears back, then three claw trails and
 * a paw across its hitbox, staying low enough that a jump clears them.
 */
function drawPawStrike(ctx, boss) {
  if (boss.strike > 0) {
    // Rearing back: a glint that grows, and a warm patch on the boards where
    // the paw will come down, so the swing can be read and stepped out of.
    const windup = boss.strikeWindup || 42;
    const charge = 1 - boss.strike / windup;
    const front = boss.dir < 0 ? boss.x - 5 : boss.x + boss.w + 5;
    const reachW = 38;
    const reachX = boss.dir < 0 ? boss.x - reachW : boss.x + boss.w - 8;
    const reachY = boss.y + boss.h - 22;

    ctx.save();
    ctx.globalAlpha = 0.08 + charge * 0.22;
    ctx.fillStyle = '#ffb35c';
    ctx.fillRect(reachX, reachY, reachW, 22);

    ctx.globalAlpha = 0.35 + charge * 0.5 + Math.abs(Math.sin(boss.t * 0.5)) * 0.1;
    ctx.strokeStyle = '#fff3c2';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(front, boss.y + boss.h - 26 - charge * 4);
    ctx.lineTo(front, boss.y + boss.h - 5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const hb = boss.hitbox;
  if (!hb) return;
  const near = boss.dir < 0 ? hb.x + hb.w : hb.x;
  const far = boss.dir < 0 ? hb.x : hb.x + hb.w;
  const y = hb.y + hb.h - 5;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 246, 210, 0.92)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 3; i++) {
    const yy = y - i * 5;
    ctx.beginPath();
    ctx.moveTo(near, yy - 4);
    ctx.quadraticCurveTo((near + far) / 2, yy + 3, far, yy - 2);
    ctx.stroke();
  }
  // The paw itself, planted on the boards at the end of the reach.
  ctx.fillStyle = '#efe0c8';
  ctx.strokeStyle = '#6a4a2c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(far + (boss.dir < 0 ? -3 : 3), y, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** One pip per hit above the boss's head, so it never covers the HUD icons. */
function drawBossHealth(ctx, boss) {
  const pipW = 3;
  const gap = 1;
  const total = boss.maxHp * pipW + (boss.maxHp - 1) * gap;
  const x0 = Math.round(boss.x + boss.w / 2 - total / 2);
  const y0 = Math.round(boss.y) - 12;

  ctx.fillStyle = 'rgba(16, 10, 26, 0.72)';
  ctx.fillRect(x0 - 3, y0 - 2, total + 6, 6);
  for (let i = 0; i < boss.maxHp; i++) {
    ctx.fillStyle = i < boss.hp ? '#ffd166' : 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(x0 + i * (pipW + gap), y0, pipW, 2);
  }
}

function drawCheeses(ctx, game) {
  for (const ch of game.cheeses) {
    const x = Math.round(ch.x);
    const y = Math.round(ch.y);
    poly(ctx, [[x, y + 8], [x + 5, y], [x + 10, y + 1], [x + 10, y + 8]], '#ffd166', '#7a4d12', 1.2);
    ctx.fillStyle = '#e2a22e';
    ctx.fillRect(x + 2, y + 4, 2, 2);
    ctx.fillRect(x + 6, y + 2, 1, 1);
    ctx.fillRect(x + 7, y + 5, 2, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x + 1, y + 2, 2, 1);
  }
}

/** The hearth mouse's floor waves: fire that races along the boards. */
function drawWaves(ctx, game) {
  for (const wv of game.waves) {
    const x = Math.round(wv.x);
    const y = Math.round(wv.y);
    const dir = wv.vx < 0 ? -1 : 1;
    const h = wv.h;

    const glow = ctx.createRadialGradient(x + wv.w / 2, y + h / 2, 1, x + wv.w / 2, y + h / 2, 18);
    glow.addColorStop(0, 'rgba(255,170,80,0.34)');
    glow.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 14, y - 12, wv.w + 28, h + 24);

    // Three flames licking back the way the wave came.
    for (let i = 0; i < 3; i++) {
      const fx = x + 2 + i * 3;
      const lick = 6 + Math.sin(game.time * 0.32 + i * 1.6) * 2;
      ctx.fillStyle = i % 2 ? '#ffd166' : '#ff7a3d';
      ctx.beginPath();
      ctx.moveTo(fx - 2, y + h);
      ctx.quadraticCurveTo(fx - 2 - dir * 3, y + h - lick * 0.6, fx - dir * 2, y + h - lick);
      ctx.quadraticCurveTo(fx + 2 - dir * 3, y + h - lick * 0.6, fx + 2, y + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#8a3d1c';
    ctx.fillRect(x, y + h - 1, wv.w, 1);
  }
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
