// Everyone who helps Santa in the headquarters and in the sky: robot arm, elf drone, goose, penguin, and small props.
// Characters are drawn around (0, 0) and face right unless noted.
import { brush, P, INK, TAU, mix, clamp, rnd, wob, dark, lite, fade, grad, joint, turn, label, key } from '../core/draw.js';

const TEAL = '#2fe6d6', RED = '#e4262f', PAPER = '#fff6e2', STEEL = '#aebccd';

/* ---------- Motion ---------- */

// Smooth path through [[time, x, y], ...]: position and direction
export function spline(t, pts) {
  const at = (q) => {
    q = clamp(q, pts[0][0], pts[pts.length - 1][0]);
    let i = 0; while (i < pts.length - 2 && q > pts[i + 1][0]) i++;
    const p1 = pts[i], p2 = pts[i + 1], p0 = pts[i - 1] ?? p1, p3 = pts[i + 2] ?? p2, d = p2[0] - p1[0], u = (q - p1[0]) / d;
    return [1, 2].map((n) => {
      const m1 = (p2[n] - p0[n]) / ((p2[0] - p0[0]) || 1) * d, m2 = (p3[n] - p1[n]) / ((p3[0] - p1[0]) || 1) * d;
      return (2 * u ** 3 - 3 * u * u + 1) * p1[n] + (u ** 3 - 2 * u * u + u) * m1 + (-2 * u ** 3 + 3 * u * u) * p2[n] + (u ** 3 - u * u) * m2;
    });
  };
  const [x, y] = at(t), a = at(t - 0.02), b = at(t + 0.02);
  return { x, y, a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

// Santa's head in his own units for a given pose: to put things on it after santa.draw
export function headAt(t, q) {
  const v = turn(10, -268 + Math.sin(t * 2.2) * 1.6, q.lean ?? 0);
  return { x: (q.hipX ?? 0) + v.x, y: (q.hipY ?? -224) + v.y, a: (q.lean ?? 0) * 0.4 + (q.head ?? 0) };
}

/* ---------- Effects ---------- */

export function puff(ctx, x, y, r, a = 0.5, color = '#e6efff') {
  if (a <= 0.004 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, fade(color, a)); g.addColorStop(0.5, fade(color, a * 0.6)); g.addColorStop(1, fade(color, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// Cartoon steam or snow dust: a heap of round puffs with one common shade. list: [x, y, r]
export function smoke(ctx, list, a = 1, { light = '#eef4ff', shade = '#a9baea' } = {}) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(a);
  for (const [c, dx, dy, k] of [[shade, 0, 0, 1], [light, -0.1, -0.14, 0.86]]) { ctx.fillStyle = c; ctx.beginPath(); for (const [x, y, r] of list) if (r > 0) { ctx.moveTo(x + r * dx + r * k, y + r * dy); ctx.arc(x + r * dx, y + r * dy, r * k, 0, TAU); } ctx.fill(); }
  ctx.restore();
}

// Drops with gravity; s seconds after the hit
export function splash(ctx, s, x, y, { n = 26, power = 560, color = '#7a4526', seed = 1, spread = 1.1, size = 9, life = 1 } = {}) {
  if (s <= 0 || s > life) return;
  const b = brush(ctx);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rnd(i + seed) - 0.5) * 2 * spread, v = power * (0.45 + rnd(i * 3 + seed) * 0.75), r = size * (0.5 + rnd(i * 7 + seed)) * (1 - s / life * 0.5);
    const vx = Math.cos(a) * v, vy = Math.sin(a) * v + 1500 * s;
    b.at(x + vx * s, y + Math.sin(a) * v * s + 750 * s * s, Math.atan2(vy, vx), () => { const p = P.d(`M${r * 1.5} 0 C${r * 1.5} ${-r * 1.1} ${-r * 0.4} ${-r} ${-r * 2.6} 0 C${-r * 0.4} ${r} ${r * 1.5} ${r * 1.1} ${r * 1.5} 0 Z`); b.stroke(p, '#3f2010', 5); b.flat(p, color); b.flat(P.oval(r * 0.5, -r * 0.35, r * 0.3, r * 0.2), 'rgba(255,230,200,.8)'); });
  }
}

// Short rays around a hit
export function burst(ctx, k, x, y, { r = 120, n = 10, color = '#ffffff', w = 9, turnBy = 0 } = {}) {
  if (k <= 0 || k >= 1) return;
  const b = brush(ctx), e = 1 - (1 - k) ** 3;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + turnBy, q = 0.75 + rnd(i) * 0.5; b.line(fade(color, 1 - k), w * (1 - k * 0.7), x + Math.cos(a) * r * mix(0.45, 0.9, e) * q, y + Math.sin(a) * r * mix(0.45, 0.9, e) * q, x + Math.cos(a) * r * mix(0.6, 1.35, e) * q, y + Math.sin(a) * r * mix(0.6, 1.35, e) * q); }
}

export function glint(ctx, k, x, y, r = 60, color = '#ffffff') {
  if (k <= 0 || k >= 1) return;
  const b = brush(ctx), s = Math.sin(k * Math.PI) * r;
  b.glow(x, y, s * 2, color, 0.6);
  b.at(x, y, k * 1.2, () => { const p = new Path2D(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? s * 0.13 : s; p.lineTo(Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); b.flat(p, '#ffffff'); });
}

// Streaks of a fast camera move, k 0..1..0; angle 0 is sideways
export function whip(ctx, k, { angle = 0, seed = 1, color = '#bcd4ff' } = {}) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(540, 960); ctx.rotate(angle); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const y = -1500 + i * 66 + rnd(i + seed) * 60, h = 6 + rnd(i * 3 + seed) * 46, x = (rnd(i * 7 + seed) - 0.5) * 900;
    ctx.fillStyle = grad(ctx, x - 900, 0, x + 900, 0, [0, fade(color, 0)], [0.5, fade(i % 5 ? color : TEAL, 0.34 * k)], [1, fade(color, 0)]);
    ctx.fillRect(x - 900, y, 1800, h);
  }
  ctx.restore();
}

// Snow that flies towards the camera from the point (cx, cy)
export function snowRush(ctx, t, { cx = 540, cy = 800, n = 90, speed = 0.55, alpha = 0.95 } = {}) {
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const z = 1 - ((rnd(i * 3) + t * speed * (0.7 + rnd(i * 5) * 0.6)) % 1), a = rnd(i) * TAU, d = 60 + rnd(i * 7) * 300;
    const q = 1 / (z * 1.6 + 0.09), q2 = 1 / (z * 1.6 + 0.09 + 0.03), x = Math.cos(a) * d, y = Math.sin(a) * d * 1.3;
    ctx.strokeStyle = fade('#ffffff', alpha * clamp((1 - z) * 2.4)); ctx.lineWidth = Math.min(22, 2.2 * q);
    ctx.beginPath(); ctx.moveTo(cx + x * q2, cy + y * q2); ctx.lineTo(cx + x * q, cy + y * q); ctx.stroke();
  }
  ctx.restore();
}

/* ---------- Props ---------- */

// In a hand: (0, 0) is the palm. mail: what sticks out of the cocoa
export function mug(b, t, { full = 1, mail } = {}) {
  b.solid(P.oval(17, -34, 23, 8), '#e8eef8', { ink: 5.5, shade: 0 });
  b.flat(P.oval(17, -33, 18, 5), full ? '#7a4526' : '#cfd6e6');
  if (mail) mail();
  b.solid(P.d('M-6 -34 C-2 -26 36 -26 40 -34 L38 22 C36 30 -2 30 -4 22 Z'), '#ffffff', { ink: 5.5, inside() { b.flat(P.box(-8, -10, 56, 17), RED); for (let x = -2; x < 44; x += 12) b.flat(P.oval(x, -2, 3), '#ffffff'); } });
  b.stroke(P.d('M40 -18 C64 -22 64 18 40 14'), INK, 15); b.stroke(P.d('M40 -18 C64 -22 64 18 40 14'), '#ffffff', 6);
  if (!mail) b.solid(P.box(4, -45, 15, 13, 4), '#ffffff', { ink: 3.5 });
  for (let i = 0; i < 2; i++) b.stroke(P.d(`M${8 + i * 18} -56 q${10 * Math.sin(t * 2 + i)} -16 0 -30 t0 -28`), 'rgba(255,255,255,.42)', 6);
}

// Paper plane from the side, about 130 long, nose to the right
export function plane(b, { wet = 0 } = {}) {
  const c = wet ? '#ecd3ae' : PAPER;
  b.solid(P.poly([[70, 0], [-62, -40], [-40, -6]]), dark(c, 0.12), { ink: 5, shade: 0 });
  b.solid(P.poly([[70, 0], [-40, -6], [-50, 34], [-26, 14]]), dark(c, 0.26), { ink: 5, shade: 0 });
  b.solid(P.poly([[70, 0], [-70, -8], [-40, 22]]), c, { ink: 5, shade: 0.4, inside() { for (let i = 0; i < 3; i++) b.line('rgba(30, 40, 90, .35)', 2.5, -46 + i * 4, i * 7, 4 + i * 5, i * 5); } });
  b.flat(P.oval(-34, 6, 6), '#b3121f');
}

// The same plane from behind, about 460 wide
export function planeBack(b) {
  b.solid(P.poly([[0, -12], [-30, 18], [0, 96], [30, 18]]), '#c9b590', { ink: 7, shade: 0 });
  b.solid(P.poly([[0, 96], [-26, 14], [0, -20]]), '#e3d2ae', { ink: 6, shade: 0 });
  for (const k of [-1, 1]) b.solid(P.poly([[0, -26], [k * 230, -58], [k * 218, -40], [k * 26, 22]]), k < 0 ? PAPER : '#efe0c2', { ink: 7, shade: 0, inside() { for (let i = 0; i < 4; i++) b.line('rgba(30, 40, 90, .28)', 3, k * (56 + i * 10), -24 + i * 8, k * (180 - i * 16), -42 + i * 9); } });
  b.solid(P.oval(0, 34, 15), '#b3121f', { ink: 4.5 });
}

// Wet letter that hangs down from (0, 0)
export function wetLetter(b, t, { len = 1 } = {}) {
  const s = Math.sin(t * 5) * 5;
  b.solid(P.d(`M-10 -8 L14 -8 C44 20 ${40 + s} 60 ${54 + s} ${104 * len} L${22 + s} ${92 * len} L${4 + s} ${116 * len} L${-22 + s} ${96 * len} L${-46 + s} ${108 * len} C-34 60 -40 20 -10 -8 Z`), '#ecd3ae', {
    ink: 5.5, shade: 0.6,
    inside() { b.flat(P.oval(20 + s, 96 * len, 60, 34), 'rgba(122, 69, 38, .5)'); for (let i = 0; i < 4; i++) b.stroke(P.d(`M-22 ${24 + i * 14} q8 -6 16 0 t16 0 t14 0`), 'rgba(30, 40, 90, .5)', 3); b.flat(P.oval(6, 86 * len, 7), '#b3121f'); },
  });
  for (let i = 0; i < 3; i++) { const k = (t * 1.3 + i * 0.37) % 1; b.flat(P.oval(-40 + i * 44 + s, 112 * len + k * k * 190, 4.5, 7), fade('#7a4526', 1 - k)); }
}

// Headphones on the beanie (on 1) or sliding to the neck (on 0). Draw after santa.draw with the same pose, in his units
export function phones(ctx, t, q, on, light) {
  if (on <= 0) return;
  const b = brush(ctx, light), hip = { x: q.hipX ?? 0, y: q.hipY ?? -224 };
  // White fur covers the pair that is painted on his neck
  b.at(hip.x, hip.y, q.lean ?? 0, () => {
    ctx.save();
    b.solid(P.tufts([[-92, -204], [-78, -226], [-52, -234], [-36, -214], [-38, -184], [-54, -166], [-80, -172]], 0.28), '#f6f3ec', { ink: 5.5, shade: 0.7 });
    b.solid(P.tufts([[70, -226], [90, -222], [100, -200], [94, -176], [78, -170], [70, -190]], 0.28), '#f6f3ec', { ink: 5.5, shade: 0.7 });
    ctx.restore();
  });
  const h = headAt(t, q);
  b.at(h.x, h.y + (1 - on) * 74, h.a, () => {
    b.solid(P.oval(72, -8, 10, 24), '#2a3044', { ink: 5 });
    const band = P.d('M-46 -10 C-86 -96 -52 -150 2 -150 C58 -150 86 -96 72 -20');
    b.stroke(band, INK, 25); b.stroke(band, '#2a3044', 14); b.stroke(P.d('M-66 -84 C-56 -128 -26 -143 6 -143'), '#5b688c', 5);
    b.solid(P.oval(-46, 4, 27, 34, 0.08), '#2a3044', { ink: 6 });
    b.stroke(P.oval(-47, 4, 17, 22, 0.08), TEAL, 6); b.glow(-47, 4, 60, TEAL, 0.35);
  });
}

// Sneaker alone, like the ones Santa wears; the ankle is (0, 0)
export function shoe(b, { glow = 1 } = {}) {
  b.glow(20, 38, 100, TEAL, 0.4 * glow, 30);
  b.solid(P.oval(-2, -18, 29, 9), '#1a2036', { ink: 5, shade: 0 });
  b.solid(P.d('M-31 -18 C-20 -6 14 -8 24 -22 C30 -2 50 -2 68 12 C80 20 82 28 80 34 L-38 34 C-42 12 -38 -2 -31 -18 Z'), '#ffffff', { inside() { b.flat(P.d('M-44 -20 L-12 -20 C-14 4 -20 20 -44 26 Z'), RED); b.flat(P.d('M-10 34 C0 16 24 12 40 34 Z'), fade('#8d97b8', 0.55)); } });
  b.solid(P.d('M8 -30 C18 -34 26 -30 28 -20 L34 -4 L18 -8 Z'), RED, { ink: 5 });
  for (const [x, y] of [[20, -8], [29, -2], [39, 3]]) b.line(INK, 4.5, x - 8, y + 5, x + 6, y - 4);
  b.solid(P.box(-45, 24, 130, 20, 9), '#f6f3ec', { ink: 6, shade: 0.4 });
  b.line(TEAL, 5, -34, 35, 74, 35); b.line('#d9fffb', 2, -34, 35, 74, 35);
}

export function comb(b) {
  for (let i = 0; i < 9; i++) b.line(INK, 9, 34 + i * 11, 0, 34 + i * 11, 34);
  for (let i = 0; i < 9; i++) b.line('#ffd257', 4, 34 + i * 11, 0, 34 + i * 11, 33);
  b.solid(P.box(-14, -15, 150, 22, 9), '#ffb03a', { ink: 5.5 });
}

// The present before it is ready; when all is 1 it looks the same as gift() from room.js
export function giftBuild(ctx, t, { wrap = 0, ribbon = 0, bow = 0, light } = {}) {
  const b = brush(ctx, light), paper = '#fff1d8';
  b.ground(0, 4, 230, 34, 0.55);
  b.solid(P.box(-152, -206, 304, 208, 8), '#c99a63', { ink: 7, shade: 1.6, inside() { b.flat(P.box(-30, -210, 60, 80), '#e2c08d'); b.flat(P.box(-160, -210, 320, 22), 'rgba(80, 40, 60, .25)'); b.stroke(P.d('M70 -50 V-104 M58 -92 L70 -106 L82 -92 M100 -50 V-104 M88 -92 L100 -106 L112 -92 M54 -42 H116'), '#8a5f35', 6); } });
  b.solid(P.box(-168, -262, 336, 62, 9), '#dcb27a', { ink: 7, inside() { b.flat(P.box(-30, -262, 60, 62), '#eccf9f'); } });
  if (wrap > 0) {
    ctx.save(); const edge = -190 + 380 * wrap; ctx.beginPath(); ctx.rect(-200, -300, edge + 200, 330); ctx.clip();
    b.solid(P.box(-152, -206, 304, 208, 8), grad(ctx, -152, 0, 152, 0, [0, '#fff8ea'], [0.6, paper], [1, '#e6cfae']), { ink: 7, shade: 1.6, inside() {
      for (let i = 0; i < 22; i++) { const x = -140 + (i % 6) * 56 + (Math.floor(i / 6) % 2) * 28, y = -182 + Math.floor(i / 6) * 48; b.at(x, y, i, () => { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI; b.line(k % 2 ? '#f0a497' : '#7fc7b4', 4, -Math.cos(a) * 9, -Math.sin(a) * 9, Math.cos(a) * 9, Math.sin(a) * 9); } }); }
      b.flat(P.box(-160, -210, 320, 26), 'rgba(80, 40, 60, .25)');
    } });
    b.solid(P.box(-168, -262, 336, 62, 9), grad(ctx, 0, -262, 0, -200, [0, '#fffaf0'], [1, '#f3dfc0']), { ink: 7 });
    ctx.restore();
    // Roll of paper that runs over the box
    if (wrap < 1) b.solid(P.box(edge - 20, -292, 40, 316, 18), grad(ctx, edge - 20, 0, edge + 20, 0, [0, '#ffffff'], [0.5, '#f0a497'], [1, '#d9b98f']), { ink: 6 });
  }
  if (ribbon > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(-60, -300, 120, 310 * ribbon); ctx.clip();
    b.solid(P.box(-26, -206, 52, 208), RED, { ink: 5.5, inside() { b.flat(P.box(-18, -206, 9, 208), 'rgba(255,255,255,.35)'); } });
    b.solid(P.box(-26, -262, 52, 62), RED, { ink: 5.5 });
    ctx.restore();
  }
  if (bow > 0) b.at(0, -264, 0, () => {
    for (const k of [-1, 1]) b.at(0, -2, k * 0.32, () => b.solid(P.poly([[0, -8], [k * 92, 30], [k * 78, 44], [k * 100, 62], [k * 40, 46]], 5), dark(RED, 0.18), { ink: 5.5 }));
    for (const k of [-1, 1]) b.at(0, -8, 0, () => {
      b.solid(P.d(`M0 0 C${k * 30} -76 ${k * 132} -96 ${k * 136} -40 C${k * 140} 14 ${k * 50} 22 0 0 Z`), RED, { ink: 6, inside() { b.stroke(P.line(k * 34, -28, k * 74, -58, k * 108, -46), 'rgba(255,255,255,.45)', 8); } });
      b.solid(P.d(`M${k * 26} -10 C${k * 48} -40 ${k * 98} -52 ${k * 102} -30 C${k * 104} -8 ${k * 60} 2 ${k * 26} -10 Z`), '#8f1322', { ink: 5, shade: 0 });
    });
    b.solid(P.box(-24, -34, 48, 46, 14), '#ff4a44', { ink: 6 });
  }, bow, bow);
}

/* ---------- Robot arm ---------- */

// Hangs from a rail at (x, rail) and reaches (tx, ty); a is where the gripper looks (PI/2 is down).
// grip 0 open .. 1 closed, thumb 0..1 raises the thumb, eye: { x, y } glance, lid 0..1 closes the lens
export function robotArm(ctx, t, { x = 700, rail = 700, tx = 700, ty = 1200, a = Math.PI / 2, grip = 0, thumb = 0, side = 1, len = 270, eye = { x: 0, y: 0 }, lid = 0, joy = 0, light } = {}) {
  const b = brush(ctx, light);
  b.solid(P.box(-80, rail - 26, 1240, 34, 4), '#3d4a78', { ink: 7, shade: 0.6, inside() { for (let q = -60; q < 1160; q += 46) b.flat(P.oval(q, rail - 10, 6), '#1b2347'); } });
  const s = { x, y: rail + 56 }, w = { x: tx, y: ty }, d = Math.hypot(w.x - s.x, w.y - s.y), max = len * 2 - 6;
  if (d > max) { w.x = s.x + (w.x - s.x) * max / d; w.y = s.y + (w.y - s.y) * max / d; }
  const e = joint(s, w, len, side);
  // Cable, carriage
  b.stroke(P.d(`M${x - 40} ${rail + 20} Q${(s.x + e.x) / 2 - 90 * side} ${(s.y + e.y) / 2 + 60} ${e.x} ${e.y}`), INK, 13); b.stroke(P.d(`M${x - 40} ${rail + 20} Q${(s.x + e.x) / 2 - 90 * side} ${(s.y + e.y) / 2 + 60} ${e.x} ${e.y}`), '#50608f', 5);
  b.solid(P.box(x - 72, rail - 40, 144, 78, 14), '#d8e2ee', { ink: 7, shade: 1.2, inside() { b.flat(P.box(x - 72, rail + 14, 144, 30), RED); } });
  for (const q of [-42, 42]) b.solid(P.oval(x + q, rail - 34, 15), '#39445c', { ink: 5 });
  const seg = (p, q, w0, w1) => {
    const g = Math.atan2(q.y - p.y, q.x - p.x), l = Math.hypot(q.x - p.x, q.y - p.y);
    b.at(p.x, p.y, g, () => b.solid(P.poly([[0, -w0], [l, -w1], [l, w1], [0, w0]], 8), '#f3f6fb', { ink: 7, shade: 1.1, inside() { for (let i = 0; i < 5; i++) b.flat(P.poly([[l * 0.16 + i * l * 0.17, -60], [l * 0.16 + i * l * 0.17 + 22, -60], [l * 0.16 + i * l * 0.17 - 8, 60], [l * 0.16 + i * l * 0.17 - 30, 60]]), RED); } }));
  };
  seg(s, e, 34, 27); seg(e, w, 26, 20);
  b.solid(P.oval(s.x, s.y, 41), '#8496b4', { ink: 7 }); b.solid(P.oval(s.x, s.y, 17), '#39445c', { ink: 5 });
  b.solid(P.oval(e.x, e.y, 37), '#8496b4', { ink: 7 }); b.neon(P.oval(e.x, e.y, 19), TEAL, 6, 1);
  // Gripper with a lens that looks around
  b.at(w.x, w.y, a, () => {
    const f = mix(0.62, 0.08, grip), claw = (k, extra = 0) => b.at(48, k * 30, k * (f + extra), () => { b.solid(P.poly([[-10, -13], [52, -12], [58, 0], [52, 12], [-10, 13]], 6), '#8496b4', { ink: 6 }); b.at(50, 0, -k * (0.75 + grip * 0.35), () => b.solid(P.poly([[-8, -11], [44, -8], [50, 0], [44, 8], [-8, 11]], 6), '#c6d2e2', { ink: 6, inside() { b.flat(P.box(28, -14, 30, 28), RED); } })); });
    if (thumb < 0.5) { claw(1); claw(-1); }
    b.solid(P.box(-26, -44, 82, 88, 18), '#d8e2ee', { ink: 7, shade: 1.1 });
    if (thumb >= 0.5) {
      const k = clamp((thumb - 0.5) * 2);
      for (let i = 0; i < 3; i++) b.solid(P.box(40, -40 + i * 28, 50, 26, 12), '#c6d2e2', { ink: 6 });
      b.at(24, -34, -Math.PI / 2 + (1 - k) * 1.3, () => { b.solid(P.box(-10, -17, 62, 34, 12), '#8496b4', { ink: 6 }); b.solid(P.box(34, -19, 52 * k + 8, 38, 17), RED, { ink: 6 }); });
    }
    b.at(12, 0, -a, () => {
      b.solid(P.oval(0, 0, 29), '#1c2440', { ink: 6, shade: 0 });
      if (joy > 0.5) b.stroke(P.line(-15, 6, 0, -14, 15, 6), TEAL, 8);
      else { b.flat(P.oval(eye.x * 9, eye.y * 9, 16), TEAL); b.flat(P.oval(eye.x * 11, eye.y * 11, 8), '#eafffd'); if (lid > 0) b.flat(P.box(-30, -30, 60, 44 * lid), '#8496b4'); }
      b.glow(0, 0, 70, TEAL, 0.35);
    });
  });
  return w;
}

/* ---------- Elf drone ---------- */

// Body about 150 wide; hold: draws what hangs in the claws at (0, 0)
export function drone(ctx, t, { face = 'happy', look = { x: 0, y: 0 }, hold, light, wands } = {}) {
  const b = brush(ctx, light);
  for (const k of [-1, 1]) {
    b.bar('#8496b4', 10, k * 40, -10, k * 104, -44);
    b.solid(P.box(k * 104 - 11, -62, 22, 26, 6), '#39445c', { ink: 5 });
    const w = Math.abs(Math.sin(t * 43 + k)) * 40 + 34; b.flat(P.oval(k * 104, -64, 74, 9), 'rgba(200, 235, 255, .3)'); b.stroke(P.line(k * 104 - w, -64, k * 104 + w, -64), 'rgba(235, 248, 255, .85)', 6);
  }
  if (hold) { for (const k of [-1, 1]) b.stroke(P.d(`M${k * 26} 40 L${k * 30} 62 L${k * 6} 82`), INK, 14); for (const k of [-1, 1]) b.stroke(P.d(`M${k * 26} 40 L${k * 30} 62 L${k * 6} 82`), '#c6d2e2', 6); b.at(0, 86, 0, hold); }
  if (wands) for (const k of [-1, 1]) b.at(k * 60, 26, k * 0.5 + wands * k, () => { b.bar('#8496b4', 9, 0, 0, k * 34, 10); b.neon(P.line(k * 40, 8, k * 58, -66), '#ff9a3d', 14, 1); b.glow(k * 50, -30, 90, '#ff9a3d', 0.5); });
  // Pointed ears, body, face screen
  for (const k of [-1, 1]) b.solid(P.d(`M${k * 56} -14 C${k * 82} -30 ${k * 100} -26 ${k * 108} -14 C${k * 96} 4 ${k * 76} 14 ${k * 56} 12 Z`), '#f3b893', { ink: 5 });
  b.solid(P.oval(0, 0, 66, 54), '#eef3f9', { ink: 6.5, shade: 1.2, inside() { b.flat(P.box(-70, 28, 140, 40), '#2c9a58'); } });
  b.solid(P.box(-44, -22, 88, 46, 21), '#141b33', { ink: 5, shade: 0 });
  for (const k of [-1, 1]) {
    const x = k * 20 + look.x * 9, y = -2 + look.y * 6;
    if (face === 'happy') b.stroke(P.line(x - 9, y + 4, x, y - 8, x + 9, y + 4), TEAL, 6); else if (face === 'wow') b.stroke(P.oval(x, y, 9, 11), TEAL, 5); else b.flat(P.oval(x, y, 7, 9), TEAL);
  }
  // Elf cap with a bell
  const s = Math.sin(t * 5) * 8;
  b.solid(P.d(`M-52 -34 C-40 -86 0 -112 ${46 + s} -126 C${54 + s} -106 50 -70 54 -32 Z`), '#2c9a58', { ink: 6, shade: 1, inside() { b.stroke(P.line(-30, -44, -10, -84, 30 + s, -110), 'rgba(255,255,255,.3)', 8); } });
  b.solid(P.tufts([[-58, -30], [-52, -46], [-20, -52], [20, -52], [52, -46], [60, -30], [20, -28], [-20, -28]], 0.2), RED, { ink: 5.5 });
  b.solid(P.oval(48 + s, -128, 13), '#ffd257', { ink: 5 });
}

/* ---------- Goose ---------- */

// (0, 0) is the middle of the body, about 330 long, flies right.
// turnTo 1 looks ahead, 0 at the camera, -1 back; beak 0..1; eye: normal, wide, half, joy; glasses 0..1; wing: 0 flaps, 1 is a hand that reaches (hx, hy)
export function goose(ctx, t, { turnTo = 1, beak = 0, eye = 'normal', glasses = 0, wing = 0, hx = -150, hy = -60, neck = 0, puffed = 0, bend = 0, glide = 0, pupil = { x: 0, y: 0 }, hold, light } = {}) {
  const b = brush(ctx, light), fl = mix(Math.sin(t * 8.5), 0.95, glide), W = '#f4f2ee', G = '#a3a9bd', O = '#ff9a2e';
  const flap = (far) => b.at(far ? 6 : -16, -34, far ? 0.14 : 0, () => {
    b.solid(P.tufts([[34, 0], [10, -60], [-30, -128], [-78, -176], [-112, -166], [-122, -132], [-126, -96], [-112, -62], [-88, -30], [-52, 6]], 0.2), far ? '#c3c8d8' : W, { ink: 6, shade: 0.9, inside() { b.flat(P.poly([[-60, -190], [-150, -190], [-150, 20], [-100, 0]]), G); for (let i = 0; i < 4; i++) b.stroke(P.line(-10 - i * 12, -20 - i * 14, -60 - i * 9, -46 - i * 26, -128, -70 - i * 26), fade('#6d7490', 0.7), 5); } });
  }, 1, mix(1.05, -0.72, (fl + 1) / 2) || 0.05);
  flap(true);
  // Feet and tail
  for (const [x, y] of [[-96, 44], [-74, 52]]) { b.bar(O, 8, x + 34, y - 8, x - 6, y + 8); b.solid(P.poly([[x - 4, y], [x - 52, y + 2], [x - 40, y + 14], [x - 50, y + 26], [x - 2, y + 18]], 4), O, { ink: 5 }); }
  b.solid(P.tufts([[-110, -34], [-158, -58], [-186, -50], [-178, -30], [-190, -14], [-162, 0], [-112, 18]], 0.14), G, { ink: 6 });
  // Neck
  const hd = { x: 128 - bend * 92 + wob(t, 2) * 5 + puffed * -10, y: -150 + bend * 8 - neck * 34 - puffed * 22 + fl * 5 };
  const nk = P.d(`M80 0 C${150 + puffed * 26 + bend * 26} -30 ${90 - neck * 6 + bend * 34} ${-92 - bend * 50} ${hd.x} ${hd.y}`);
  b.stroke(nk, INK, 58); b.stroke(nk, '#c9cede', 46); ctx.save(); ctx.translate(-5, -4); b.stroke(nk, W, 32); ctx.restore();
  const p = 1 + puffed * 0.1;
  b.at(0, 0, 0, () => b.solid(P.blob([[-150, -24], [-96, -62], [-10, -74], [84, -66], [128, -14], [96, 50], [0, 66], [-96, 40]]), grad(ctx, 0, -70, 0, 66, [0, '#ffffff'], [1, '#c9cede']), { ink: 6.5, shade: 1.4, inside() { b.flat(P.d('M-170 -70 C-90 -30 -80 20 -120 60 L-190 60 Z'), fade(G, 0.7)); } }), p, p);
  // Scarf
  b.stroke(P.d(`M70 -34 C20 ${-20 + fl * 12} -20 ${-44 - fl * 12} -74 ${-30 + Math.sin(t * 9) * 16}`), INK, 34); b.stroke(P.d(`M70 -34 C20 ${-20 + fl * 12} -20 ${-44 - fl * 12} -74 ${-30 + Math.sin(t * 9) * 16}`), '#ffb53a', 22); ctx.save(); ctx.setLineDash([14, 18]); ctx.lineCap = 'butt'; b.stroke(P.d(`M70 -34 C20 ${-20 + fl * 12} -20 ${-44 - fl * 12} -74 ${-30 + Math.sin(t * 9) * 16}`), '#d9482b', 22); ctx.restore();
  b.solid(P.blob([[58, -56], [100, -66], [138, -48], [136, -20], [96, -14], [60, -26]]), '#ffb53a', { ink: 6, inside() { for (let x = 60; x < 140; x += 22) b.line('#d9482b', 8, x, -70, x + 6, -8); } });
  // Head: front view in the middle of a turn, profile at the ends
  b.at(hd.x, hd.y, 0, () => {
    const front = Math.abs(turnTo) < 0.4, k = turnTo < 0 ? -1 : 1;
    const drawEye = (x, y, r) => {
      if (eye === 'joy') { b.stroke(P.line(x - r, y + 5, x, y - 10, x + r, y + 5), INK, 6.5); return; }
      const q = eye === 'wide' ? 1.25 : 1;
      b.solid(P.oval(x, y, r * q, r * q * 1.1), '#ffffff', { ink: 5, shade: 0, inside() { b.flat(P.oval(x + pupil.x * r * 0.4, y + pupil.y * r * 0.4, r * (eye === 'wide' ? 0.36 : 0.55)), INK); b.flat(P.oval(x + pupil.x * r * 0.4 + 3, y + pupil.y * r * 0.4 - 4, 3), '#ffffff'); if (eye === 'half') b.flat(P.box(x - 30, y - 40, 60, 38), '#c9cede'); } });
      if (eye === 'half') b.line(INK, 5.5, x - r, y - 2, x + r, y - 2);
    };
    const specs = (l) => { if (glasses > 0) b.at(0, -(1 - glasses) * 70, (1 - glasses) * -0.5, l); };
    if (front) {
      b.solid(P.oval(0, -8, 45, 42), W, { ink: 6.5 });
      b.solid(P.tufts([[-10, -46], [-18, -66], [-4, -58], [4, -72], [10, -56], [22, -62], [12, -46]], 0.1), W, { ink: 5 });
      drawEye(-19, -16, 14); drawEye(19, -16, 14);
      b.solid(P.oval(0, 16 + beak * 10, 19, 10 + beak * 10), dark(O, 0.35), { ink: 5, shade: 0 }); b.solid(P.oval(0, 9, 23, 14), O, { ink: 5.5, shade: 0.7 }); for (const q of [-6, 6]) b.flat(P.oval(q, 5, 2.6, 3.6), INK);
      specs(() => { b.line(INK, 6, -40, -18, 40, -18); for (const q of [-20, 20]) b.solid(P.oval(q, -14, 19, 16), '#16203f', { ink: 5, shade: 0, inside: () => b.line('rgba(255,255,255,.7)', 6, q - 12, -4, q + 2, -26) }); });
    } else b.at(0, 0, 0, () => {
      const L = b.L.x; if (k < 0) b.L.x = -L;
      b.solid(P.tufts([[-26, -34], [-46, -50], [-32, -50], [-36, -68], [-18, -56], [-8, -70], [-2, -46]], 0.1), W, { ink: 5 });
      b.solid(P.d('M22 6 C44 12 62 18 88 18 C80 32 48 36 20 24 Z'), dark(O, 0.25), { ink: 5.5, shade: 0 });
      b.solid(P.oval(0, -6, 46, 40), W, { ink: 6.5 });
      b.at(30, 6, beak * 0.34, () => b.solid(P.d('M-10 -2 C14 -2 44 2 62 10 C54 24 16 24 -12 16 Z'), dark(O, 0.18), { ink: 5.5, shade: 0 }));
      b.at(28, -2, -beak * 0.36, () => { b.solid(P.d('M-8 -24 C18 -26 50 -10 70 2 C74 12 60 14 44 12 C22 12 4 12 -10 10 Z'), O, { ink: 6, shade: 0.7 }); b.flat(P.oval(28, -8, 4.5, 3, 0.3), INK); });
      drawEye(8, -18, 17);
      specs(() => { b.line(INK, 7, -36, -22, 24, -20); b.solid(P.box(-10, -34, 42, 30, 11), '#16203f', { ink: 5.5, shade: 0, inside: () => b.line('rgba(255,255,255,.75)', 7, 0, -4, 16, -36) }); b.solid(P.box(36, -32, 15, 24, 7), '#16203f', { ink: 5, shade: 0 }); });
      b.L.x = L;
    }, k, 1);
  });
  if (wing <= 0) flap(false);
  else {
    // The wing as an arm
    const s = { x: 20, y: -30 }, h = { x: mix(-90, hx, wing), y: mix(-60, hy, wing) }, e = joint(s, h, 104, -1), q = P.d(`M${s.x} ${s.y} Q${e.x} ${e.y} ${h.x} ${h.y}`);
    b.stroke(q, INK, 56); b.stroke(q, '#c9cede', 44); ctx.save(); ctx.translate(-3, -4); b.stroke(q, W, 32); ctx.restore();
    b.at(h.x, h.y, Math.atan2(h.y - e.y, h.x - e.x), () => { if (hold) hold(b); for (let i = 0; i < 4; i++) b.at(4, -18 + i * 12, -0.4 + i * 0.27, () => b.solid(P.box(-10, -10, 58, 20, 10), i === 3 ? G : W, { ink: 5.5, shade: 0.4 })); });
  }
}

/* ---------- Penguin ---------- */

// Stands on (0, 0), about 190 high, looks right. flip1 -> flippers angle 0..1, clap phase, eye like the goose
export function penguin(ctx, t, { arms = 0, clap = 0, eye = 'normal', look = { x: 0.5, y: 0 }, squash = 0, light } = {}) {
  const b = brush(ctx, light), c = Math.abs(Math.sin(clap));
  b.at(0, 0, 0, () => {
    for (const x of [-24, 26]) b.solid(P.oval(x + 6, -5, 27, 11), '#ff9a2e', { ink: 5.5 });
    const fl = (k) => b.at(k * 50, -112, clap ? k * mix(-0.35, 1.0, c) : k * mix(0.25, -2.3, arms), () => b.solid(P.d(`M${-k * 10} -12 C${k * 26} 6 ${k * 34} 52 ${k * 12} 82 C${-k * 6} 72 ${-k * 16} 30 ${-k * 10} -12 Z`), '#27304f', { ink: 5.5 }));
    if (!clap) fl(-1);
    b.solid(P.d('M-58 -60 C-66 -130 -48 -196 4 -196 C56 -196 72 -130 64 -60 C62 -18 38 -4 2 -4 C-34 -4 -56 -20 -58 -60 Z'), '#27304f', { ink: 6.5, shade: 1.2, inside() { b.flat(P.d('M-26 -30 C-40 -90 -26 -128 14 -128 C52 -128 62 -90 54 -30 C40 4 -14 4 -26 -30 Z'), '#ffffff'); b.flat(P.oval(-4, -152, 24, 22), '#ffffff'); b.flat(P.oval(34, -152, 22, 22), '#ffffff'); } });
    for (const [x, r] of [[0, 12], [34, 11]]) { if (eye === 'joy') b.stroke(P.line(x - r, -148, x, -162, x + r, -148), INK, 5.5); else { b.solid(P.oval(x, -154, r * (eye === 'wide' ? 1.3 : 1)), '#ffffff', { ink: 4.5, shade: 0 }); b.flat(P.oval(x + look.x * 4, -154 + look.y * 4, eye === 'wide' ? 4 : 6), INK); } }
    b.solid(P.poly([[12, -144], [52, -134], [14, -124]], 4), '#ff9a2e', { ink: 5 });
    if (eye === 'joy' || eye === 'wide') b.solid(P.poly([[14, -126], [40, -128], [18, -114]], 3), '#d9682b', { ink: 4 });
    b.solid(P.blob([[-60, -112], [0, -98], [62, -112], [64, -92], [0, -78], [-60, -90]]), RED, { ink: 5.5 });
    b.at(-46, -96, 0.3 + Math.sin(t * 4) * 0.2 + arms * 0.9, () => b.solid(P.box(-34, -10, 40, 22, 5), RED, { ink: 5.5 }));
    fl(1); if (clap) fl(-1);
    // Green beanie
    b.solid(P.d('M-44 -168 C-40 -214 48 -214 52 -168 Z'), '#2c9a58', { ink: 6 }); b.solid(P.box(-50, -180, 108, 20, 9), '#f6f3ec', { ink: 5 }); b.solid(P.oval(4, -212, 14), '#f6f3ec', { ink: 5 });
  }, 1 + squash * 0.6, 1 - squash);
}

export function cookie(b, bite = 0) {
  b.solid(P.oval(0, 0, 34), '#d9964a', { ink: 5.5 });
  for (const [x, y] of [[-12, -12], [10, -14], [-6, 10], [16, 8], [-20, 4]]) b.solid(P.oval(x, y, 5.5), '#5c3018', { ink: 2.5, shade: 0 });
  void bite;
}
void lite; void label; void key; void STEEL;
