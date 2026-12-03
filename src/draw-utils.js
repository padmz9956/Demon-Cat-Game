// Shared drawing primitives: smooth shapes for the world, whole-pixel shapes
// for the characters.

export function ellipse(ctx, x, y, rx, ry, fill, stroke, lw = 1.6) {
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

export function poly(ctx, pts, fill, stroke, lw = 1.6) {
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

export function pixel(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Walks an ellipse one whole-pixel row at a time, so its edges never blur. */
function ellipseRows(cx, cy, rx, ry, visit) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    const n = (y + 0.5 - cy) / ry;
    if (n <= -1 || n >= 1) continue;
    const half = Math.sqrt(1 - n * n) * rx;
    visit(y, Math.round(cx - half), Math.round(cx + half));
  }
}

export function pixelDisc(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  ellipseRows(cx, cy, rx, ry, (y, left, right) => {
    if (right > left) ctx.fillRect(left, y, right - left, 1);
  });
}
