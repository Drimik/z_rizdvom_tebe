// The cheeky cloud with a hint. k 0..1 is how far it has climbed out. (x, y) is its middle, the tail points to (tx, ty).
import { brush, P, INK, TAU, clamp, wob, label } from '../core/draw.js';

export function hintCloud(ctx, t, k, text, { x = 560, y = 940, tx = 560, ty = 1240, w = 800, from = 1000 } = {}) {
  if (k <= 0) return;
  const b = brush(ctx, { x: -8, y: -14, shade: '#6a78c8', depth: 0.3 });
  const cut = text.indexOf('? '), lines = cut > 0 ? [text.slice(0, cut + 1), text.slice(cut + 2)] : [text];
  const e = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, h = 190 + lines.length * 66;
  ctx.save();
  ctx.translate(x + (1 - e) * from, y + Math.sin(t * 1.8) * 7); ctx.rotate((1 - e) * 0.3 + Math.sin(t * 1.3) * 0.012); ctx.scale(1 + Math.sin(t * 2.6) * 0.008, 1);
  // Bubbles of the thought run down to the target
  for (const [q, r] of [[0.42, 25], [0.68, 16], [0.88, 10]]) if (k > 0.75) b.solid(P.oval((tx - x) * q + 26 * (1 - q), h * 0.5 + (ty - y - h * 0.5) * q, r * clamp((k - 0.75) * 4)), '#ffffff', { ink: 6, shade: 0.4 });
  const pts = [], n = 13;
  for (let i = 0; i < n; i++) { const a = i / n * TAU - 0.3; pts.push([Math.cos(a) * w * 0.485, Math.sin(a) * h * 0.47]); }
  b.solid(P.tufts(pts, 0.26), '#ffffff', { ink: 8, shade: 1.3 });
  // Unimpressed face
  const fy = -h * 0.27, blink = t % 3.1 < 0.12;
  for (const s of [-1, 1]) {
    const ex = s * 46;
    if (blink) b.line(INK, 7, ex - 20, fy + 4, ex + 20, fy + 4);
    else { b.solid(P.oval(ex, fy + 3, 21, 17), '#ffffff', { ink: 5, shade: 0, inside() { b.flat(P.oval(ex + 3 + wob(t, 1) * 4, fy + 10, 9), INK); b.flat(P.box(ex - 30, fy - 26, 60, 24), '#dbe4ff'); } }); b.line(INK, 7, ex - 23, fy - 2, ex + 23, fy - 2); }
    b.line(INK, 8, ex - 22, fy - 28 - (s > 0 ? 13 : 0), ex + 22, fy - 28 - (s > 0 ? 17 : -3));
  }
  lines.forEach((l, i) => label(ctx, l, 0, h * 0.03 + i * 72, { size: i === 0 && lines.length > 1 ? 62 : 56, max: w * 0.74, weight: 800, color: '#16224a' }));
  ctx.restore();
}

// Rings that invite to tap
export function tapHere(ctx, t, x, y, r = 130, color = '#ffffff') {
  ctx.save();
  for (let i = 0; i < 2; i++) { const k = (t * 0.7 + i / 2) % 1; ctx.globalAlpha = (1 - k) * 0.7; ctx.strokeStyle = color; ctx.lineWidth = 12 * (1 - k) + 2; ctx.beginPath(); ctx.arc(x, y, r * (0.35 + k * 0.75), 0, TAU); ctx.stroke(); }
  ctx.restore();
}
