// The living room: tree, fireplace, window, cat, cookies, squeaky duck and the present with the name tag.
// room.draw(ctx, t, { view, stage, name, lights, fire, gift, dolly, ... })
//   view 'eyes': the room as the viewer sees it, frame 1080x1920; dolly 0 at the door .. 1 at the present.
//   view 'side': a long room for sneaking, 0..2300 wide, the floor line where feet stand is y = 1560.
// Single things are exported too, each stands on its own (0, 0).
import { brush, P, INK, TAU, mix, clamp, rnd, wob, dark, lite, fade, grad, label, ease, stars } from '../core/draw.js';

const BULBS = ['#ff5a4e', '#ffd257', '#4fe08a', '#58b8ff', '#ff7ad1'];
const HAND = 'Caveat, cursive';
export const FLOOR = 1560;

/* ---------- Present ---------- */

// (0, 0) is the middle of the bottom, about 330 wide and 260 high with the lid. lid 0..1 lifts it a bit,
// or { x, y, a } puts it anywhere, or null hides it. open shows the inside, content(ctx) draws what lies there. bow 1..0 unties.
export function gift(ctx, t, { name = '', glow = 0, lid = 0, swing = 0, light, tagSize = 1, open = false, content, bow = 1, shine = 1, lidOnly = false } = {}) {
  const b = brush(ctx, light);
  if (glow) b.glow(0, -150, 420, '#ffd98a', glow);
  if (!lidOnly) b.ground(0, 4, 230, 34, 0.55);
  const paper = '#fff1d8', red = '#e4262f';
  if (typeof lid === 'number') lid = { x: lid * 120, y: -lid * 260, a: lid * 0.5 };
  if (open) {
    b.solid(P.poly([[-152, -200], [152, -200], [134, -258], [-134, -258]], 4), grad(ctx, 0, -258, 0, -190, [0, '#c98f52'], [1, '#fff0b8']), { ink: 7, shade: 0, rim: 0 });
    b.glow(0, -222, 330, '#ffe08a', 0.75 * shine, 210);
    // Whatever lies inside may lean over the edge but never shows through the walls
    if (content) { ctx.save(); ctx.beginPath(); ctx.rect(-900, -3000, 1800, 2802); ctx.rect(-150, -200, 300, 200); ctx.clip(); content(ctx); ctx.restore(); }
  }
  if (!lidOnly) b.solid(P.box(-152, -206, 304, 208, 8), grad(ctx, -152, 0, 152, 0, [0, '#fff8ea'], [0.6, paper], [1, '#e6cfae']), {
    ink: 7, shade: 1.6,
    inside() {
      for (let i = 0; i < 22; i++) {
        const x = -140 + (i % 6) * 56 + (Math.floor(i / 6) % 2) * 28, y = -182 + Math.floor(i / 6) * 48;
        b.at(x, y, i, () => { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI; b.line(k % 2 ? '#f0a497' : '#7fc7b4', 4, -Math.cos(a) * 9, -Math.sin(a) * 9, Math.cos(a) * 9, Math.sin(a) * 9); } });
      }
      b.flat(P.box(-160, -210, 320, 26), 'rgba(80, 40, 60, .25)');
    },
  });
  if (!lidOnly) b.solid(P.box(-26, -206, 52, 208), red, { ink: 5.5, inside() { b.flat(P.box(-18, -206, 9, 208), 'rgba(255,255,255,.35)'); } });
  if (lid) b.at(lid.x, lid.y, lid.a, () => {
    b.solid(P.box(-168, -262, 336, 62, 9), grad(ctx, 0, -262, 0, -200, [0, '#fffaf0'], [1, '#f3dfc0']), { ink: 7 });
    b.solid(P.box(-26, -262, 52, 62), red, { ink: 5.5 });
    b.solid(P.box(-168, -240, 336, 0), red, { ink: 0 });
    // Bow
    if (bow <= 0.02) return;
    b.ctx.translate(0, -266 * (1 - bow)); b.ctx.scale(bow, bow);
    const s = wob(t, 1) * 0.03;
    for (const k of [-1, 1]) {
      b.at(0, -266, k * (0.32 + s), () => b.solid(P.poly([[0, -8], [k * 92, 30], [k * 78, 44], [k * 100, 62], [k * 40, 46]], 5), dark(red, 0.18), { ink: 5.5 }));
      b.at(0, -272, k * s, () => {
        b.solid(P.d(`M0 0 C${k * 30} -76 ${k * 132} -96 ${k * 136} -40 C${k * 140} 14 ${k * 50} 22 0 0 Z`), red, { ink: 6, inside() { b.stroke(P.line(k * 34, -28, k * 74, -58, k * 108, -46), 'rgba(255,255,255,.45)', 8); } });
        b.solid(P.d(`M${k * 26} -10 C${k * 48} -40 ${k * 98} -52 ${k * 102} -30 C${k * 104} -8 ${k * 60} 2 ${k * 26} -10 Z`), '#8f1322', { ink: 5, shade: 0 });
      });
    }
    b.solid(P.box(-24, -298, 48, 46, 14), '#ff4a44', { ink: 6 });
  });
  // Tag on a string with the name
  if (name && !lidOnly) b.at(-58, -204, 0.02 + swing + Math.sin(t * 1.6) * 0.025, () => {
    b.at(0, 0, 0, () => {
      const w = 236 * tagSize, h = 104 * tagSize;
      b.stroke(P.d('M40 -34 C20 -20 0 -10 -18 24'), INK, 7); b.stroke(P.d('M40 -34 C20 -20 0 -10 -18 24'), '#ffd257', 3.5);
      b.at(-20, 26, -0.1, () => {
        b.flat(P.box(-w * 0.62 + 8, 6, w, h, 14), 'rgba(40, 14, 30, .35)');
        b.solid(P.poly([[-w * 0.62, 18], [-w * 0.62 + 24, -4], [w * 0.38, -4], [w * 0.38, h - 6], [-w * 0.62, h - 6]], 12), '#ffffff', { ink: 6, shade: 0.7, inside() { b.stroke(P.box(-w * 0.62 + 12, 7, w - 24, h - 24, 9), '#e9b9a4', 3); } });
        b.solid(P.oval(-w * 0.62 + 26, 14, 8), '#8d5a3c', { ink: 4, shade: 0 });
        label(ctx, name, -w * 0.11, h * 0.47, { size: 78 * tagSize, max: w - 50, font: HAND, color: '#b3121f', min: 18 });
      });
    });
  });
}

/* ---------- Tree ---------- */

const TIERS = [[0, 330, 1.0], [150, 300, 0.92], [300, 262, 0.8], [445, 222, 0.66], [580, 178, 0.52], [700, 130, 0.38]];

function treeStill(ctx, light) {
  const b = brush(ctx, light);
  b.solid(P.poly([[-84, -96], [84, -96], [66, 0], [-66, 0]], 10), '#a8472f', { ink: 7, inside() { for (let y = -84; y < 0; y += 18) b.line('#7c2f1f', 5, -90, y, 90, y); } });
  b.solid(P.box(-26, -170, 52, 90), '#6b4028', { ink: 6 });
  TIERS.forEach(([y, w, k], n) => {
    const base = -120 - y, top = base - 250 * (0.72 + k * 0.36), pts = [];
    const teeth = 9 - n;
    for (let i = 0; i <= teeth; i++) { const q = i / teeth * 2 - 1; pts.push([q * w, base + (1 - q * q) * 34 + (i % 2 ? 26 : 0)]); }
    const p = new Path2D();
    p.moveTo(0, top);
    p.bezierCurveTo(-w * 0.2, top + 110, -w * 0.62, base - 74, -w - 10, base + 2);
    for (let i = 1; i < pts.length; i++) { const [x, yy] = pts[i], [px, py] = pts[i - 1]; p.quadraticCurveTo((x + px) / 2 + 4, Math.max(yy, py) + 26, x, yy); }
    p.bezierCurveTo(w * 0.62, base - 74, w * 0.2, top + 110, 0, top);
    p.closePath();
    b.solid(p, grad(ctx, 0, top, 0, base + 60, [0, '#2f9d63'], [0.6, '#1f7a50'], [1, '#125a40']), {
      ink: 7, shade: 2.2,
      inside() {
        for (let i = 0; i < 70 * k + 18; i++) {
          const q = rnd(i * 3 + n * 50) * 2 - 1, v = rnd(i * 7 + n * 31), yy = mix(top + 60, base + 40, v), x = q * w * mix(0.12, 1, v);
          b.stroke(P.line(x, yy, x + q * 10, yy + 12, x + q * 24, yy + 20), i % 3 ? 'rgba(10, 62, 48, .55)' : 'rgba(132, 224, 150, .5)', 4.5);
        }
        b.flat(P.d(`M${-w - 40} ${base + 90} L${w + 40} ${base + 90} L${w + 40} ${base + 8} C${w * 0.3} ${base + 50} ${-w * 0.3} ${base + 50} ${-w - 40} ${base + 8} Z`), 'rgba(8, 34, 48, .3)');
      },
    });
  });
  // Beads
  for (const [y, w, d] of [[-196, 268, 62], [-352, 236, 56], [-500, 196, 48], [-640, 152, 40], [-770, 106, 30]]) {
    for (let i = 0; i <= 18; i++) { const q = i / 18 * 2 - 1; b.solid(P.oval(q * w * 0.94, y + (1 - q * q) * d + q * 12, 6.5), i % 2 ? '#ffd257' : '#ff8d5c', { ink: 3, shade: 0.3 }); }
  }
  // Toys
  const ball = (x, y, r, c) => { b.line('#ffd257', 4, x, y - r - 12, x, y - r); b.solid(P.oval(x, y, r), c, { ink: 5.5, shade: 0.9, inside() { b.flat(P.oval(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.2, -0.6), 'rgba(255,255,255,.85)'); b.stroke(P.d(`M${x - r} ${y + r * 0.3} Q${x} ${y + r * 0.75} ${x + r} ${y + r * 0.1}`), 'rgba(255,255,255,.4)', 5); } }); b.solid(P.box(x - 7, y - r - 8, 14, 11, 3), '#e6b04a', { ink: 3.5, shade: 0 }); };
  ball(-206, -124, 32, '#e4262f'); ball(-60, -92, 28, '#3b8cff'); ball(140, -108, 34, '#ffb03a'); ball(244, -146, 24, '#b06bff');
  ball(-150, -276, 28, '#ffb03a'); ball(56, -250, 31, '#e4262f'); ball(180, -292, 25, '#36c9b8');
  ball(-90, -420, 27, '#b06bff'); ball(104, -430, 28, '#3b8cff'); ball(-20, -560, 25, '#ffb03a'); ball(-94, -588, 20, '#36c9b8'); ball(78, -606, 22, '#e4262f'); ball(10, -742, 19, '#ff7ad1');
  // Gingerbread man, candy cane, snowflake, tiny Cybersleigh
  b.at(-8, -168, 0.08, () => {
    b.solid(P.blob([[-13, -52], [13, -52], [20, -30], [40, -30], [40, -12], [18, -8], [26, 26], [8, 30], [0, 10], [-8, 30], [-26, 26], [-18, -8], [-40, -12], [-40, -30], [-20, -30]]), '#c9813f', { ink: 5.5 });
    b.solid(P.oval(0, -46, 19), '#c9813f', { ink: 5.5 }); b.flat(P.oval(-7, -48, 3.5), INK); b.flat(P.oval(7, -48, 3.5), INK); b.stroke(P.line(-7, -39, 0, -34, 7, -39), '#ffffff', 3.5);
    for (const y of [-18, -4]) b.flat(P.oval(0, y, 4), '#ffffff');
  });
  for (const [x, y, a] of [[-262, -196, -0.2], [148, -186, 0.25], [-164, -512, 0.1]]) b.at(x, y, a, () => { const p = P.d('M0 44 V-10 C0 -36 32 -36 32 -12'); b.stroke(p, INK, 19); b.stroke(p, '#ffffff', 10); ctx.save(); ctx.setLineDash([9, 11]); ctx.lineCap = 'butt'; b.stroke(p, '#e4262f', 10); ctx.restore(); });
  for (const [x, y, r] of [[6, -348, 26], [150, -520, 20], [-190, -392, 20]]) for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + 0.3; b.line(INK, 10, x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r); } 
  for (const [x, y, r] of [[6, -348, 26], [150, -520, 20], [-190, -392, 20]]) for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + 0.3; b.line('#e8f6ff', 5, x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r); }
}

const WIRES = [[-150, 268, 74], [-300, 232, 66], [-452, 192, 58], [-590, 150, 48], [-716, 104, 38]];
function treeLights(b, t, lights) {
  for (const [n, [y, w, d]] of WIRES.entries()) {
    const wire = new Path2D();
    for (let i = 0; i <= 20; i++) { const q = i / 20 * 2 - 1; wire.lineTo(q * w, y + (1 - q * q) * d - q * 14); }
    b.stroke(wire, '#0d3b2f', 5);
    const count = 9 - n;
    for (let i = 0; i < count; i++) {
      const q = (i + 0.5) / count * 2 - 1, x = q * w, yy = y + (1 - q * q) * d - q * 14 + 9, c = BULBS[(i + n * 2) % 5];
      // Slow waves, never a strobe
      const on = lights * (0.35 + 0.65 * ease(0.5 + 0.9 * Math.sin(t * 2.1 + (i + n * 2) % 5 * 1.26)));
      b.solid(P.oval(x, yy, 8, 11), mixHex(c, on), { ink: 3.5, shade: 0 });
      b.flat(P.oval(x - 2, yy - 3, 3, 4), fade('#ffffff', 0.4 + on * 0.5));
      b.glow(x, yy, 62, c, 0.55 * on);
    }
  }
}
const mixHex = (c, on) => (on > 0.55 ? lite(c, (on - 0.55) * 0.9) : dark(c, (0.55 - on) * 0.9));

function star(b, t, lights) {
  b.glow(0, -1010, 230, '#ffd878', 0.55 * lights * (0.85 + 0.15 * Math.sin(t * 2.4)));
  const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 31 : 68; pts.push([Math.cos(a) * r, -1010 + Math.sin(a) * r]); }
  b.solid(P.poly(pts, 5), '#ffd257', { ink: 7, inside() { for (let i = 0; i < 5; i++) b.flat(P.poly([[0, -1010], pts[i * 2], pts[i * 2 + 1]]), 'rgba(255, 246, 200, .75)'); } });
}

// (0, 0) is the middle of the pot bottom, 700 wide and 1080 high
export function tree(ctx, t, { lights = 1, stage, id = 'tree', light, scale = 1 } = {}) {
  const b = brush(ctx, light);
  b.ground(0, 0, 330, 44, 0.5);
  if (stage) stage.layer(ctx, id, -360, -1090, 720, 1100, (c) => treeStill(c, light), scale); else treeStill(ctx, light);
  treeLights(b, t, lights);
  star(b, t, lights);
}

/* ---------- Furniture ---------- */

// (0, 0) is the middle of the hearth on the floor, 520 wide, 600 high to the mantel; the wall part goes higher
function fireplaceStill(ctx, light) {
  const b = brush(ctx, light);
  b.solid(P.box(-170, -2300, 340, 1760), '#6a4a5e', { ink: 7, shade: 1, inside() { bricks(b, -170, -2300, 340, 1760, '#573b50'); } });
  b.solid(P.box(-230, -556, 460, 560, 6), '#8a5a5a', { ink: 7, shade: 1, inside() { bricks(b, -230, -556, 460, 560, '#6f4549'); } });
  b.solid(P.d('M-140 4 V-290 C-140 -392 140 -392 140 -290 V4 Z'), '#170f1d', { ink: 8, shade: 0, inside() { b.flat(P.d('M-140 4 V-290 C-140 -392 140 -392 140 -290 V4 Z'), grad(ctx, 0, -360, 0, 0, [0, '#120b18'], [1, '#4a1d16'])); } });
  b.solid(P.box(-262, -20, 524, 30, 6), '#5a4356', { ink: 7 });
  b.solid(P.box(-272, -598, 544, 46, 10), '#8d5b3b', { ink: 7, inside() { b.line('#b57d52', 6, -260, -588, 260, -588); b.line('#6d4129', 4, -220, -572, 120, -570); } });
  // Fir garland on the mantel
  const g = []; for (let i = 0; i <= 16; i++) g.push([-262 + i * 33, -604 - (i % 2) * 16]); for (let i = 16; i >= 0; i--) g.push([-262 + i * 33, -556 + Math.abs(Math.sin(i * 0.9)) * 30]);
  b.solid(P.tufts(g, 0.3), '#1f7a50', { ink: 6, inside() { for (let i = 0; i < 60; i++) b.line(i % 2 ? '#2f9d63' : '#125a40', 4.5, -256 + rnd(i) * 512, -606 + rnd(i * 3) * 70, -250 + rnd(i) * 512, -592 + rnd(i * 3) * 70); } });
  for (const x of [-190, -60, 70, 200]) b.solid(P.oval(x, -566, 12), '#e4262f', { ink: 4.5 });
  // Stockings
  [[-176, '#e4262f'], [-72, '#2c9a78'], [118, '#e4262f']].forEach(([x, c], i) => b.at(x, -540, (i - 1) * 0.05, () => {
    b.solid(P.d('M-26 0 H30 V74 C30 96 62 92 66 116 C68 140 34 142 10 134 C-18 126 -26 108 -26 84 Z'), c, { ink: 6 });
    b.solid(P.box(-34, -10, 72, 34, 9), '#f6f3ec', { ink: 5.5 }); b.flat(P.oval(44, 118, 13, 11), 'rgba(255,255,255,.3)');
  }));
}
function bricks(b, x, y, w, h, c) {
  for (let r = 0; r * 38 < h; r++) { b.line(c, 5, x, y + r * 38, x + w, y + r * 38); for (let i = 0; i * 84 < w + 84; i++) b.line(c, 5, x + i * 84 - (r % 2) * 42, y + r * 38, x + i * 84 - (r % 2) * 42, y + r * 38 + 38); }
}
function fire(b, t, power) {
  if (power <= 0) return;
  const { ctx } = b;
  b.glow(0, -90, 480, '#ff8a2e', 0.5 * power * (0.9 + 0.1 * wob(t * 5)), 420);
  for (const [a, y] of [[0.14, -24], [-0.16, -26], [0.02, -48]]) b.at(0, y, a, () => { b.solid(P.box(-92, -17, 184, 34, 16), '#6b4028', { ink: 5.5 }); b.solid(P.oval(-88, 0, 10, 16), '#c98f5c', { ink: 4.5, shade: 0 }); });
  for (const [s, c, k] of [[1, '#ff5a1f', 0], [0.74, '#ff9d2e', 1], [0.46, '#ffe27a', 2], [0.22, '#fffbe0', 3]]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-86 * s, -36);
    for (let i = 0; i < 5; i++) { const x0 = (-86 + i * 34.4) * s, h = (120 + 74 * Math.sin(t * (6 + i * 1.3) + i * 2 + k) + (i === 2 ? 70 : 0)) * s * power; ctx.quadraticCurveTo(x0 + 2 * s, -36 - h * 0.6, x0 + 17 * s + Math.sin(t * 7 + i) * 7, -40 - h); ctx.quadraticCurveTo(x0 + 32 * s, -36 - h * 0.5, x0 + 34.4 * s, -36); }
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 9; i++) { const k = (t * 0.55 + rnd(i)) % 1; ctx.globalAlpha = (1 - k) * power; b.flat(P.oval(Math.sin(i * 3 + t * 2) * 70 * k + (rnd(i * 3) - 0.5) * 110, -80 - k * 240, 4), '#ffd28a'); ctx.globalAlpha = 1; }
}
export function fireplace(ctx, t, { power = 1, stage, id = 'fireplace', light, candles = 1 } = {}) {
  const b = brush(ctx, light);
  if (stage) stage.layer(ctx, id, -290, -2300, 580, 2320, (c) => fireplaceStill(c, light)); else fireplaceStill(ctx, light);
  fire(b, t, power);
  for (const [x, h, i] of [[-220, 70, 0], [-178, 48, 1], [224, 62, 2]]) {
    b.solid(P.box(x - 14, -612 - h, 28, h + 10, 5), '#f6ead2', { ink: 5 });
    if (candles) { b.flat(P.oval(x + wob(t * 3, i) * 2, -630 - h, 6, 14), '#ffd257'); b.flat(P.oval(x, -625 - h, 3, 7), '#ffffff'); b.glow(x, -630 - h, 90, '#ffb347', 0.5 * candles); }
  }
}

// (0, 0) is the middle of the sill, 330 wide, 480 high; outside(ctx) draws the view, coordinates of the window
export function windowPane(ctx, t, { outside, light, snowfall = true, w = 330, h = 480 } = {}) {
  const b = brush(ctx, light);
  const pane = P.box(-w / 2, -h, w, h, 6);
  ctx.save(); ctx.clip(pane);
  ctx.fillStyle = grad(ctx, 0, -h, 0, 0, [0, '#0e1a44'], [1, '#3a5a9c']); ctx.fillRect(-w / 2, -h, w, h);
  if (outside) outside(ctx); else {
    for (let i = 0; i < 26; i++) b.flat(P.oval((rnd(i) - 0.5) * w, -h + rnd(i * 5) * h * 0.6, 1.5 + rnd(i * 3) * 2), 'rgba(255,255,255,.8)');
    b.glow(w * 0.22, -h * 0.76, 150, '#fff1c9', 0.5); b.flat(P.oval(w * 0.22, -h * 0.76, 34), '#fff4d6'); b.flat(P.oval(w * 0.22 + 12, -h * 0.76 - 8, 30), '#1a2a5e');
    b.flat(P.d(`M${-w} 0 V-110 C${-w * 0.3} -190 ${w * 0.1} -80 ${w} -150 V0 Z`), '#8fb1e0');
    for (const [x, y, s] of [[-96, -100, 1], [30, -86, 0.8], [112, -112, 0.7]]) b.at(x, y, 0, () => { b.flat(P.box(-34, -44, 68, 46), '#4a3352'); b.flat(P.poly([[-46, -42], [0, -86], [46, -42]]), '#eaf4ff'); b.flat(P.box(-14, -32, 26, 24, 3), '#ffcf6b'); b.glow(0, -20, 60, '#ffb347', 0.5); }, s);
    b.flat(P.d(`M${-w} 0 V-46 C${-w * 0.2} -80 ${w * 0.3} -30 ${w} -60 V0 Z`), '#dcebff');
  }
  if (snowfall) for (let i = 0; i < 26; i++) { const k = (rnd(i) + t * (0.08 + rnd(i * 3) * 0.08)) % 1; b.flat(P.oval((rnd(i * 7) - 0.5) * w + Math.sin(t + i) * 10, -h + k * h, 2.5 + rnd(i * 9) * 3), 'rgba(255,255,255,.9)'); }
  ctx.fillStyle = 'rgba(200, 225, 255, .12)'; ctx.fill(P.poly([[-w / 2, -h * 0.5], [w * 0.1, -h], [w * 0.3, -h], [-w / 2, -h * 0.2]]));
  ctx.restore();
  for (const [c, l] of [[INK, 26], ['#d9c8c0', 14]]) { b.stroke(pane, c, l); b.line(c, l * 0.8, 0, -h, 0, 0); b.line(c, l * 0.8, -w / 2, -h * 0.55, w / 2, -h * 0.55); }
  b.solid(P.box(-w / 2 - 34, -8, w + 68, 34, 7), '#e6d6cc', { ink: 6 });
  b.solid(P.tufts([[-w / 2 - 6, -6], [-w / 4, -22], [0, -12], [w / 4, -24], [w / 2 + 6, -6]], 0.2), '#ffffff', { ink: 0, shade: 0 });
}

export function curtains(b, w = 330, h = 480) {
  for (const k of [-1, 1]) {
    const x = k * (w / 2 + 18);
    b.solid(P.d(`M${x - k * 26} ${-h - 56} C${x - k * 60} ${-h * 0.5} ${x + k * 20} ${-h * 0.42} ${x + k * 24} -150 C${x - k * 6} -70 ${x - k * 6} 0 ${x - k * 20} 74 H${x + k * 100} C${x + k * 84} -60 ${x + k * 90} ${-h * 0.6} ${x + k * 86} ${-h - 56} Z`), '#8f2f4a', { ink: 7, shade: 1.2, inside() { for (const q of [18, 44, 70]) b.stroke(P.line(x + k * q, -h - 40, x + k * (q - 14), -h * 0.5, x + k * (q + 4), 70), '#6d2038', 6); } });
    b.solid(P.box(x + (k < 0 ? -66 : -8), -160, 74, 22, 9), '#ffd257', { ink: 5 });
  }
  b.solid(P.box(-w / 2 - 130, -h - 74, w + 260, 22, 11), '#c08a4a', { ink: 6 });
  for (const k of [-1, 1]) b.solid(P.oval(k * (w / 2 + 136), -h - 63, 18), '#e0ab60', { ink: 6 });
}

// (0, 0) is the middle of the table on the floor, 330 wide, 300 high. cookies: how many are left, crumbs after a bite
export function cookieTable(ctx, t, { cookies = 4, milk = 1, crumbs = 0, light } = {}) {
  const b = brush(ctx, light);
  b.ground(0, 2, 190, 26);
  for (const x of [-120, 104]) b.bar('#7a4a30', 18, x, -250, x * 1.06, -4);
  b.solid(P.box(-168, -286, 336, 34, 12), '#a9683f', { ink: 7 });
  b.solid(P.d('M-128 -290 H86 L70 -236 L46 -258 L18 -232 L-12 -258 L-40 -232 L-68 -258 L-98 -236 Z'), '#f6f3ec', { ink: 5.5, inside() { b.line('#e4262f', 5, -140, -272, 100, -272); } });
  // Milk
  b.at(112, -286, 0, () => {
    b.ctx.save(); b.ctx.globalAlpha *= 0.4; b.flat(P.poly([[-30, -96], [30, -96], [24, 0], [-24, 0]], 5), '#cfeaff'); b.ctx.restore();
    if (milk > 0) b.flat(P.poly([[-29 + (1 - milk) * 4, -80 * milk], [29 - (1 - milk) * 4, -80 * milk], [23, -3], [-23, -3]], 4), '#ffffff');
    b.stroke(P.poly([[-31, -98], [31, -98], [24, 0], [-24, 0]], 5), INK, 5.5); b.line('rgba(255,255,255,.9)', 5, -19, -84, -15, -24);
  });
  // Plate
  b.solid(P.oval(-34, -292, 88, 15), '#ffffff', { ink: 5.5 });
  const spots = [[-74, -306], [-26, -308], [18, -304], [-46, -334], [0, -334]];
  for (let i = 0; i < cookies; i++) cookie(b, ...spots[i], 1);
  if (crumbs) for (let i = 0; i < 9; i++) b.flat(P.oval(-90 + rnd(i) * 120, -302 + rnd(i * 5) * 12, 3 + rnd(i * 3) * 3), '#a5672f');
  // Note for Santa
  b.at(-150, -290, -0.12, () => { b.solid(P.poly([[-6, -70], [40, -62], [34, 0], [-12, -4]], 3), '#fffbe9', { ink: 4.5 }); b.line('#8d97b8', 3, 2, -52, 30, -47); b.line('#8d97b8', 3, 0, -38, 28, -33); b.line('#e4262f', 3.5, 4, -20, 18, -18); });
}
export function cookie(b, x, y, s = 1, bitten = 0) {
  b.at(x, y, x * 0.1, () => {
    const bites = [[24, -12, 13], [30, 4, 11], [12, -20, 9]];
    if (bitten) { const p = new Path2D(); p.rect(-60, -60, 120, 120); for (const [q, w, r] of bites) { p.moveTo(q + r, w); p.arc(q, w, r, 0, TAU); } b.ctx.clip(p, 'evenodd'); }
    b.solid(P.oval(0, 0, 29, 20), '#d3914d', { ink: 5, inside() { for (let i = 0; i < 6; i++) b.flat(P.oval(-18 + rnd(i + x) * 36, -10 + rnd(i * 5 + x) * 20, 4.5, 3.5), '#6b3b1e'); } });
    if (bitten) { b.ctx.clip(P.oval(0, 0, 32, 23)); for (const [q, w, r] of bites) b.stroke(P.oval(q, w, r + 1), INK, 5); }
  }, s);
}

// Rubber duck on the floor; squash 0..1 while a foot stands on it
export function duck(ctx, t, { squash = 0, light } = {}) {
  const b = brush(ctx, light);
  b.ground(0, 2, 60, 10);
  b.at(0, 0, 0, () => {
    b.solid(P.d('M-52 -34 C-58 -12 -40 0 -4 0 C34 0 52 -14 50 -38 C40 -48 26 -44 18 -40 C-6 -30 -30 -34 -52 -34 Z'), '#ffd02e', { ink: 6 });
    b.solid(P.oval(22, -62, 29, 27), '#ffd02e', { ink: 6 });
    b.solid(P.d('M46 -66 C60 -72 74 -64 76 -56 C64 -46 52 -48 46 -52 Z'), '#ff7a2e', { ink: 5 });
    b.flat(P.oval(30, -70, 5, 6), INK); b.flat(P.oval(32, -72, 2), '#ffffff');
    b.stroke(P.line(-30, -26, -14, -14, 6, -22), '#d99e12', 5);
  }, 1 + squash * 0.45, 1 - squash * 0.5);
}

// Sleeping ginger cat, 260 wide. eye 0 shut .. 1 wide, look -1..1, purr shakes it
export function cat(ctx, t, { eye = 0, look = 0, tail = 1, happy = 0, light } = {}) {
  const b = brush(ctx, light), F = '#f2953c', D = '#c96a1f';
  const br = Math.sin(t * 1.7) * 3;
  b.ground(0, 2, 160, 20);
  const w = Math.sin(t * (eye > 0.3 ? 5 : 1.1)) * 14 * tail;
  const tl = P.d(`M-96 -22 C-170 -8 ${-176 + w} -70 ${-128 + w} -84`);
  b.stroke(tl, INK, 38); b.stroke(tl, F, 26); b.stroke(P.d(`M${-150 + w} -64 L${-128 + w} -84`), '#fff3e2', 26);
  b.solid(P.d(`M-122 -4 C-138 -${70 + br} -84 -${118 + br} -14 -${114 + br} C52 -${112 + br} 88 -72 84 -4 Z`), F, { ink: 7, shade: 1.6, inside() { for (const [x, a] of [[-78, -0.3], [-44, -0.12], [-10, 0]]) b.stroke(P.line(x, -126 - br, x + a * 60 + 8, -92, x + a * 40, -70), D, 13); } });
  b.solid(P.box(20, -30, 78, 30, 15), '#fff3e2', { ink: 6 });
  // Head on the paws
  b.at(64, -62 + br * 0.4, 0.06 - eye * 0.06, () => {
    for (const k of [-1, 1]) { b.solid(P.poly([[k * 52, -26], [k * 46, -72], [k * 12, -46]], 8), F, { ink: 6 }); b.flat(P.poly([[k * 44, -38], [k * 41, -58], [k * 24, -46]], 4), '#ffb7a0'); }
    b.solid(P.oval(0, 0, 60, 49), F, { ink: 7, shade: 1.1, inside() { b.flat(P.oval(4, 30, 34, 26), '#fff3e2'); for (const x of [-14, 0, 14]) b.line(D, 8, x, -54, x * 0.8, -30); } });
    for (const k of [-1, 1]) {
      // One eye opens first: the left one
      const o = happy ? 0 : k < 0 ? clamp(eye * 1.6) : clamp(eye * 1.6 - 0.6);
      if (o < 0.08) { const u = happy ? -9 : 7; b.stroke(P.line(k * 26 - 13, -4, k * 26, -4 + u, k * 26 + 13, -4), INK, 5.5); } else b.solid(P.oval(k * 26, -6, 15, 15 * o), '#c8f25a', { ink: 5, shade: 0, inside() { b.flat(P.oval(k * 26 + look * 6, -6, 5, 13), INK); b.flat(P.oval(k * 26 + look * 6 + 3, -11, 2.5), '#fff'); } });
    }
    b.solid(P.poly([[-7, 10], [7, 10], [0, 18]], 3), '#ff7d86', { ink: 3.5, shade: 0 });
    b.stroke(P.d('M0 18 C0 28 -14 28 -16 20 M0 18 C0 28 14 28 16 20'), INK, 4);
    for (const k of [-1, 1]) for (const q of [-5, 5]) b.line('rgba(255,255,255,.85)', 3, k * 30, 16 + q * 0.6, k * 78, 12 + q * 2.2);
  });
  if (!eye && !happy) for (let i = 0; i < 3; i++) { const k = (t * 0.35 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= Math.sin(k * Math.PI) * 0.9; label(ctx, 'z', 120 + k * 60 + Math.sin(k * 7) * 8, -120 - k * 110, { size: 26 + k * 26, color: '#dfe9ff', font: HAND }); ctx.restore(); }
}

export function armchair(ctx, t, { light } = {}) {
  const b = brush(ctx, light), C = '#2f7f86', D = '#1f5c66';
  b.ground(0, 2, 260, 34);
  for (const x of [-170, 160]) b.bar('#6b4028', 16, x, -40, x * 1.05, -6);
  b.solid(P.d('M-180 -60 C-216 -260 -196 -470 -20 -480 C160 -484 198 -280 176 -60 Z'), D, { ink: 7, shade: 1.6, inside() { for (const [x, y] of [[-80, -380], [0, -400], [80, -380], [-90, -290], [0, -306], [90, -290]]) b.solid(P.oval(x, y, 9), C, { ink: 4 }); } });
  b.solid(P.box(-160, -200, 320, 96, 34), C, { ink: 7 });
  b.solid(P.box(-168, -128, 336, 92, 20), D, { ink: 7 });
  for (const x of [-212, 142]) b.solid(P.box(x, -268, 76, 236, 36), C, { ink: 7, inside() { b.stroke(P.oval(x + 38, -232, 20), D, 6); } });
}

/* ---------- Whole room ---------- */

export function wallpaper(b, x0, x1, top, base, tint = '#3a2a5c') {
  const { ctx } = b;
  ctx.fillStyle = grad(ctx, 0, top, 0, base, [0, dark(tint, 0.45)], [0.6, tint], [1, lite(tint, 0.05)]); ctx.fillRect(x0, top, x1 - x0, base - top);
  for (let x = x0 - (x0 % 90), i = 0; x < x1; x += 90, i++) {
    b.flat(P.box(x, top, 45, base - top), 'rgba(255, 220, 255, .025)');
    for (let y = top + (i % 2) * 70, j = 0; y < base - 200; y += 140, j++) b.at(x + 22, y, 0, () => { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI; b.line('rgba(190, 160, 240, .16)', 4, -Math.cos(a) * 13, -Math.sin(a) * 13, Math.cos(a) * 13, Math.sin(a) * 13); } });
  }
  // Panels
  b.flat(P.box(x0, base - 190, x1 - x0, 190), dark(tint, 0.2));
  b.solid(P.box(x0 - 20, base - 206, x1 - x0 + 40, 26), lite(tint, 0.16), { ink: 6, shade: 0.4, rim: 0 });
  for (let x = x0 + 30; x < x1; x += 210) b.solid(P.box(x, base - 152, 170, 104, 5), dark(tint, 0.08), { ink: 4.5, shade: 0.5, rim: 0, inkColor: dark(tint, 0.7) });
  b.solid(P.box(x0 - 20, base - 30, x1 - x0 + 40, 34), lite(tint, 0.1), { ink: 6, shade: 0.4, rim: 0 });
}

function eyesStill(ctx, light) {
  const b = brush(ctx, light), base = 1300;
  wallpaper(b, -300, 1380, -500, base, '#46305f');
  // Floor boards run to the vanishing point
  ctx.fillStyle = grad(ctx, 0, base, 0, 2300, [0, '#7a4630'], [1, '#4a2a2c']); ctx.fillRect(-300, base, 1680, 1200);
  for (let i = -14; i <= 14; i++) { const x = 540 + i * 74; b.line('#3d2123', 5, x, base, 540 + (x - 540) * 5.2, 2400); }
  for (const [y, o] of [[1352, 0], [1430, 1], [1550, 0], [1720, 1], [1940, 0]]) for (let i = -8; i <= 8; i++) { if ((i + o) % 3) continue; const k = (y - base) / 1100 * 4.2 + 1; b.line('#3d2123', 5, 540 + i * 74 * k, y, 540 + (i + 1) * 74 * k, y); }
  for (let i = 0; i < 40; i++) { const y = base + 20 + rnd(i) * 900, x = 540 + (rnd(i * 3) - 0.5) * 1700, l = 40 + rnd(i * 7) * 120; b.line('rgba(255, 190, 130, .12)', 5, x, y, x + (x - 540) * 0.1 + l * 0.2, y + 10); }
  // Rug
  b.solid(P.oval(540, 1604, 560, 190), '#a32a3c', { ink: 8, shade: 0.6, rim: 0, inside() { b.stroke(P.oval(540, 1604, 500, 162), '#ffd9a0', 12); b.stroke(P.oval(540, 1604, 452, 140), '#ffd9a0', 5); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; b.flat(P.poly([[540 + Math.cos(a) * 470, 1604 + Math.sin(a) * 150 - 10], [540 + Math.cos(a) * 490, 1604 + Math.sin(a) * 156], [540 + Math.cos(a) * 470, 1604 + Math.sin(a) * 150 + 10], [540 + Math.cos(a) * 450, 1604 + Math.sin(a) * 144]]), '#ffd9a0'); } } });
  // Fringe is drawn as short strokes along the edge
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; b.line('#ffd9a0', 5, 540 + Math.cos(a) * 566, 1604 + Math.sin(a) * 194, 540 + Math.cos(a) * 584, 1604 + Math.sin(a) * 206); }
}

function sideStill(ctx, light) {
  const b = brush(ctx, light), base = 1470;
  wallpaper(b, -200, 2500, -260, base, '#3b2c62');
  ctx.fillStyle = grad(ctx, 0, base, 0, 2200, [0, '#6d4032'], [1, '#331d28']); ctx.fillRect(-200, base, 2700, 760);
  for (const y of [1500, 1552, 1626, 1724, 1850, 2010]) b.line('#2f1a22', 6, -200, y, 2500, y);
  [[1470, 1500], [1500, 1552], [1552, 1626], [1626, 1724], [1724, 1850], [1850, 2010]].forEach(([a, c], r) => { for (let i = 0; i < 9; i++) { const x = -150 + i * 330 + (r % 2) * 170; b.line('#2f1a22', 5, x, a, x, c); b.line('rgba(255,190,130,.13)', 5, x + 60, (a + c) / 2, x + 190, (a + c) / 2 + 3); } });
  b.solid(P.box(1180, 1530, 1010, 96, 44), '#a32a3c', { ink: 7, shade: 0.5, rim: 0, inside() { b.stroke(P.box(1204, 1546, 962, 64, 30), '#ffd9a0', 7); } });
  // Pictures: a deer selfie and a sleigh sketch
  for (const [x, y, w, h, k] of [[1120, 700, 190, 230, 0], [1360, 760, 150, 180, 1]]) {
    b.solid(P.box(x, y, w, h, 6), '#c08a4a', { ink: 7 }); b.solid(P.box(x + 18, y + 18, w - 36, h - 36, 3), k ? '#9fd0e6' : '#ffe2b0', { ink: 5, shade: 0.6 });
    if (!k) { b.solid(P.oval(x + w / 2, y + h * 0.62, 32, 42), '#a9683f', { ink: 5 }); b.solid(P.oval(x + w / 2, y + h * 0.74, 12, 10), '#e4262f', { ink: 4 }); for (const s of [-1, 1]) { b.stroke(P.d(`M${x + w / 2 + s * 16} ${y + h * 0.42} l${s * 14} -34 m${s * -6} 18 l${s * 22} -6`), INK, 6); b.flat(P.oval(x + w / 2 + s * 13, y + h * 0.56, 4.5), INK); } }
    else { b.flat(P.poly([[x + 30, y + 120], [x + 60, y + 80], [x + 120, y + 116]]), '#5d6a83'); b.line('#2fe6d6', 5, x + 28, y + 128, x + 122, y + 128); }
  }
}

function dust(b, t, n, box) {
  for (let i = 0; i < n; i++) { const x = box[0] + ((rnd(i) * box[2] + t * (6 + rnd(i * 3) * 9)) % box[2]), y = box[1] + ((rnd(i * 5) * box[3] - t * (5 + rnd(i * 7) * 10)) % box[3] + box[3]) % box[3]; b.flat(P.oval(x, y, 1.6 + rnd(i * 9) * 2.4), fade('#ffe6b8', 0.25 + 0.35 * Math.sin(t * 0.9 + i * 2) ** 2)); }
}

// Scales a layer around the vanishing point: near things grow faster on the way to the present
const near = (dolly, depth) => 1 / (1 - clamp(dolly, -0.6, 1) * depth);

export const room = {
  GIFT: { eyes: { x: 540, y: 1660, s: 1.3 }, side: { x: 1650, y: 1594, s: 0.68 } },
  SIDE: { fireplace: 300, window: 830, table: 1130, cat: 1470, tree: 1880, duck: 960 },
  WARM: { x: 10, y: -8, shade: '#1b0f3a', depth: 0.42, rim: '#ffb066', rx: -7, ry: -1 },
  draw(ctx, t, { view = 'eyes', stage, name = '', lights = 1, fire: fp = 1, gift: showGift = true, dolly = 0, giftSwing = 0, glow = 0, cat: catState, duck: duckState, table, outside, actors, dark: night = 1 } = {}) {
    const W = room.WARM, b = brush(ctx, W);
    const still = (id, x, y, w, h, fn, q) => (stage ? stage.layer(ctx, id, x, y, w, h, fn, q) : fn(ctx));
    if (view === 'eyes') {
      const deep = (depth, fn) => { const s = near(dolly, depth); ctx.save(); ctx.translate(540, 1240); ctx.scale(s, s); ctx.translate(-540, -1240); fn(); ctx.restore(); };
      deep(0.2, () => {
        still('eyes-still', -300, -500, 1680, 2800, (c) => eyesStill(c, W), 1);
        b.at(912, 960, 0, () => { windowPane(ctx, t, { outside, light: W, w: 300, h: 470 }); still('eyes-curtains', -300, -570, 600, 660, (c) => curtains(brush(c, W), 300, 470)); });
        b.at(112, 1322, 0, () => fireplace(ctx, t, { power: fp, stage, light: W }), 0.98);
      });
      // Evening: everything beyond the lamps sinks into blue, then lamps add their light
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; const g = ctx.createRadialGradient(540, 1150, 200, 540, 1150, 1500); g.addColorStop(0, '#d8c4e6'); g.addColorStop(0.55, '#8f7fc0'); g.addColorStop(1, '#3d3a86'); ctx.globalAlpha = 0.62 * night; ctx.fillStyle = g; ctx.fillRect(-60, -300, 1200, 2520); ctx.restore();
      b.glow(110, 1200, 760, '#ff8a2e', 0.32 * fp * (0.92 + 0.08 * wob(t * 5)));
      deep(0.32, () => {
        b.glow(560, 900, 760, '#ffc46b', 0.3 * lights);
        b.at(560, 1530, 0, () => tree(ctx, t, { lights, stage, id: 'tree-eyes', light: W, scale: 1.2 }), 1.18);
        // Other presents, a bit in the shade
        still('eyes-gifts', 130, 1330, 830, 270, (cx) => { const b = brush(cx, W); for (const [x, y, w, h, c, r] of [[250, 1560, 170, 150, '#2f6fb8', '#ffd257'], [820, 1570, 190, 120, '#2c8f6a', '#ffffff'], [770, 1470, 110, 110, '#8a4fc0', '#ffd257']]) b.at(x, y, 0, () => { b.ground(0, 4, w * 0.7, 18); b.solid(P.box(-w / 2, -h, w, h, 7), dark(c, 0.12), { ink: 6.5, shade: 1.5 }); b.solid(P.box(-12, -h, 24, h), r, { ink: 4.5 }); b.solid(P.box(-w / 2 - 8, -h - 24, w + 16, 34, 6), c, { ink: 6.5 }); for (const k of [-1, 1]) b.solid(P.blob([[0, -h - 24], [k * 20, -h - 62], [k * 56, -h - 58], [k * 40, -h - 24]]), r, { ink: 5 }); }); });
      });
      if (catState !== null) deep(0.42, () => b.at(890, 1716, 0, () => cat(ctx, t, { ...catState, light: W }), 1.02));
      if (showGift) deep(0.5, () => { const G = room.GIFT.eyes; b.at(G.x, G.y, 0, () => gift(ctx, t, { name, swing: giftSwing, glow: 0.4 + glow, light: { ...W, depth: 0.26 }, tagSize: 1.12 }), G.s); });
      dust(b, t, 34, [60, 300, 960, 1300]);
      return;
    }
    const S = room.SIDE;
    still('side-left', -200, -260, 1354, 2440, (c) => sideStill(c, W)); still('side-right', 1150, -260, 1350, 2440, (c) => sideStill(c, W));
    b.at(S.window, 1090, 0, () => { windowPane(ctx, t, { outside, light: W }); still('side-curtains', -330, -580, 660, 670, (c) => curtains(brush(c, W))); });
    // Moonlight on the floor
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120, 160, 255, .13)'; ctx.fill(P.poly([[700, 1500], [960, 1500], [1180, 1800], [820, 1800]])); ctx.restore();
    b.at(S.fireplace, 1500, 0, () => fireplace(ctx, t, { power: fp, stage, light: W }));
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.5 * night; ctx.fillStyle = '#7a78c8'; ctx.fillRect(-200, -260, 2700, 2440); ctx.restore();
    b.glow(S.fireplace, 1380, 700, '#ff8a2e', 0.34 * fp * (0.92 + 0.08 * wob(t * 5)));
    b.glow(S.tree, 1000, 760, '#ffc46b', 0.3 * lights);
    b.at(S.tree, 1530, 0, () => tree(ctx, t, { lights, stage, id: 'tree-side', light: W }), 0.98);
    b.at(S.cat, 1532, 0, () => { still('side-armchair', -270, -500, 540, 550, (c) => armchair(c, 0, { light: W })); b.at(-10, -196, 0, () => cat(ctx, t, { ...catState, light: W }), 0.95); }, 0.86);
    b.at(S.table, 1536, 0, () => still(`side-table-${table?.cookies ?? 4}-${table?.crumbs ?? 0}`, -200, -420, 400, 450, (c) => cookieTable(c, 0, { ...table, light: W })), 0.95);
    if (showGift) b.at(room.GIFT.side.x, room.GIFT.side.y, 0, () => gift(ctx, t, { name, swing: giftSwing, light: W, tagSize: 1.1 }), room.GIFT.side.s);
    if (duckState !== null) b.at(S.duck, 1572, 0, () => duck(ctx, t, { ...duckState, light: W }));
    if (actors) actors(ctx, b);
    dust(b, t, 40, [0, 500, 2300, 1000]);
  },
};
void stars; void armchair;
