import { pixel, pixelDisc } from './draw-utils.js';

const MOUSE = {
  ink: '#3b3352',
  fur: '#fdfbff',
  shade: '#d9d4ea',
  // folded wings: darker than the fur so they still read over the pale kitchen
  // tiles and bath porcelain as well as over the dark walls
  wing: '#b6aecf',
  pink: '#ffb3c6',
  gold: '#ffd166',
  goldDark: '#c99433',
  goldLight: '#fff0b8',
  robe: '#e7dcff',
  eye: '#54406b',
};

// Taking a hit whitens the mouse for a few ticks without changing its shape.
const FLASH = { ...MOUSE, fur: '#ffffff', shade: '#f2eefc', robe: '#fffdff' };

/** The heavenly mice, drawn from whole pixels so they read as crisp as Mittens. */
export function drawMouse(ctx, e, time, scale = 1) {
  const cx = Math.round(e.x + e.w / 2);
  const feet = Math.round(e.y + e.h);
  const t = time * 0.12 + e.seed;
  const flying = e.type === 'flyer';
  const pal = e.flash > 0 ? FLASH : MOUSE;
  const walk = flying ? 0 : Math.round(Math.sin(t * 1.6) * 2);
  const bob = flying ? Math.round(Math.sin(t) * 1.5) : Math.round(Math.abs(Math.sin(t * 1.6)));
  const flap = Math.sin(time * 0.45 + e.seed) > 0;

  // Soft contact shadow; the mouse itself is pixel-snapped.
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#000';
  if (!flying) {
    ctx.beginPath();
    ctx.ellipse(cx, feet - 1, 8, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(cx, feet - bob);
  ctx.scale(scale, scale);
  if (e.dir < 0) ctx.scale(-1, 1);

  // wings: flyers beat a big feather wing, everyone else folds a small pair
  if (flying) {
    const wy = flap ? -28 : -20;
    pixel(ctx, -15, wy, 3, 1, pal.ink);
    pixel(ctx, -16, wy + 1, 5, 1, pal.ink);
    pixel(ctx, -16, wy + 2, 6, 1, pal.ink);
    pixel(ctx, -15, wy + 3, 7, 1, pal.ink);
    pixel(ctx, -14, wy + 4, 7, 1, pal.ink);
    pixel(ctx, -12, wy + 5, 6, 1, pal.ink);
    pixel(ctx, -10, wy + 6, 5, 1, pal.ink);
    pixel(ctx, -15, wy + 1, 3, 1, pal.fur);
    pixel(ctx, -15, wy + 2, 4, 1, pal.fur);
    pixel(ctx, -14, wy + 3, 5, 1, pal.shade);
    pixel(ctx, -13, wy + 4, 5, 1, pal.shade);
    pixel(ctx, -11, wy + 5, 4, 1, pal.shade);
  } else {
    // folded pair on the walkers and guards: a small feather fan rising along
    // the back from the shoulder to behind the head, tips staggered outward, lit
    // along the spine and shaded outside. Seen from the side the two folded wings
    // overlap into this fan; the tail and robe draw over its base to tuck it in.
    pixel(ctx, -12, -20, 2, 1, pal.ink);
    pixel(ctx, -13, -19, 3, 1, pal.ink);
    pixel(ctx, -13, -18, 3, 1, pal.ink);
    pixel(ctx, -14, -17, 4, 1, pal.ink);
    pixel(ctx, -14, -16, 4, 1, pal.ink);
    pixel(ctx, -14, -15, 5, 1, pal.ink);
    pixel(ctx, -14, -14, 5, 1, pal.ink);
    pixel(ctx, -13, -13, 6, 1, pal.ink);
    pixel(ctx, -12, -12, 6, 1, pal.ink);
    pixel(ctx, -12, -19, 2, 1, pal.fur);
    pixel(ctx, -12, -18, 2, 1, pal.fur);
    pixel(ctx, -13, -17, 2, 1, pal.wing);
    pixel(ctx, -13, -16, 2, 1, pal.wing);
    pixel(ctx, -13, -15, 3, 1, pal.wing);
    pixel(ctx, -13, -14, 3, 1, pal.wing);
    pixel(ctx, -12, -13, 4, 1, pal.wing);
    pixel(ctx, -11, -12, 4, 1, pal.wing);
  }

  // tail
  for (const [tx, ty] of [[-8, -6], [-9, -7], [-10, -9], [-10, -11]]) {
    pixel(ctx, tx, ty, 2, 2, pal.shade);
  }
  pixel(ctx, -10, -13, 2, 2, pal.pink);

  // robe with stepped shoulders, a gold stripe and a gold hem
  pixel(ctx, -4, -13, 9, 1, pal.ink);
  pixel(ctx, -6, -12, 13, 1, pal.ink);
  pixel(ctx, -7, -11, 15, 9, pal.ink);
  pixel(ctx, -3, -12, 7, 1, pal.robe);
  pixel(ctx, -5, -11, 11, 7, pal.robe);
  pixel(ctx, -6, -4, 13, 2, pal.robe);
  pixel(ctx, -1, -11, 2, 7, pal.gold);
  pixel(ctx, -6, -5, 12, 1, pal.gold);
  pixel(ctx, -6, -3, 12, 1, pal.ink);

  // feet
  pixel(ctx, -4 + walk, -2, 4, 2, pal.pink);
  pixel(ctx, 1 - walk, -2, 4, 2, pal.pink);
  pixel(ctx, -4 + walk, 0, 4, 1, pal.ink);
  pixel(ctx, 1 - walk, 0, 4, 1, pal.ink);

  // ears
  pixelDisc(ctx, -6, -23, 4.2, 4.4, pal.ink);
  pixelDisc(ctx, 5, -23, 4.2, 4.4, pal.ink);
  pixelDisc(ctx, -6, -23, 3.2, 3.4, pal.fur);
  pixelDisc(ctx, 5, -23, 3.2, 3.4, pal.fur);
  pixelDisc(ctx, -6, -23, 1.8, 1.8, pal.pink);
  pixelDisc(ctx, 5, -23, 1.8, 1.8, pal.pink);

  // head, muzzle, nose, eyes and whiskers
  pixelDisc(ctx, 1, -18, 6.6, 5.9, pal.ink);
  pixelDisc(ctx, 1, -18, 5.6, 4.9, pal.fur);
  pixelDisc(ctx, 1, -14, 4.6, 1.4, pal.shade);
  pixelDisc(ctx, 3, -15, 3.2, 2.2, pal.shade);
  pixel(ctx, 4, -16, 2, 2, pal.pink);
  pixel(ctx, 1, -14, 3, 1, pal.ink);
  pixel(ctx, -2, -20, 2, 2, pal.eye);
  pixel(ctx, 2, -20, 2, 2, pal.eye);
  pixel(ctx, -2, -20, 1, 1, '#ffffff');
  pixel(ctx, 2, -20, 1, 1, '#ffffff');
  pixel(ctx, 7, -17, 3, 1, '#ffffff');
  pixel(ctx, 7, -15, 3, 1, '#ffffff');

  // guards wear a gold gorget and a crest growing out of the head
  if (e.type === 'guard') {
    pixel(ctx, -5, -11, 11, 2, pal.gold);
    pixel(ctx, -1, -24, 2, 1, pal.goldDark);
    pixel(ctx, -1, -25, 2, 1, pal.gold);
    pixel(ctx, -1, -26, 1, 1, pal.gold);
  }

  // halo: a gold ring seen at an angle, lit along the top and darker underneath
  pixel(ctx, -4, -36, 11, 1, pal.goldLight);
  pixel(ctx, -5, -35, 2, 1, pal.gold);
  pixel(ctx, 6, -35, 2, 1, pal.gold);
  pixel(ctx, -6, -34, 2, 1, pal.gold);
  pixel(ctx, 6, -34, 2, 1, pal.gold);
  pixel(ctx, -5, -33, 2, 1, pal.goldDark);
  pixel(ctx, 5, -33, 2, 1, pal.goldDark);
  pixel(ctx, -4, -32, 11, 1, pal.goldDark);

  ctx.restore();
}
