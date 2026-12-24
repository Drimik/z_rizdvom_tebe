// Snowy Ukrainian village at night: thatched huts next to glass houses, church, well, willows, wattle fences.
// World coordinates: the near street stands on y ≈ 1500, x runs -400..3700, Santa's stop is the hut at HOME.
// Order of a frame: back(ctx, t, cam, stage) -> flying things -> near(...) -> actors through plane(ctx, cam, 1, fn) -> front(...)
import { brush, P, INK, TAU, mix, clamp, rnd, wob, dark, lite, fade, blend, grad, label, ease, stars } from '../core/draw.js';
import { moon, cloud, NIGHT } from './sky.js';
import { plough } from './plough.js';

export const HOME = { x: 3000, base: 1492, ridge: 806, chimney: 3222, sign: { x: 2905, y: 1512 } };
const INKB = '#131833', INKF = '#2c3474';
const NL = { x: -8, y: -10, shade: '#141a5a', depth: 0.34, rim: 'rgba(214, 232, 255, .55)', rx: 4, ry: -3 };
const FL = { x: -6, y: -8, shade: '#1c2468', depth: 0.3 };
const SN = '#eef4ff', SN2 = '#a9bbee', SN3 = '#6d7cc6';
const BULBS = ['#ff5a4e', '#ffd257', '#4fe08a', '#58b8ff', '#ff7ad1'];

/* ---------- Motion helpers ---------- */

// Smooth line through [[t, v], ...] without stops at the points
export function spline(t, pts) {
  const n = pts.length;
  if (t <= pts[0][0]) return pts[0][1];
  if (t >= pts[n - 1][0]) return pts[n - 1][1];
  let i = 0; while (t > pts[i + 1][0]) i++;
  const [t0, a] = pts[i], [t1, b] = pts[i + 1], h = t1 - t0, k = (t - t0) / h;
  const m = (j) => (j <= 0 || j >= n - 1 ? 0 : (pts[j + 1][1] - pts[j - 1][1]) / (pts[j + 1][0] - pts[j - 1][0]));
  const k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * h * m(i) + (-2 * k3 + 3 * k2) * b + (k3 - k2) * h * m(i + 1);
}

// Depth 1 is the street, 0 the sky. The camera looks at (cam.x, cam.y).
export function plane(ctx, cam, d, fn, dy = Math.min(1, d * 1.25)) {
  const z = 1 + ((cam.zoom ?? 1) - 1) * Math.min(1.25, d);
  ctx.save();
  ctx.translate(540 + (cam.sx ?? 0), 960 + (cam.sy ?? 0)); if (cam.rot) ctx.rotate(cam.rot);
  ctx.scale(z, z); ctx.translate(-cam.x * d, -(1000 + (cam.y - 1000) * dy));
  fn(); ctx.restore();
}
const still = (stage, ctx, id, x, y, w, h, fn, q) => (stage ? stage.layer(ctx, id, x, y, w, h, fn, q) : fn(ctx));

/* ---------- Snow ---------- */

function along(pts, step) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([mix(x0, x1, k / n), mix(y0, y1, k / n)]);
  }
  return out;
}
// Lumpy snow lying along a line, with soft drips on the lower edge
export function snowCap(b, pts, th = 26, { seed = 1, ink = 5, drip = 1, step = 34, inkColor = INKB } = {}) {
  const s = along(pts, step), n = s.length, p = new Path2D();
  const top = s.map(([x, y], i) => [x, y - th * (0.8 + 0.4 * rnd(i + seed)) * (i === 0 || i === n - 1 ? 0.5 : 1)]);
  p.moveTo(s[0][0] - 5, s[0][1] + 3);
  p.quadraticCurveTo(top[0][0] - 9, top[0][1], (top[0][0] + top[1][0]) / 2, (top[0][1] + top[1][1]) / 2);
  for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(top[i][0], top[i][1], (top[i][0] + top[i + 1][0]) / 2, (top[i][1] + top[i + 1][1]) / 2);
  p.quadraticCurveTo(top[n - 1][0] + 9, top[n - 1][1], s[n - 1][0] + 5, s[n - 1][1] + 3);
  for (let i = n - 1; i > 0; i--) { const [x, y] = s[i], [nx, ny] = s[i - 1], d = th * (0.3 + 0.95 * rnd(i * 3 + seed)) * drip; p.bezierCurveTo(x, y + d, nx, ny + d, nx, ny + 3); }
  p.closePath();
  const y0 = Math.min(...s.map((q) => q[1])) - th, y1 = Math.max(...s.map((q) => q[1])) + th;
  b.solid(p, grad(b.ctx, 0, y0, 0, y1, [0, '#ffffff'], [0.45, SN], [1, SN2]), { ink, shade: 0.7, rim: 0, inkColor });
}
function drift(b, x, y, w, h, seed = 1, ink = 0) {
  const p = P.d(`M${x - w / 2} ${y} C${x - w * 0.36} ${y - h * 0.2} ${x - w * 0.24} ${y - h * (0.9 + rnd(seed) * 0.3)} ${x - w * 0.04} ${y - h} C${x + w * 0.2} ${y - h * 1.05} ${x + w * 0.24} ${y - h * 0.3} ${x + w / 2} ${y} Z`);
  b.solid(p, grad(b.ctx, 0, y - h, 0, y, [0, '#ffffff'], [0.5, SN], [1, '#b7c6f3']), { ink, shade: 0, inkColor: INKB });
  b.stroke(P.d(`M${x - w * 0.3} ${y - h * 0.5} C${x - w * 0.2} ${y - h * 0.86} ${x - w * 0.1} ${y - h * 0.93} ${x} ${y - h * 0.94}`), 'rgba(255,255,255,.9)', 5);
}

/* ---------- Small things ---------- */

function pane(b, x, y, w, h, { lit = 1, ink = 5, snow = true, cross = true, inkColor = INKB, frame = '#e9eefc', tulle = true } = {}) {
  const { ctx } = b, box = P.box(x - w / 2, y - h, w, h, 3);
  ctx.fillStyle = lit ? grad(ctx, 0, y - h, 0, y, [0, '#fff3b8'], [0.55, '#ffc95a'], [1, '#ff9836']) : '#26306a'; ctx.fill(box);
  ctx.save(); ctx.clip(box);
  if (tulle) for (const k of [-1, 1]) b.flat(P.d(`M${x + k * w * 0.55} ${y - h} L${x} ${y - h} C${x + k * w * 0.1} ${y - h * 0.6} ${x + k * w * 0.32} ${y - h * 0.45} ${x + k * w * 0.36} ${y} L${x + k * w * 0.55} ${y} Z`), lit ? 'rgba(255, 252, 226, .5)' : 'rgba(150,165,230,.2)');
  ctx.restore();
  b.stroke(box, inkColor, ink * 2.4); b.stroke(box, frame, ink * 1.1);
  if (cross) { b.line(frame, ink * 0.9, x, y - h, x, y); b.line(frame, ink * 0.9, x - w / 2, y - h * 0.62, x + w / 2, y - h * 0.62); }
  if (snow) snowCap(b, [[x - w / 2 - 10, y + 7], [x + w / 2 + 10, y + 7]], ink * 2.2, { seed: x, ink: ink * 0.7, step: 24, inkColor });
}
function smokeAt(b, t, x, y, { n = 7, h = 330, r = 14, drift: dr = 90, a = 0.4, seed = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const k = (t * 0.16 + i / n + seed) % 1;
    const px = x + k * k * dr + Math.sin(k * 6 + t * 0.7 + i) * 9 * k * 2, py = y - k * h, q = r * (0.7 + k * 3.2);
    b.ctx.globalAlpha = a * Math.min(1, k * 7) * (1 - k);
    b.flat(P.oval(px, py, q, q * 0.86), '#cfd9ff'); b.flat(P.oval(px + q * 0.25, py - q * 0.2, q * 0.6, q * 0.5), '#ffffff');
  }
  b.ctx.globalAlpha = 1;
}
// String of bulbs: wire and lamps, each bulb breathes on its own
export function garland(b, t, x0, y0, x1, y1, sag, n, { seed = 0, r = 7, glow = 34, wire = true } = {}) {
  const at = (q) => ({ x: mix(x0, x1, q), y: mix(y0, y1, q) + 4 * q * (1 - q) * sag });
  if (wire) { const m = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + sag * 2 }; b.line(INKB, 4, x0, y0, m.x, m.y, x1, y1); }
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.5) / n), c = BULBS[(i + seed) % 5], on = 0.45 + 0.55 * ease(0.5 + 0.8 * Math.sin(t * 1.9 + (i + seed) * 1.26));
    b.glow(p.x, p.y + r, glow, c, 0.75 * on);
    b.flat(P.oval(p.x, p.y + r, r * 1.35, r * 1.6), INKB); b.flat(P.oval(p.x, p.y + r, r, r * 1.25), on > 0.6 ? lite(c, (on - 0.5) * 0.8) : dark(c, 0.35 - on * 0.3));
  }
}
function pole(b, x, y, h = 430) {
  b.solid(P.poly([[x - 11, y], [x - 7, y - h], [x + 7, y - h], [x + 11, y]]), '#6d4a3c', { ink: 5, inkColor: INKB });
  b.bar('#6d4a3c', 7, x - 46, y - h + 34, x + 46, y - h + 34);
  for (const k of [-38, 38]) b.solid(P.box(x + k - 5, y - h + 14, 10, 16, 3), '#cfe6e2', { ink: 3.5, shade: 0, inkColor: INKB });
  snowCap(b, [[x - 50, y - h + 26], [x + 50, y - h + 26]], 8, { ink: 3.5, step: 20, seed: x }); snowCap(b, [[x - 10, y - h], [x + 10, y - h]], 13, { ink: 3.5, step: 10 });
  drift(b, x, y + 6, 90, 22, x);
}
function fir(b, x, y, s = 1, { ink = 5, inkColor = INKB, body = '#23604f' } = {}) {
  b.at(x, y, 0, () => {
    b.solid(P.box(-10, -30, 20, 34), '#5a3b33', { ink, inkColor });
    for (let k = 0; k < 4; k++) {
      const w = 112 - k * 23, y0 = -20 - k * 62, y1 = y0 - 108;
      b.solid(P.d(`M0 ${y1} C${-w * 0.2} ${y1 + 50} ${-w * 0.6} ${y0 - 26} ${-w} ${y0} Q${-w * 0.72} ${y0 + 15} ${-w * 0.48} ${y0 + 2} Q${-w * 0.2} ${y0 + 20} 0 ${y0 + 5} Q${w * 0.22} ${y0 + 20} ${w * 0.48} ${y0 + 2} Q${w * 0.72} ${y0 + 15} ${w} ${y0} C${w * 0.6} ${y0 - 26} ${w * 0.2} ${y1 + 50} 0 ${y1} Z`), grad(b.ctx, 0, y1, 0, y0, [0, lite(body, 0.12)], [1, dark(body, 0.3)]), { ink, inkColor, shade: 1 });
      b.flat(P.d(`M0 ${y1 + 4} C${-w * 0.2} ${y1 + 50} ${-w * 0.6} ${y0 - 26} ${-w * 0.94} ${y0 - 3} Q${-w * 0.6} ${y0 - 14} ${-w * 0.42} ${y0 - 24} Q${-w * 0.26} ${y0 - 14} ${-w * 0.12} ${y0 - 42} Q${w * 0.06} ${y0 - 34} ${w * 0.14} ${y0 - 52} Q${w * 0.3} ${y0 - 34} ${w * 0.62} ${y0 - 24} C${w * 0.3} ${y0 - 50} ${w * 0.14} ${y1 + 50} 0 ${y1 + 4} Z`), SN);
    }
  }, s);
}
function willow(b, x, y, s = 1) {
  b.at(x, y, 0, () => {
    const B = '#5c4650';
    b.solid(P.d('M-52 6 C-30 -30 -40 -120 -46 -190 C-60 -230 -50 -262 -20 -268 C10 -282 50 -268 52 -236 C52 -200 34 -140 40 -70 C42 -30 54 -10 66 6 Z'), B, { ink: 6, inkColor: INKB, shade: 1.4, inside() { for (const q of [-22, -4, 16]) b.stroke(P.d(`M${q} -240 C${q - 12} -160 ${q + 10} -90 ${q - 6} 0`), '#40303f', 6); b.stroke(P.oval(4, -140, 11, 17), '#33263a', 6); } });
    for (let i = 0; i < 17; i++) {
      const q = i / 16 * 2 - 1, up = 170 + (1 - q * q) * 120 + rnd(i) * 30, ex = q * 235 + (rnd(i * 3) - 0.5) * 30, ey = -110 + rnd(i * 7) * 90;
      const p = P.d(`M${q * 34} -250 C${q * 80} ${-250 - up * 0.75} ${ex * 0.95} ${-260 - up * 0.45} ${ex} ${ey}`);
      b.stroke(p, INKB, 11); b.stroke(p, i % 2 ? '#7c6170' : B, 5);
      b.ctx.save(); b.ctx.translate(0, -4); b.ctx.setLineDash([34, 15, 60, 22]); b.ctx.lineDashOffset = i * 23; b.stroke(p, SN, 5); b.ctx.restore();
    }
    snowCap(b, [[-46, -254], [0, -276], [50, -248]], 20, { ink: 4.5, step: 24 });
    drift(b, 6, 12, 210, 40, 4);
  }, s);
}
// Wattle fence with jugs on the stakes
function tyn(b, x0, x1, y, { jugs = true, h = 104, seed = 1 } = {}) {
  const n = Math.round((x1 - x0) / 58), at = (i) => mix(x0, x1, i / n);
  for (let r = 0; r < 6; r++) {
    const yy = y - 14 - r * (h - 26) / 5.4, p = new Path2D(); p.moveTo(x0 - 8, yy);
    for (let i = 0; i < n; i++) { const a = at(i), c = at(i + 1); p.quadraticCurveTo((a + c) / 2, yy + ((i + r) % 2 ? 13 : -13), c, yy); }
    b.stroke(p, INKB, 17); b.stroke(p, r % 2 ? '#7d5a45' : '#93694d', 9); b.ctx.save(); b.ctx.translate(0, -2); b.stroke(p, 'rgba(210, 222, 255, .35)', 3); b.ctx.restore();
  }
  for (let i = 0; i <= n; i++) {
    const x = at(i), tall = (i + seed) % 3 === 0;
    b.bar('#6d4a3c', 9, x, y, x, y - h - (tall ? 26 : 8));
    if (jugs && tall && i % 2 === (seed % 2)) jug(b, x, y - h - 18, ['#b5553a', '#d99a4e', '#8e4a5e'][i % 3]);
    else snowCap(b, [[x - 9, y - h - (tall ? 32 : 14)], [x + 9, y - h - (tall ? 32 : 14)]], 12, { ink: 3.5, step: 9, seed: i });
  }
  snowCap(b, [[x0 - 6, y - h + 8], [x1 + 6, y - h + 8]], 15, { ink: 4, seed, step: 29, drip: 0.8 });
}
function jug(b, x, y, c) {
  b.at(x, y, 0, () => {
    b.stroke(P.d('M20 -46 C44 -46 42 -14 22 -18'), INKB, 13); b.stroke(P.d('M20 -46 C44 -46 42 -14 22 -18'), c, 6);
    b.solid(P.d('M-14 4 L-18 -8 C-36 -26 -30 -54 -12 -62 L-12 -68 H12 L12 -62 C30 -54 36 -26 18 -8 L14 4 Z'), c, { ink: 5, inkColor: INKB, inside() { b.line('#ffe6b8', 4, -34, -36, 34, -36); b.stroke(P.d('M-30 -24 q7 -9 14 0 t14 0 t14 0 t14 0'), '#ffe6b8', 3.5); } });
    snowCap(b, [[-15, -68], [15, -68]], 14, { ink: 4, step: 12, seed: x });
  });
}
// Well with a long sweep and a bucket
function well(b, x, y) {
  b.at(x, y, 0, () => {
    b.bar('#6d4a3c', 16, 150, 4, 158, -300); b.bar('#6d4a3c', 9, 158, -290, 134, -334); b.bar('#6d4a3c', 9, 158, -290, 186, -332);
    b.bar('#84604a', 11, 292, -178, -34, -430);
    b.solid(P.oval(286, -176, 26, 21), '#7f8bb0', { ink: 5, inkColor: INKB });
    snowCap(b, [[284, -192], [120, -318], [-32, -438]], 11, { ink: 3.5, step: 32, drip: 0.5 });
    b.line(INKB, 5, -34, -426, -34, -196);
    b.solid(P.poly([[-60, -198], [-8, -198], [-15, -148], [-53, -148]], 4), '#8da0bd', { ink: 5, inkColor: INKB, inside() { b.line('#5d6a92', 4, -62, -184, -4, -184); b.line('#5d6a92', 4, -62, -162, -4, -162); } }); b.stroke(P.d('M-58 -198 C-54 -226 -14 -226 -10 -198'), INKB, 4.5);
    for (let r = 0; r < 4; r++) { b.solid(P.box(-122, -34 - r * 30, 178, 30, 14), r % 2 ? '#7d5a45' : '#8f6a50', { ink: 5, inkColor: INKB, inside() { b.line('#5a3f36', 3.5, -90, -18 - r * 30, 30, -20 - r * 30); } }); for (const k of [-104, 38]) { b.solid(P.oval(k, -19 - r * 30, 13), '#c09668', { ink: 4.5, inkColor: INKB, shade: 0 }); b.stroke(P.oval(k, -19 - r * 30, 5), '#7d5a45', 3); } }
    snowCap(b, [[-128, -122], [62, -122]], 22, { ink: 4.5, seed: 5, step: 30 });
    drift(b, -30, 12, 300, 34, 7);
  });
}
function snowman(b, x, y, s = 1) {
  b.at(x, y, 0, () => {
    b.bar('#6d4a3c', 5, -44, -104, -98, -146); b.bar('#6d4a3c', 5, 44, -104, 96, -132);
    for (const [yy, r] of [[-42, 54], [-112, 42], [-170, 32]]) b.solid(P.oval(0, yy, r, r * 0.94), grad(b.ctx, 0, yy - r, 0, yy + r, [0, '#ffffff'], [1, SN2]), { ink: 5, inkColor: INKB, shade: 1 });
    b.solid(P.poly([[-26, -196], [26, -196], [18, -240], [-18, -240]], 4), '#7f8fb5', { ink: 5, inkColor: INKB }); b.solid(P.poly([[4, -172], [44, -164], [4, -160]], 3), '#ff8a3a', { ink: 4, inkColor: INKB });
    for (const k of [-10, 12]) b.flat(P.oval(k, -180, 4), INKB); b.stroke(P.line(-8, -152, 6, -146, 18, -154), INKB, 4);
    b.solid(P.d('M-34 -146 C-10 -132 14 -132 36 -146 L36 -132 C14 -118 -12 -118 -36 -132 Z'), '#e0a63c', { ink: 4.5, inkColor: INKB }); b.solid(P.box(12, -132, 18, 46, 4), '#e0a63c', { ink: 4.5, inkColor: INKB });
    for (const yy of [-108, -88]) b.flat(P.oval(6, yy, 4), INKB);
  }, s);
}

/* ---------- Houses ---------- */

// Whitewashed hut with a big thatched hip roof. (0, 0) is the middle of the wall on the ground.
function hata(b, { w = 760, h = 310, roof = 372, r0 = -230, r1 = 296, over = 88, windows = [], door = 56, seed = 1, ink = 6 } = {}) {
  const { ctx } = b, top = -h - roof, I = { ink, inkColor: INKB };
  // Wall with a blue foot and painted flowers
  b.solid(P.box(-w / 2, -h - 20, w, h + 24, 6), grad(ctx, -w / 2, 0, w / 2, 0, [0, '#c4d1f6'], [0.5, '#eaf0ff'], [1, '#aebdec']), {
    ...I, shade: 1.6, inside() {
      for (const [x, y, ww, hh] of windows) { const g = ctx.createRadialGradient(x, y - hh / 2, 20, x, y - hh / 2, 210); g.addColorStop(0, 'rgba(255, 196, 96, .75)'); g.addColorStop(1, 'rgba(255, 180, 90, 0)'); ctx.fillStyle = g; ctx.fillRect(x - 220, y - hh / 2 - 220, 440, 440); void ww; }
      b.flat(P.box(-w / 2, -50, w, 60), '#3f62b8'); b.line('#7fa0ec', 5, -w / 2, -52, w / 2, -52);
      for (let i = 0; i < 9; i++) b.stroke(P.d(`M${-w / 2 + i * 92} -44 q20 22 46 0 t46 0`), 'rgba(170, 196, 255, .35)', 4);
      b.flat(P.box(-w / 2, -h - 20, w, 66), 'rgba(18, 20, 84, .38)');
    },
  });
  for (const [x, y, ww, hh] of windows) {
    for (const k of [-1, 1]) {
      const sx = x + k * (ww / 2 + 33);
      b.solid(P.box(sx - 24, y - hh - 6, 48, hh + 14, 4), '#2f74c9', { ink: 5, inkColor: INKB, inside() { b.stroke(P.box(sx - 15, y - hh + 6, 30, hh - 10, 3), '#8fc0ff', 3.5); b.flat(P.blob([[sx, y - hh * 0.36], [sx - 12, y - hh * 0.52], [sx - 5, y - hh * 0.62], [sx, y - hh * 0.55], [sx + 5, y - hh * 0.62], [sx + 12, y - hh * 0.52]]), '#ffd97a'); } });
      flower(b, sx + k * 48, y - hh * 0.32, 0.9);
    }
    b.solid(P.d(`M${x - ww / 2 - 14} ${y - hh - 2} L${x} ${y - hh - 40} L${x + ww / 2 + 14} ${y - hh - 2} Z`), '#2f74c9', { ink: 5, inkColor: INKB, inside() { b.flat(P.oval(x, y - hh - 14, 7), '#ffd97a'); } });
    pane(b, x, y, ww, hh);
  }
  if (door != null) {
    b.solid(P.box(door - 62, -236, 124, 240, 5), '#dfe7fb', I);
    b.solid(P.box(door - 50, -224, 100, 228, 4), '#2c7a68', { ink: 5, inkColor: INKB, inside() { for (const q of [-25, 0, 25]) b.line('#1b5448', 4, door + q, -230, door + q, 6); b.line('#4fb39a', 4, door - 44, -120, door + 44, -120); } });
    pane(b, door, -142, 44, 56, { ink: 4, snow: false, tulle: false }); b.solid(P.oval(door + 34, -92, 7), '#ffd257', { ink: 4, inkColor: INKB, shade: 0 });
    // Christmas wreath
    const ring = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = i % 2 ? 27 : 22; ring.push([door + Math.cos(a) * r, -92 + Math.sin(a) * r]); }
    void ring;
    b.solid(P.box(door - 84, -8, 168, 22, 5), '#8292c4', { ink: 5, inkColor: INKB }); snowCap(b, [[door - 84, -8], [door - 56, -8]], 10, { ink: 3.5, step: 14 }); snowCap(b, [[door + 56, -8], [door + 84, -8]], 10, { ink: 3.5, step: 14 });
  }
  // Thatch: heavy layers with an uneven edge
  const L = -w / 2 - over, R = w / 2 + over, eave = -h + 26, pts = [], teeth = Math.round((R - L) / 40);
  const p = new Path2D(); p.moveTo(r0, top);
  p.lineTo(r1, top); p.bezierCurveTo(r1 + (R - r1) * 0.34, top + roof * 0.42, r1 + (R - r1) * 0.72, top + roof * 0.84, R, eave - 12);
  for (let i = 0; i <= teeth; i++) { const x = mix(R, L, i / teeth), y = eave + 14 + Math.sin(i * 2.3 + seed) * 5; pts.push([x, y]); if (i) { const [px, py] = pts[i - 1]; p.quadraticCurveTo((x + px) / 2, Math.max(y, py) + 13, x, y); } else p.quadraticCurveTo(R + 8, eave + 4, x, y); }
  p.bezierCurveTo(r0 + (L - r0) * 0.72, top + roof * 0.84, r0 + (L - r0) * 0.34, top + roof * 0.42, r0, top); p.closePath();
  b.solid(p, grad(ctx, 0, top, 0, eave, [0, '#c09a62'], [0.55, '#93704e'], [1, '#6a4c46']), {
    ink: ink + 1, inkColor: INKB, shade: 2,
    inside() {
      for (let i = 0; i < 420; i++) {
        const v = rnd(i * 7 + seed), y = mix(top, eave + 10, v), k = v ** 1.15, x = mix(mix(r0, L, k), mix(r1, R, k), rnd(i * 3 + seed)), lean = (x - (r0 + r1) / 2) / (R - L) * 1.5;
        b.line(i % 3 ? 'rgba(66, 40, 52, .5)' : 'rgba(255, 224, 160, .42)', 3.5, x, y, x + lean * 34, y + 30 + rnd(i) * 22);
      }
      for (const v of [0.36, 0.64, 0.88]) { const y = mix(top, eave, v); b.stroke(P.d(`M${L} ${y + 26} C${L / 2} ${y - 6} ${R / 2} ${y - 6} ${R} ${y + 26}`), 'rgba(52, 28, 50, .45)', 11); }
    },
  });
  // Snow: thick blanket on the top half, patches lower
  const mid = top + roof * 0.5, q = 0.46, xl = mix(r0, L, q) + 20, xr = mix(r1, R, q) - 20, s = new Path2D();
  s.moveTo(r0 - 14, top + 4); s.bezierCurveTo(r0 - 6, top - 32, r0 + 40, top - 30, r0 + 90, top - 27);
  s.bezierCurveTo((r0 + r1) / 2, top - 38, r1 - 120, top - 20, r1 - 40, top - 28); s.bezierCurveTo(r1 + 6, top - 32, r1 + 20, top - 8, r1 + 24, top + 10);
  s.bezierCurveTo(r1 + 40, top + roof * 0.2, xr, mid - 50, xr + 6, mid);
  // Soft waves on the lower edge: a smooth line through the middles of low and high points
  const m = 15, wave = Array.from({ length: m + 1 }, (_, i) => [mix(xr + 4, xl - 4, i / m), mid + (i % 2 ? 44 + 40 * rnd(i + seed) : -4 - 22 * rnd(i * 3 + seed))]);
  for (let i = 0; i < m; i++) s.quadraticCurveTo(wave[i][0], wave[i][1], (wave[i][0] + wave[i + 1][0]) / 2, (wave[i][1] + wave[i + 1][1]) / 2);
  s.lineTo(xl, mid);
  s.bezierCurveTo(xl, mid - 50, r0 - 34, top + roof * 0.2, r0 - 14, top + 4); s.closePath();
  b.solid(s, grad(ctx, 0, top - 30, 0, mid + 50, [0, '#ffffff'], [0.5, '#dfe8ff'], [1, '#9fb1ea']), { ink: 5, inkColor: INKB, shade: 1.5, inside() {
    for (const [x, y, l] of [[-150, 60, 120], [40, 96, 160], [180, 50, 90], [-60, 150, 90]]) b.stroke(P.d(`M${x} ${top + y} q${l / 2} 16 ${l} 2`), 'rgba(110, 130, 205, .35)', 6);
  } });
  snowCap(b, [[L + 16, eave - 12], [L * 0.62, eave - 46], [-60, eave - 56]], 20, { seed: seed + 3, ink: 4.5 });
  snowCap(b, [[130, eave - 54], [R * 0.64, eave - 46], [R - 14, eave - 10]], 20, { seed: seed + 7, ink: 4.5 });
  // Icicles
  for (let i = 0; i < 16; i++) { const x = mix(L + 40, R - 40, rnd(i * 5 + seed)), l = 18 + rnd(i) * 30; b.solid(P.poly([[x - 6, eave + 18], [x + 6, eave + 18], [x + 1, eave + 18 + l]]), '#d5eaff', { ink: 3, inkColor: INKB, shade: 0 }); }
}
// Warm light lying on snow or walls: colours it instead of burning it white
function pool(b, x, y, rx, ry, a = 0.5) {
  b.at(x, y, 0, () => { const g = b.ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(255, 176, 92, ${a})`); g.addColorStop(0.45, `rgba(255, 160, 96, ${a * 0.5})`); g.addColorStop(1, 'rgba(255, 150, 100, 0)'); b.ctx.fillStyle = g; b.ctx.fillRect(-rx, -rx, rx * 2, rx * 2); }, 1, ry / rx);
}
// Evening tint over everything already painted on a layer
function dusk(ctx, a, x, y, w, h) { ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(34, 36, 124, ${a})`; ctx.fillRect(x, y, w, h); ctx.restore(); }
// Glass that shines again after the evening tint: [x, y of the lower edge, w, h]
function relight(b, list, a = 0.3) { const { ctx } = b; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [x, y, w, h] of list) { ctx.fillStyle = grad(ctx, 0, y - h, 0, y, [0, `rgba(255, 214, 120, ${a})`], [1, `rgba(255, 140, 40, ${a})`]); ctx.fillRect(x - w / 2, y - h, w, h); } ctx.restore(); }
function flower(b, x, y, s = 1) {
  b.at(x, y, 0, () => {
    b.stroke(P.d('M0 60 C-6 30 4 20 0 0 M-1 40 C-16 36 -22 24 -22 14 M0 48 C14 44 22 32 22 22'), '#2c8a5e', 4.5);
    for (let i = 0; i < 6; i++) b.at(0, -6, i / 6 * TAU, () => b.flat(P.oval(0, -10, 5, 9), '#e0303a')); b.flat(P.oval(0, -6, 5), '#ffd257');
    b.flat(P.oval(-22, 10, 6, 8), '#ff8a3a'); b.flat(P.oval(22, 18, 6, 8), '#ff8a3a');
  }, s);
}
// Gable house with a tiled roof. (0, 0) is the middle of the front wall
function cottage(b, { tile = '#c2503f', wall = '#f0d9c0', seed = 1 } = {}) {
  const { ctx } = b, I = { ink: 6, inkColor: INKB };
  // Side wing under the roof slope
  b.solid(P.box(170, -218, 270, 222, 4), dark(wall, 0.24), { ...I, inside() { b.flat(P.box(170, -218, 270, 46), 'rgba(18,20,84,.35)'); b.flat(P.box(170, -26, 270, 30), '#5d6594'); } });
  pane(b, 306, -62, 120, 96);
  b.solid(P.box(286, -560, 62, 160, 4), '#a8584c', { ...I, inside() { for (let y = -550; y < -400; y += 22) b.line('#7c3c40', 4, 280, y, 360, y); } }); snowCap(b, [[280, -560], [354, -560]], 20, { ink: 4.5, step: 24 });
  b.solid(P.poly([[0, -520], [320, -478], [492, -196], [206, -196]], 5), tile, { ...I, ink: 7, shade: 1.5, inside() {
    for (let r = 0; r < 11; r++) { const y = -520 + r * 32; for (let i = 0; i < 14; i++) { const x = -20 + i * 38 + (r % 2) * 19 + r * 8; b.stroke(P.d(`M${x} ${y} q19 26 38 0`), dark(tile, 0.38), 5); } }
  } });
  snowCap(b, [[10, -516], [318, -474]], 34, { seed, drip: 2.2 }); snowCap(b, [[214, -204], [486, -204]], 20, { seed: 4 });
  // Front
  b.solid(P.poly([[-190, 4], [-190, -236], [0, -506], [190, -236], [190, 4]]), grad(ctx, -190, 0, 190, 0, [0, dark(wall, 0.1)], [0.5, wall], [1, dark(wall, 0.18)]), { ...I, inside() {
    const g = ctx.createRadialGradient(0, -110, 20, 0, -110, 220); g.addColorStop(0, 'rgba(255, 190, 90, .6)'); g.addColorStop(1, 'rgba(255, 180, 90, 0)'); ctx.fillStyle = g; ctx.fillRect(-200, -340, 400, 350);
    b.flat(P.box(-200, -28, 400, 40), '#6d74a4'); for (let i = 0; i < 9; i++) b.line('#4d5488', 4, -190 + i * 48, -28, -190 + i * 48, 6);
  } });
  for (const [x0, x1, y0, y1] of [[-190, 190, -238, -238], [-96, 96, -372, -372]]) b.bar('#7d4f42', 9, x0, y0, x1, y1);
  b.bar('#7d4f42', 9, 0, -500, 0, -440);
  b.solid(P.oval(0, -318, 38), '#ffd06a', { ink: 11, inkColor: INKB, shade: 0 }); b.stroke(P.oval(0, -318, 38), '#fff', 5); b.line('#fff', 5, -36, -318, 36, -318); b.line('#fff', 5, 0, -354, 0, -282);
  pane(b, -92, -66, 104, 116); b.solid(P.box(24, -200, 118, 204, 4), '#8d3b3f', { ...I, inside() { for (const [x, y] of [[36, -186], [88, -186], [36, -98], [88, -98]]) b.stroke(P.box(x, y, 42, 74, 3), '#c4605a', 4); } }); b.flat(P.oval(130, -96, 6), '#ffd257');
  const ring = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 30 : 25; ring.push([83 + Math.cos(a) * r, -140 + Math.sin(a) * r]); }
  b.solid(P.tufts(ring, 0.3), '#2c9a58', { ink: 4.5, inkColor: INKB }); b.solid(P.oval(83, -140, 11), '#8d3b3f', { ink: 4, inkColor: INKB, shade: 0 }); b.solid(P.oval(83, -112, 8), '#e4262f', { ink: 3.5, inkColor: INKB, shade: 0 });
  for (const k of [-1, 1]) b.bar('#7d4f42', 18, 0, -534, k * 232, -206);
  snowCap(b, [[-236, -214], [0, -546], [236, -214]], 27, { seed: 9, drip: 0.9 });
}
// Glass house: a dark timber box and a white box on top, warm light inside
function modern(b) {
  const { ctx } = b, I = { ink: 6, inkColor: INKB };
  const glass = (x, y, w, h, n) => {
    const box = P.box(x, y, w, h, 3);
    ctx.fillStyle = grad(ctx, 0, y, 0, y + h, [0, '#fff0b4'], [0.5, '#ffcb64'], [1, '#f39a45']); ctx.fill(box);
    return (fn) => { ctx.save(); ctx.clip(box); fn?.(); ctx.fillStyle = 'rgba(255,255,255,.28)'; for (const q of [0.12, 0.6]) ctx.fill(P.poly([[x + w * q, y + h], [x + w * q + h * 0.5, y], [x + w * q + h * 0.5 + 26, y], [x + w * q + 26, y + h]])); ctx.restore(); for (let i = 0; i <= n; i++) b.line(INKB, 7, x + w * i / n, y, x + w * i / n, y + h); b.stroke(box, INKB, 8); };
  };
  b.solid(P.box(-330, -236, 660, 240, 4), '#5a3f4a', { ...I, inside() { for (let x = -322; x < 330; x += 22) b.line('#432f3e', 4, x, -236, x, 6); } });
  glass(-250, -200, 420, 196, 4)(() => {
    // Sofa, lamp, tree behind the glass
    b.flat(P.box(-214, -74, 150, 60, 12), '#b8544a'); b.flat(P.box(-226, -96, 170, 44, 14), '#cf6a58');
    b.line('#6b3b2a', 6, -30, -10, -30, -140); b.flat(P.poly([[-58, -132], [-2, -132], [-16, -172], [-44, -172]]), '#fff9dd');
    for (let k = 0; k < 3; k++) b.flat(P.poly([[90, -188 + k * 38], [90 - 34 - k * 16, -120 + k * 48], [90 + 34 + k * 16, -120 + k * 48]]), '#2c8a5e');
    for (let i = 0; i < 12; i++) b.flat(P.oval(62 + rnd(i) * 56, -140 + rnd(i * 3) * 110, 5), BULBS[i % 5]);
  });
  b.solid(P.box(200, -192, 96, 196, 3), '#2f8f86', { ...I }); b.line('#ffd257', 6, 220, -110, 220, -70);
  b.solid(P.box(-380, -262, 760, 30, 4), '#dfe6fb', I); b.line('#ffd68a', 6, -366, -230, 366, -230);
  b.solid(P.box(-120, -470, 440, 212, 4), grad(ctx, -120, 0, 320, 0, [0, '#e8eeff'], [1, '#a9b6e6']), I);
  glass(-86, -436, 250, 150, 2)(() => { b.flat(P.box(-70, -330, 130, 50, 10), '#8f6bc2'); b.flat(P.oval(110, -390, 26), '#fffbe2'); b.line('#6b3b2a', 4, 110, -440, 110, -410); });
  b.solid(P.box(206, -420, 76, 116, 3), '#ffcf70', { ...I, shade: 0 }); b.line(INKB, 5, 206, -362, 282, -362);
  b.solid(P.box(-150, -496, 500, 30, 4), '#4a4668', I);
  // Glass balcony
  ctx.save(); ctx.globalAlpha = 0.45; b.flat(P.box(-370, -330, 240, 70), '#bfe6ff'); ctx.restore(); b.stroke(P.box(-370, -330, 240, 70), INKB, 5); b.line('#ffffff', 3, -350, -276, -310, -322);
  fir(b, -300, -262, 0.42);
  snowCap(b, [[-154, -496], [354, -496]], 40, { seed: 3, drip: 0.8 }); snowCap(b, [[-384, -262], [-124, -262]], 20, { seed: 6, drip: 0.9 }); snowCap(b, [[324, -262], [384, -262]], 24, { seed: 8, step: 28 });
  drift(b, -330, 10, 240, 52, 3, 5); drift(b, 340, 10, 230, 44, 5, 5);
}

/* ---------- Far and middle planes ---------- */

function hillPath(at, x0, x1, low) { const p = new Path2D(); p.moveTo(x0, low); for (let x = x0; x <= x1; x += 30) p.lineTo(x, at(x)); p.lineTo(x1, low); p.closePath(); return p; }
function tinyHouse(b, x, y, s, { roof = '#8a5a58', wall = '#b9c5f0', lit = true, seed = 1, gable = false, ink = 4, inkColor = INKF } = {}) {
  b.at(x, y, 0, () => {
    const o = { ink, inkColor, shade: 0.8 };
    if (gable) {
      b.solid(P.poly([[-70, 4], [-70, -84], [0, -170], [70, -84], [70, 4]]), wall, o); pane(b, 0, -26, 50, 48, { lit, ink: 3.4, inkColor }); b.solid(P.oval(0, -108, 13), lit ? '#ffd06a' : '#3a4488', { ink: 4, inkColor, shade: 0 });
      snowCap(b, [[-90, -72], [0, -182], [90, -72]], 15, { ink, step: 22, seed, inkColor });
    } else {
      b.solid(P.box(54, -196, 26, 70), '#8f6a80', o); snowCap(b, [[50, -196], [84, -196]], 10, { ink, step: 14, inkColor });
      b.solid(P.box(-110, -88, 220, 92), wall, { ...o, inside() { b.flat(P.box(-110, -92, 220, 26), 'rgba(24,28,100,.32)'); b.flat(P.box(-110, -14, 220, 20), '#5570c4'); } });
      pane(b, -56, -24, 46, 44, { lit, ink: 3.4, inkColor }); pane(b, 56, -24, 46, 44, { lit: lit && seed % 3 !== 0, ink: 3.4, inkColor }); b.solid(P.box(-15, -66, 32, 70), '#4c7f8a', o);
      b.solid(P.poly([[-140, -76], [-84, -172], [84, -172], [140, -76]], 6), roof, o);
      b.solid(P.d('M-90 -170 C-60 -190 60 -188 90 -170 L118 -120 Q96 -104 74 -118 Q50 -98 24 -114 Q-2 -96 -30 -114 Q-54 -98 -80 -116 Q-104 -106 -118 -122 Z'), grad(b.ctx, 0, -190, 0, -100, [0, '#ffffff'], [1, '#a9baf0']), { ink, inkColor, shade: 0 });
    }
  }, s);
}
// White church with three pear-shaped domes
function church(b, x, y, s = 1) {
  const { ctx } = b, o = { ink: 4, inkColor: INKF, shade: 1 };
  b.at(x, y, 0, () => {
    const dome = (dx, dy, k) => b.at(dx, dy, 0, () => {
      b.solid(P.box(-26, -46, 52, 50), '#dbe3ff', o); b.flat(P.box(-5, -36, 10, 24, 5), '#ffcf6b');
      b.solid(P.d('M-36 -44 C-60 -66 -50 -100 -26 -110 C-12 -116 -8 -126 -8 -140 L8 -140 C8 -126 12 -116 26 -110 C50 -100 60 -66 36 -44 Z'), grad(ctx, -44, 0, 44, 0, [0, '#2d7f94'], [0.4, '#58c3c4'], [1, '#235c86']), o);
      b.solid(P.oval(0, -146, 11, 10), '#ffd257', { ...o, shade: 0 });
      for (const l of [[0, -154, 0, -200], [-15, -182, 15, -182], [-9, -169, 9, -166]]) { b.line(INKF, 9, ...l); b.line('#ffd97a', 4.5, ...l); }
      b.stroke(P.d('M-34 -92 C-24 -108 -10 -110 -4 -122'), 'rgba(255,255,255,.85)', 7);
    }, k);
    b.solid(P.box(-138, -112, 276, 116), '#c3cff7', { ...o, inside() { b.flat(P.box(-138, -112, 276, 20), 'rgba(24,28,100,.25)'); } });
    b.solid(P.box(-58, -186, 116, 190), '#dfe7ff', o);
    for (const dx of [-98, 98]) { b.solid(P.poly([[dx - 48, -108], [dx, -140], [dx + 48, -108]]), '#5b78c8', o); dome(dx, -132, 0.72); snowCap(b, [[dx - 48, -110], [dx - 20, -128]], 9, { ink: 3, step: 14, inkColor: INKF }); snowCap(b, [[dx + 20, -128], [dx + 48, -110]], 9, { ink: 3, step: 14, inkColor: INKF }); }
    b.solid(P.poly([[-70, -182], [0, -226], [70, -182]]), '#5b78c8', o); dome(0, -210, 1.06); snowCap(b, [[-70, -184], [-26, -210]], 10, { ink: 3, step: 16, inkColor: INKF }); snowCap(b, [[26, -210], [70, -184]], 10, { ink: 3, step: 16, inkColor: INKF });
    for (const dx of [-98, 98]) b.solid(P.box(dx - 13, -80, 26, 48, 13), '#ffc75e', { ...o, shade: 0 });
    b.solid(P.box(-20, -72, 40, 76, 20), '#c9793f', { ...o, shade: 0 }); b.solid(P.oval(0, -124, 17), '#ffc75e', { ...o, shade: 0 });
  }, s);
}
function pines(b, at, x0, x1, step, s, color, seed) {
  for (let x = x0, i = 0; x < x1; x += step * (0.5 + rnd(i + seed)), i++) {
    const y = at(x) + 8, k = s * (0.6 + rnd(i * 3 + seed) * 0.8);
    for (let j = 0; j < 3; j++) { b.flat(P.poly([[x - (30 - j * 7) * k, y - j * 25 * k], [x, y - (54 + j * 26) * k], [x + (30 - j * 7) * k, y - j * 25 * k]]), color); b.flat(P.poly([[x - 13 * k, y - (32 + j * 26) * k], [x, y - (55 + j * 26) * k], [x + 9 * k, y - (40 + j * 26) * k], [x, y - (36 + j * 26) * k]]), 'rgba(226, 236, 255, .8)'); }
  }
}
const farA = (x) => 868 + Math.sin(x * 0.0046 + 1) * 58 + Math.sin(x * 0.012) * 18;
const farB = (x) => 984 + Math.sin(x * 0.0056 + 3.6) * 34;
function farStill(ctx) {
  const b = brush(ctx, FL);
  pines(b, farA, -640, 1300, 34, 0.8, '#39479a', 3);
  b.flat(hillPath(farA, -700, 1360, 2300), grad(ctx, 0, 800, 0, 1150, [0, '#a9b9f2'], [1, '#6a74c6'])); b.stroke(P.d(`M-700 ${farA(-700)} ` + Array.from({ length: 69 }, (_, i) => `L${-700 + i * 30} ${farA(-700 + i * 30) + 2}`).join(' ')), 'rgba(255,255,255,.6)', 5);
  pines(b, farB, -640, 1300, 90, 0.95, '#34418f', 8);
  b.flat(hillPath(farB, -700, 1360, 2300), grad(ctx, 0, 940, 0, 1300, [0, '#c2cffb'], [1, '#7a86d4']));
  church(b, 545, farB(545) + 10, 1.12);
  [[-420, 0.62, 1], [-250, 0.7, 0], [-60, 0.6, 1], [90, 0.72, 0], [270, 0.66, 1], [390, 0.56, 0], [730, 0.62, 0], [860, 0.7, 1], [1010, 0.6, 0]].forEach(([x, s, g], i) => tinyHouse(b, x, farB(x) + 22 + (i % 3) * 14, s, { gable: !!g, roof: i % 2 ? '#a5586a' : '#9a7a6c', seed: i }));
  for (const [x, y] of [[-420, 0], [-250, 0], [-60, 0], [90, 0], [270, 0], [545, -30], [730, 0], [860, 0]]) b.glow(x, farB(x) + y, 130, '#ffb052', 0.34);
}
const midA = (x) => 1118 - 118 * Math.exp(-(((x - 1300) / 170) ** 2)) + Math.sin(x * 0.0043 + 0.6) * 42 + Math.sin(x * 0.013) * 12;
const MID = [[-330, 1.15, 0], [-30, 1.2, 1], [230, 1.1, 0], [560, 1.25, 1], [800, 1.05, 0], [1040, 1.2, 1], [1690, 1.1, 1], [1960, 1.2, 0]];
export const NEIGHBOUR = { x: 1306, s: 1.22 };
function midStill(ctx) {
  const b = brush(ctx, FL), O = { ink: 4.5, inkColor: '#1f2660' };
  for (const [x, s] of [[-180, 1], [110, 0.8], [410, 1.05], [690, 0.8], [905, 0.9], [1180, 0.95], [1500, 1.05], [1820, 0.9]]) fir(b, x, midA(x) + 6, s, { ...O, body: '#2b5a68' });
  b.flat(hillPath(midA, -700, 2300, 2300), grad(ctx, 0, 1060, 0, 1500, [0, '#d8e3ff'], [1, '#8d9ae0'])); b.stroke(P.d(`M-700 ${midA(-700)} ` + Array.from({ length: 100 }, (_, i) => `L${-700 + i * 30} ${midA(-700 + i * 30) + 3}`).join(' ')), 'rgba(255,255,255,.75)', 6);
  MID.forEach(([x, s, g], i) => { const y = midA(x) + 30 + (i % 2) * 24; tinyHouse(b, x, y, s, { gable: !!g, roof: ['#b04f4a', '#a07a58', '#7f5f8c'][i % 3], wall: i % 4 === 1 ? '#e2c9b8' : '#c9d5fb', seed: i + 1, ink: 4.2, inkColor: '#1f2660' }); b.glow(x, y - 30, 190, '#ffb052', 0.4); });
  for (let i = 0; i < 26; i++) { const x = -640 + i * 110 + rnd(i) * 50, y = midA(x) + 90 + rnd(i * 3) * 120; b.stroke(P.d(`M${x} ${y} q40 -16 90 2`), 'rgba(110, 126, 214, .4)', 7); }
}

/* ---------- Near street ---------- */

const ground = (x) => 1494 + 9 * Math.sin(x * 0.004) + 5 * Math.sin(x * 0.011);
const POLES = [[-140, 1518], [470, 1526], [1180, 1520], [1770, 1524], [2430, 1520], [3560, 1522]];
function nearStill(ctx) {
  const b = brush(ctx, NL);
  fir(b, -330, 1500, 1.5); fir(b, 1330, 1494, 1.15); fir(b, 2300, 1496, 1.35); fir(b, 2520, 1492, 1.1); fir(b, 3560, 1492, 1.45);
  b.flat(hillPath((x) => ground(x) - 14, -500, 3900, 2600), grad(ctx, 0, 1480, 0, 2200, [0, '#e4ecff'], [0.3, '#bccafa'], [1, '#7d8adb']));
  b.at(130, 1492, 0, () => modern(b), 0.98);
  b.at(1560, 1496, 0, () => cottage(b, {}), 0.98);
  b.at(2090, 1494, 0, () => hata(b, { w: 420, h: 210, roof: 250, r0: -120, r1: 130, over: 56, seed: 5, door: 30, windows: [[-104, -66, 78, 84], [140, -66, 70, 84]] }), 0.86);
  willow(b, 1010, 1512, 1.12); 
  tyn(b, 560, 960, 1560, { seed: 1 }); tyn(b, 1880, 2330, 1556, { seed: 2 });
  well(b, 730, 1640); snowman(b, 1860, 1612, 0.95);
  for (const [x, y] of POLES) pole(b, x, y);
  // The road: packed snow, ruts and banks
  b.flat(P.d('M-500 1668 C400 1650 1200 1684 2000 1664 S3200 1680 3900 1664 V1840 C3000 1824 2200 1850 1300 1830 S200 1846 -500 1826 Z'), grad(ctx, 0, 1660, 0, 1840, [0, '#8f9ee2'], [1, '#7482cf']));
  for (const y of [1700, 1722, 1764, 1790]) { b.stroke(P.d(`M-500 ${y} C500 ${y - 12} 1400 ${y + 14} 2200 ${y - 4} S3400 ${y + 8} 3900 ${y}`), 'rgba(76, 88, 176, .55)', 8); b.stroke(P.d(`M-500 ${y + 7} C500 ${y - 5} 1400 ${y + 21} 2200 ${y + 3} S3400 ${y + 15} 3900 ${y + 7}`), 'rgba(236, 243, 255, .5)', 4); }
  for (let i = 0; i < 30; i++) { drift(b, -440 + i * 150 + rnd(i) * 60, 1674 + rnd(i * 3) * 8, 210 + rnd(i * 5) * 90, 22 + rnd(i * 7) * 22, i); }
  for (let i = 0; i < 22; i++) { drift(b, -440 + i * 210 + rnd(i * 9) * 60, 1870 + rnd(i * 3) * 20, 330 + rnd(i * 5) * 120, 46 + rnd(i * 7) * 30, i + 40); }
  b.flat(P.box(-500, 1862, 4400, 700), grad(ctx, 0, 1850, 0, 2300, [0, '#d3defd'], [1, '#7f8cdc']));
  for (let i = 0; i < 46; i++) { const x = -440 + rnd(i) * 4200, y = 1910 + rnd(i * 3) * 240; b.stroke(P.d(`M${x} ${y} q50 -20 110 3`), 'rgba(98, 112, 204, .4)', 7); }
  dusk(ctx, 0.15, -500, 0, 4500, 2700);
  relight(b, [[90, 1488, 412, 192], [168, 1212, 245, 147], [1470, 1431, 102, 114], [1860, 1435, 118, 94], [2001, 1437, 67, 72], [2210, 1437, 60, 72]]);
  for (const [x, y, rx, ry, a] of [[80, 1560, 470, 100, 0.75], [1470, 1558, 240, 60, 0.7], [1860, 1540, 180, 46, 0.6], [2030, 1552, 280, 60, 0.7], [60, 1390, 330, 170, 0.35], [150, 1100, 260, 150, 0.3], [1480, 1390, 170, 130, 0.35], [1860, 1400, 130, 100, 0.35], [2090, 1410, 230, 110, 0.35]]) pool(b, x, y, rx, ry, a);
  for (let i = 0; i < 90; i++) { const x = -440 + rnd(i * 5) * 4200, y = 1530 + rnd(i * 11) * 560; b.flat(P.oval(x, y, 2.6), 'rgba(255,255,255,.95)'); }
}
const HB = HOME.base;
function homeStill(ctx) {
  const b = brush(ctx, NL);
  b.at(HOME.x, HB, 0, () => {
    hata(b, { w: 760, h: 314, roof: HB - 314 - HOME.ridge, r0: -240, r1: 330, seed: 2, door: 70, windows: [[-196, -86, 128, 134], [250, -86, 128, 134]] });
  });
  dusk(ctx, 0.1, 2300, 0, 1500, 2000);
  relight(b, [[2804, 1406, 128, 134], [3250, 1406, 128, 134], [3070, 1350, 44, 56]]);
  for (const [x, r] of [[2804, 300], [3070, 220], [3250, 300]]) { pool(b, x, 1530, r, r * 0.24, 0.8); pool(b, x, 1345, r * 0.8, 170, 0.34); }
  kennel(b, 2664, 1506);
}
function kennel(b, x, y) {
  b.at(x, y, 0, () => {
    b.solid(P.box(-62, -92, 124, 96, 4), '#9a6a4c', { ink: 5, inkColor: INKB, inside() { for (const q of [-68, -46, -24]) b.line('#70493c', 4, -64, q, 64, q); } });
    b.solid(P.d('M-26 4 V-34 C-26 -68 26 -68 26 -34 V4 Z'), '#1b1838', { ink: 5, inkColor: INKB, shade: 0 });
    b.bar('#c2503f', 12, -80, -84, 0, -140); b.bar('#c2503f', 12, 80, -84, 0, -140); snowCap(b, [[-86, -90], [0, -150], [86, -90]], 16, { ink: 4.5, step: 26, seed: 4 });
    drift(b, -64, 10, 100, 28, 2); drift(b, 74, 10, 110, 24, 6);
  });
}
function yardStill(ctx) {
  const b = brush(ctx, NL);
  tyn(b, 2570, 3010, 1600, { seed: 3, h: 112 }); tyn(b, 3164, 3500, 1600, { seed: 2, h: 112 });
  // Gate posts with a lantern
  for (const x of [3022, 3152]) { b.solid(P.box(x - 13, 1444, 26, 164, 4), '#7d5a45', { ink: 5, inkColor: INKB }); snowCap(b, [[x - 16, 1444], [x + 16, 1444]], 17, { ink: 4, step: 15 }); }
  b.solid(P.box(3036, 1500, 104, 96, 5), '#93694d', { ink: 5, inkColor: INKB, inside() { for (const q of [3062, 3088, 3114]) b.line('#5f4438', 5, q, 1496, q, 1600); b.line('#5f4438', 7, 3036, 1592, 3140, 1506); } }); snowCap(b, [[3036, 1500], [3140, 1500]], 13, { ink: 4, step: 26 });
  dusk(ctx, 0.16, 2300, 0, 1500, 2000);
  for (let i = 0; i < 9; i++) drift(b, 2560 + i * 118, 1622, 210, 26 + rnd(i) * 16, i + 9);
}
// Wooden board with the name, hangs on the fence
function sign(b, t, name) {
  const { x, y } = HOME.sign;
  b.at(x, y, Math.sin(t * 1.3) * 0.008, () => {
    b.glow(0, 0, 330, '#ffc46b', 0.42, 170);
    b.solid(P.box(-206, -62, 412, 124, 12), grad(b.ctx, 0, -62, 0, 62, [0, '#a86b3f'], [1, '#7b4a33']), { ink: 7, inkColor: INKB, inside() { for (const q of [-22, 20]) b.line('rgba(60, 28, 30, .5)', 4, -206, q, 206, q + 3); b.stroke(P.box(-192, -48, 384, 96, 8), '#ffd98a', 4.5); } });
    for (const k of [-1, 1]) for (const q of [-1, 1]) b.flat(P.oval(k * 180, q * 36, 5), INKB);
    label(b.ctx, name, 2, 9, { size: 92, max: 338, font: 'Caveat, cursive', color: 'rgba(50, 20, 20, .6)', min: 20 });
    label(b.ctx, name, 0, 5, { size: 92, max: 338, font: 'Caveat, cursive', color: '#fff6da', min: 20 });
    snowCap(b, [[-208, -60], [208, -60]], 21, { seed: 12, ink: 5, step: 38 });
  });
}

/* ---------- Dog ---------- */

// (0, 0) under his feet, looks right-up. bark 0..1 opens the mouth and lifts him
export function dog(b, t, { bark = 0, s = 1 } = {}) {
  b.at(0, -bark * 16, -bark * 0.08, () => {
    const F = '#c98a4e', D = '#8a5638', o = { ink: 5, inkColor: INKB }, tail = Math.sin(t * (bark ? 20 : 6)) * 10;
    b.stroke(P.d(`M-40 -46 C-70 -56 ${-74 + tail} -84 ${-56 + tail} -94`), INKB, 22); b.stroke(P.d(`M-40 -46 C-70 -56 ${-74 + tail} -84 ${-56 + tail} -94`), F, 12);
    for (const [x, c] of [[-28, D], [30, D], [-40, F], [18, F]]) { b.stroke(P.line(x, -34, x + 2, -4), INKB, 23); b.stroke(P.line(x, -34, x + 2, -4), c, 12); }
    b.solid(P.blob([[-54, -36], [-46, -68], [10, -74], [42, -62], [40, -28], [-20, -22], [-48, -22]]), F, o);
    b.at(40, -84, -0.28 - bark * 0.3, () => {
      b.solid(P.blob([[-32, -10], [-24, -34], [8, -38], [30, -22], [30, 8], [4, 24], [-26, 18]]), F, o);
      b.solid(P.d(`M14 -10 L58 -10 C66 -6 64 6 54 8 L16 10 Z`), '#f4dcb8', o); if (bark > 0.05) b.solid(P.d(`M16 ${10} L48 ${9 + bark * 6} C50 ${18 + bark * 12} 36 ${22 + bark * 12} 18 ${20 + bark * 5} Z`), '#8e2334', o);
      b.flat(P.oval(60, -8, 8, 7), INKB); b.flat(P.oval(14, -20, 5, 6), INKB); b.flat(P.oval(16, -22, 2), '#fff');
      b.solid(P.blob([[-26, -30], [-42, -18], [-42, 16], [-26, 22], [-14, -8]]), D, o);
    });
    b.solid(P.blob([[14, -78], [36, -58], [32, -48], [8, -68]]), '#e4262f', o);
  }, s);
}

/* ---------- Whole planes ---------- */

export function skyBack(ctx, t, cam, stage) {
  still(stage, ctx, 'vil-sky', -120, -400, 1320, 2800, (c) => {
    c.fillStyle = grad(c, 0, -300, 0, 1500, [0, '#070d2e'], [0.4, '#1a2768'], [0.75, '#4a4aa4'], [1, '#c98fb4']); c.fillRect(-120, -400, 1320, 2800); stars(c, 1.3, { n: 60, bottom: 700 });
  });
  stars(ctx, t, { n: 34, bottom: 800, seed: 21 });
  plane(ctx, cam, 0.06, () => { const b = brush(ctx); moon(ctx, t, { x: 396, y: 470, r: 205 }); for (const [y, x, w] of [[590, 300, 300], [390, 560, 240]]) { b.flat(P.d(`M${x - w} ${y} C${x - w / 2} ${y - 22} ${x + w / 2} ${y - 22} ${x + w} ${y} C${x + w / 2} ${y + 14} ${x - w / 2} ${y + 14} ${x - w} ${y} Z`), 'rgba(150, 160, 230, .32)'); } }, 0.12);
}
// neighbour: 0..1 light in the window of the house next door, who: a sleepy head in it 0..1
export function back(ctx, t, cam, stage, { neighbour = 0, who = 0 } = {}) {
  skyBack(ctx, t, cam, stage);
  plane(ctx, cam, 0.22, () => {
    const b = brush(ctx);
    still(stage, ctx, 'vil-far', -640, 560, 1940, 1000, farStill);
    for (const [x, i] of [[-200, 0], [140, 1], [420, 2], [770, 3]]) smokeAt(b, t, x, farB(x) - 90, { r: 6, h: 170, drift: 60, a: 0.4, n: 5, seed: i * 0.3 });
  });
  plane(ctx, cam, 0.55, () => {
    const b = brush(ctx, FL);
    still(stage, ctx, 'vil-mid0', -640, 760, 1446, 1040, midStill); still(stage, ctx, 'vil-mid1', 800, 760, 1440, 1040, midStill, 1.2);
    const N = NEIGHBOUR, y = midA(N.x) + 26;
    for (const v of [neighbour > 0.5 ? 1 : 0]) still(stage, ctx, `vil-nb${v}`, N.x - 210, y - 270, 420, 290, (c) => tinyHouse(brush(c, FL), N.x, y, N.s, { gable: true, lit: !!v, wall: '#d6defc', ink: 4, inkColor: '#1f2660', seed: 3 }), 1.4);
    if (neighbour > 0) {
      pool(b, N.x, y - 50, 190, 170, 0.6 * neighbour); b.glow(N.x, y - 60, 150, '#ffb84f', 0.4 * neighbour);
      if (who > 0) { const h = P.box(N.x - 32, y - 97, 64, 62); ctx.save(); ctx.clip(h); b.at(N.x + 2, y - 28 + (1 - who) * 60, Math.sin(t * 3) * 0.05, () => { b.flat(P.oval(0, 0, 25, 26), '#4a2c4c'); b.flat(P.oval(0, -28, 16, 18), '#4a2c4c'); b.flat(P.d('M-17 -34 C-14 -64 12 -62 26 -48 L30 -36 L18 -40 L17 -30 Z'), '#4a2c4c'); b.flat(P.oval(30, -34, 5), '#4a2c4c'); }); ctx.restore(); }
    }
    MID.forEach(([x, s, g], i) => { if (!g) smokeAt(b, t, x + 66 * s, midA(x) + 30 + (i % 2) * 24 - 205 * s, { r: 11, h: 260, a: 0.45, seed: i * 0.37 }); });
  });
}
// barks: 0..1, lights of the garlands, slab: 0..1 snow slides off the roof
export function near(ctx, t, cam, stage, { name = '', bark = 0, slab = null } = {}) {
  plane(ctx, cam, 1, () => {
    const b = brush(ctx, NL);
    for (let i = 0; i < 4; i++) still(stage, ctx, `vil-near${i}`, -420 + i * 1040, 860, 1046, 1420, nearStill);
    still(stage, ctx, 'vil-home', 2480, 740, 1060, 860, homeStill, 1.5);
    smokeAt(b, t, 230, 970, { seed: 0.2, a: 0.3 }); smokeAt(b, t, 1870, 930, { seed: 0.6 });
    // Garlands between the poles
    for (let i = 0; i < POLES.length - 1; i++) { const [x0, y0] = POLES[i], [x1, y1] = POLES[i + 1]; if (i === 4) continue; if (Math.abs((x0 + x1) / 2 - cam.x) > 1200) continue; garland(b, t, x0 + 38, y0 - 416, x1 - 38, y1 - 416, 74, 11, { seed: i, r: 8, glow: 44 }); }
    if (cam.x > 1700) {
      const e = HB - 314 + 44; for (let i = 0; i < 4; i++) garland(b, t, HOME.x - 440 + i * 220, e - 8, HOME.x - 220 + i * 220, e - 8, 34, 6, { seed: i * 2, r: 8, glow: 46 });
      b.at(2664, 1360 + 12, 0, () => dog(b, t, { bark, s: 0.94 }));
      if (slab != null && slab > 0 && slab < 1) {
        // A slab lets go of the edge, breaks up and lands in a puff
        const X = HOME.x + 40, k = clamp(slab / 0.62), y = mix(1196, 1478, k * k), q = 1 - k * 0.25;
        if (k < 1) { b.at(X, y, k * 0.12, () => snowCap(b, [[-120 * q, 0], [-40, -6], [60, 4], [130 * q, 0]], 26, { seed: 4, ink: 4.5, drip: 1.1 })); for (let i = 0; i < 10; i++) b.flat(P.oval(X - 130 + rnd(i) * 270, y - 40 - rnd(i * 3) * 130 * k, 4 + rnd(i * 7) * 6), '#ffffff'); }
        else { const p = (slab - 0.62) / 0.38; b.alpha(1 - p, () => { for (let i = 0; i < 16; i++) b.flat(P.oval(X - 120 + i * 16 + (i - 8) * 9 * p, 1476 - Math.sin(rnd(i) * 3) * 60 * p, 14 + 20 * p * rnd(i * 5)), '#f4f8ff'); }); }
      }
      still(stage, ctx, 'vil-yard', 2540, 1400, 990, 240, yardStill, 1.2);
      sign(b, t, name);
    }
  });
}
// The top of our roof, sharp enough for close shots
export function roofTop(ctx, stage) { still(stage, ctx, 'vil-roof', 2740, 760, 620, 270, homeStill, 2.4); }
// Fir branches and drifts right before the camera
export function front(ctx, t, cam, stage) {
  plane(ctx, cam, 1.55, () => {
    for (const [x, y, s, f] of [[1250, 2230, 1, 1], [2560, 2250, 1.1, -1], [3560, 2250, 0.95, 1], [5330, 2290, 1.15, -1], [3990, 2280, 1, -1]]) {
      ctx.save(); ctx.translate(x, y + wob(t, x) * 4); ctx.scale(s * f, s); still(stage, ctx, 'vil-bush', -330, -520, 660, 560, (c) => { const b = brush(c, { ...NL, shade: '#0a0f38', depth: 0.5 }); fir(b, -110, 0, 1.35, { body: '#1c3f55', ink: 6 }); fir(b, 120, 20, 1.05, { body: '#1a3a50', ink: 6 }); drift(b, 0, 40, 660, 90, 3); }); ctx.restore();
    }
  }, 1.35);
}

/* ---------- Old man at the wheel ---------- */

// Drives to the right, salute 0..1 lifts the shovel, pump shakes it
export function tractor(ctx, t, { roll = 0, salute = 0, pump = 0 } = {}) {
  const b = brush(ctx, { x: -8, y: -9, shade: '#1b1f52', depth: 0.34 });
  const bump = Math.sin(roll / 23) * 2.5 + Math.sin(roll / 9.7), HAIR = '#e6ebee', o = { ink: 7 };
  b.glow(330, -60, 420, '#ffe39a', 0.4, 160);
  plough.draw(ctx, t, {
    roll,
    kid: () => b.at(150, 236, 0, () => {
      const j = Math.sin(roll / 26 - 0.5) * 2, s = Math.sin(roll / 29) * 5 + Math.sin(t * 3.1) * 2.5;
      b.solid(P.box(-252, -388, 34, 110, 12), '#232830', { ink: 6 });
      const w = Math.sin(t * 7) * 11, tail = P.d(`M-190 -386 Q-268 ${-430 + w} -368 ${-398 - w}`);
      ctx.lineCap = 'butt'; b.stroke(tail, INK, 42); b.stroke(tail, '#e0a63c', 30); ctx.setLineDash([8, 26]); b.stroke(tail, '#a9672a', 26); ctx.setLineDash([]); ctx.lineCap = 'round';
      b.limb({ x: -118, y: -366 + j }, { x: -82, y: -330 }, { x: -46, y: -366 }, 30, '#3b465b'); b.solid(P.oval(-36, -374, 25, 23), '#e2262e', o);
      b.solid(P.d(`M-178 ${-400 + j} Q-232 ${-376 + j} -224 -270 L-88 -270 Q-82 ${-376 + j} -114 ${-400 + j} Z`), '#4d5a72', { ink: 7 });
      b.stroke(P.oval(-42, -348, 14, 44, -0.6), INK, 17); b.stroke(P.oval(-42, -348, 14, 44, -0.6), '#4a5562', 7);
      b.solid(P.box(-196, -396 + j, 108, 40, 19), '#e0a63c', { ink: 7, inside() { for (const x of [-182, -164, -140, -112]) b.line('#a9672a', 6, x, -390 + j, x + 5, -366 + j); } });
      b.at(-140, -446 + Math.sin(roll / 26 - 0.8) * 2.5, 0.05 - salute * 0.16 + Math.sin(roll / 41) * 0.03, () => {
        b.solid(P.oval(-50, 4, 14, 18), '#d8946f', o); b.solid(P.oval(4, 0, 58, 62), '#f0b995', o);
        b.solid(P.tufts([[-54, -14], [-34, 8], [-14, 28], [20, 34], [48, 26], [62, 8], [72, 34], [70, 58], [58 + s * 0.6, 82], [38 + s, 100], [14 + s * 1.3, 110], [-14 + s * 1.2, 104], [-38 + s * 0.8, 90], [-56, 66], [-64, 38], [-64, 10]], 0.24), '#c3cad0', o);
        for (const [x, y, l] of [[-46, 32, 24], [-28, 48, 28], [-10, 72, 24], [54, 60, 20]]) b.stroke(P.line(x, y, x - 3 + s * 0.4, y + l * 0.6, x + s, y + l), '#8f99a3', 4);
        b.solid(P.d('M-4 40 Q30 48 64 38 Q62 82 32 84 Q2 82 -4 40 Z'), '#5b1a22', { ink: 5.5, shade: 0, inside() { b.flat(P.d('M4 40 L58 40 L55 60 Q31 65 8 60 Z'), '#fffbee'); b.flat(P.oval(32, 80, 15, 7), '#e2656a'); } });
        b.flat(P.oval(-15, 12, 14, 10), 'rgba(226, 84, 72, .42)'); b.flat(P.oval(54, 9, 8, 8), 'rgba(226, 84, 72, .42)');
        for (const [x, r] of [[2, 13], [43, 11]]) { if (salute > 0.7) { b.stroke(P.line(x - r, -6, x, -22, x + r, -6), INK, 6); continue; } b.solid(P.oval(x, -10, r, 13), '#fff', { ink: 5, shade: 0 }); b.flat(P.oval(x + 4, -9 - salute * 4, 5.5, 6.5), INK); }
        b.solid(P.tufts([[28, 18], [46, 20], [64, 20], [84, 12], [74, 34], [52, 43], [32, 36], [10, 45], [-14, 40], [-32, 20], [-10, 24], [10, 20]], 0.16), HAIR, o);
        b.solid(P.oval(31, 9, 18, 16), '#ee4a42', o); b.flat(P.oval(25, 3, 5, 3.5, -0.5), '#ffc0b2');
        b.solid(P.d('M-56 -38 C-66 -100 -32 -120 0 -118 C40 -118 66 -92 60 -38 Z'), '#465064', { ink: 7, inside() { for (const x of [-34, -12, 12, 36]) b.stroke(P.line(x * 1.15, -58, x * 1.2, -84, x * 0.8, -108), '#343d4e', 5); } });
        b.solid(P.box(-65, -62, 134, 31, 13), '#59657c', { ink: 7, inside() { for (let x = -50; x <= 56; x += 15) b.line('#343d4e', 5, x, -54, x, -40); } });
        for (const [x, a] of [[-2, 0.42 - salute * 0.6], [48, -0.44 + salute * 0.6]]) b.at(x, -27 - salute * 8, a, () => b.solid(P.tufts([[-22, 0], [-11, -8], [0, -9], [12, -8], [22, 1], [11, 7], [0, 8], [-11, 7]], 0.22), HAIR, { ink: 5.5, shade: 0 }));
      }, 0.83);
    }),
  });
  // Near arm goes outside the cabin with the shovel
  const k = salute, sh = { x: -186, y: -350 + bump }, hand = { x: mix(-74, -300, k), y: mix(-326, -470 + Math.sin(pump * TAU) * 34, k) + bump };
  const dx = hand.x - sh.x, dy = hand.y - sh.y, d = Math.hypot(dx, dy), out = Math.sqrt(Math.max(0, 78 * 78 - d * d / 4)) * mix(-1, -1, k);
  const el = { x: (sh.x + hand.x) / 2 - dy / d * -out, y: (sh.y + hand.y) / 2 + dx / d * -out };
  if (k > 0.02) b.at(hand.x, hand.y, mix(0.9, -0.12 + Math.sin(pump * TAU) * 0.1, k), () => {
    b.bar('#c98645', 13, 0, 120, 0, -170);
    b.solid(P.d('M-52 -170 C-30 -160 30 -160 52 -170 L46 -262 C30 -274 -30 -274 -46 -262 Z'), '#b9c6d1', { ink: 6.5, inside() { for (const x of [-24, 0, 24]) b.line(x ? '#8596a5' : '#eef5fa', 5, x, -178, x * 0.9, -256); } });
    snowCap(b, [[-44, -262], [44, -262]], 18, { ink: 5, step: 22, inkColor: INK });
  });
  b.limb(sh, el, hand, 34, '#64728c');
  b.at(hand.x, hand.y, Math.atan2(hand.y - el.y, hand.x - el.x), () => { b.solid(P.box(-42, -18, 22, 36, 6), '#f4f1ea', { ink: 5.5 }); b.solid(P.blob([[-24, -22], [2, -32], [29, -24], [34, 2], [28, 24], [2, 28], [-24, 20]]), '#e2262e', o); });
}

/* ---------- Chimney and hat, in Santa's own units ---------- */

// (0, 0) is the middle of the chimney on the ridge, 300 wide, h high. part: 'back' is the far lip, 'front' the bricks
export const STACK = { w: 300, h: 350 };
export function chimney(b, part, { snow = true } = {}) {
  const { w, h } = STACK, I = { inkColor: INK };
  if (part === 'back') { b.solid(P.oval(0, -h - 22, w / 2 + 12, 34), '#7d3f44', { ...I, ink: 7 }); b.flat(P.oval(0, -h - 16, w / 2 - 22, 22), '#140d1e'); return; }
  const c = P.d(`M${-w / 2 - 22} ${-h - 22} C${-w / 2} ${-h + 20} ${w / 2} ${-h + 20} ${w / 2 + 22} ${-h - 22} V${-h + 44} C${w / 2} ${-h + 72} ${-w / 2} ${-h + 72} ${-w / 2 - 22} ${-h + 44} Z`);
  b.solid(P.box(-w / 2, -h, w, h + 40), grad(b.ctx, -w / 2, 0, w / 2, 0, [0, '#c06a58'], [0.45, '#a8544c'], [1, '#6e3444']), { ...I, ink: 7, shade: 1.8, inside() {
    for (let r = 0; r < 12; r++) for (let i = -3; i < 4; i++) { const x = i * 68 + (r % 2) * 34, y = -h + 40 + r * 34; b.solid(P.box(x + 3, y + 3, 62, 28, 5), blend('#b9604f', rnd(r * 9 + i) > 0.5 ? '#8c4046' : '#d47f62', 0.25 + rnd(r * 5 + i * 3) * 0.4), { ink: 3.5, inkColor: '#5d2c3c', shade: 0.4 }); }
    b.flat(P.box(-w / 2, -h, w, 104), 'rgba(28, 12, 50, .38)');
  } });
  b.solid(c, grad(b.ctx, -w / 2, 0, w / 2, 0, [0, '#cf7a62'], [0.5, '#b05c50'], [1, '#783a48']), { ...I, ink: 7, shade: 1, inside() { for (let i = -3; i < 4; i++) b.line('#6d3240', 5, i * 58 + 20, -h - 20, i * 58 + 20, -h + 80); } });
  if (snow) { snowCap(b, [[-w / 2 - 22, -h - 14], [-w / 2 + 44, -h + 4]], 24, { seed: 2, ink: 5, step: 22, inkColor: INK }); snowCap(b, [[w / 2 - 50, -h + 4], [w / 2 + 22, -h - 14]], 26, { seed: 5, ink: 5, step: 22, inkColor: INK }); }
}
// The beanie with the visor on it, same place as on Santa's head: (0, 0) is the middle of the head
export function beanie(b, t, { swing = 0 } = {}) {
  const q = swing, RED = '#e4262f', W = '#f6f3ec';
  b.solid(P.tufts([[-58 - q, -132], [-44 - q, -148], [-26 - q, -146], [-18 - q, -128], [-28 - q, -112], [-48 - q, -112]], 0.34), W, { ink: 5.5 });
  b.solid(P.d(`M-56 -44 C-66 -92 ${-58 - q} -122 ${-28 - q} -126 C14 -130 66 -108 68 -46 Z`), RED, { shade: 1.2, inside() { for (const [x, c] of [[-34, -44], [-12, -20], [12, 10], [36, 36]]) b.stroke(P.line(x * 1.1, -46, x * 1.25, -84, c - q * 0.6, -122), '#9c1424', 4.5); b.stroke(P.line(-44, -66, -46, -96, -26 - q, -114), 'rgba(255,255,255,.35)', 7); } });
  b.solid(P.box(-65, -66, 140, 36, 15), W, { inside() { for (let x = -54; x < 74; x += 13) b.line('#c5cbe0', 4.5, x, -60, x + 1, -36); } });
  b.at(-4, -61, -0.1, () => {
    b.bar('#2a3044', 7, -52, -2, -16, -7);
    b.solid(P.poly([[-22, -21], [30, -25], [76, -20], [80, -2], [66, 17], [44, 18], [31, 7], [18, 19], [-8, 20], [-22, 4]], 7), grad(b.ctx, -22, -20, 78, 18, [0, '#ff3d9a'], [0.45, '#8a4dff'], [1, '#22e0e6']), { ink: 6, shade: 0.4, rim: 0, inside() { b.flat(P.poly([[-4, -30], [12, -30], [-6, 30], [-22, 30]]), 'rgba(255,255,255,.5)'); } });
  }, 0.94);
}

/* ---------- Clouds that rush past the camera ---------- */

// Used at the end of the phone scene and at the start of the village. p grows, clouds fly up. cover 1 fills the frame.
export function cloudRush(ctx, p, stage, { cover = 1, side = 0 } = {}) {
  if (cover <= 0) return;
  ctx.save();
  if (cover > 0.35) { ctx.globalAlpha = clamp((cover - 0.35) / 0.4); ctx.fillStyle = '#b9c1f4'; ctx.fillRect(-100, -300, 1280, 2520); }
  for (let i = 0; i < 16; i++) {
    const z = 2 + rnd(i * 3) * 1.7, H = 3300, y = ((rnd(i * 7) * H - p * (0.72 + z * 0.16)) % H + H) % H - 500, k = rnd(i * 11);
    const x = mix(-60, 1140, k), push = (1 - clamp(cover * 1.15)) * (k < 0.5 ? -1 : 1) * 1500;
    ctx.globalAlpha = 1; ctx.save(); ctx.translate(x + push + side, y); ctx.scale(z, z);
    still(stage, ctx, `rush-${i % 3}`, -250, -150, 500, 220, (c) => cloud(c, { seed: 40 + i * 5, light: '#f2f4ff', shade: ['#9ba4e8', '#8791dc', '#aeb5f2'][i % 3] }), 1.6);
    ctx.restore();
  }
  ctx.restore();
}
export { NIGHT, SN, INKB, still, drift, fir, smokeAt };
void fade;
