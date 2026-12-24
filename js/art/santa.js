// Modern Santa: red puffer jacket, knitted beanie, visor glasses, headphones on the neck, chunky sneakers.
// (0, 0) is the floor between his feet, he faces right and is about 650 units high.
// draw(ctx, t, pose): every hand and foot is a target point { x, y } in the same units, elbows and knees bend by themselves.
// near is the arm and the leg closer to the viewer, far is the other one.
import { brush, P, INK, TAU, mix, clamp, joint, bendRadius, turn, wob, dark, lite, fade, grad } from '../core/draw.js';

const RED = '#e4262f', RED_DARK = '#9c1424', RED_LIGHT = '#ff5a4e';
const WHITE = '#f6f3ec', WHITE_DARK = '#c5cbe0';
const SKIN = '#f3b893', BEARD = '#f4f6fb', BEARD_DARK = '#b9c4da';
const PANTS = '#36405f', PANTS_FAR = '#262e49', TEAL = '#2fe6d6', GEAR = '#2a3044';

const ARM = 96, LEG = 96;

// brow: [near, far] lift, tilt: [near, far] angle, open: eyelids, pupil: size, mouth: kind
const FACES = {
  calm: { brow: [0, 0], tilt: [-0.05, 0.05], open: 0.9, mouth: 'smile' },
  cool: { brow: [-1, 9], tilt: [0.12, -0.2], open: 0.62, mouth: 'smirk' },
  wow: { brow: [16, 16], tilt: [-0.2, 0.2], open: 1.25, pupil: 0.7, mouth: 'o' },
  shh: { brow: [8, 3], tilt: [-0.16, -0.05], open: 1, mouth: 'pucker' },
  grin: { brow: [8, 8], tilt: [-0.14, 0.14], open: 0.9, mouth: 'grin' },
  joy: { brow: [10, 10], tilt: [-0.2, 0.2], open: 'arc', mouth: 'grin' },
  strain: { brow: [-7, -7], tilt: [0.42, -0.42], open: 'squeeze', mouth: 'teeth' },
  sly: { brow: [-4, 6], tilt: [0.3, -0.24], open: 0.5, mouth: 'smirk' },
  oops: { brow: [13, 13], tilt: [-0.4, 0.4], open: 1.2, pupil: 0.62, mouth: 'wavy' },
  wink: { brow: [3, 13], tilt: [0.02, -0.2], open: [0.95, 'arc'], mouth: 'grin' },
  chew: { brow: [6, 6], tilt: [-0.1, 0.1], open: 'arc', mouth: 'chew' },
};

/* ---------- Head ---------- */

function mouth(b, kind, t) {
  const { ctx } = b;
  if (kind === 'smile') b.line('#7a2a30', 5, 16, 40, 32, 50, 48, 39);
  if (kind === 'smirk') { b.line('#7a2a30', 5.5, 16, 44, 36, 51, 55, 35); b.line('#7a2a30', 4, 53, 32, 58, 35, 57, 40); }
  if (kind === 'pucker') { b.solid(P.oval(36, 45, 7, 8), '#c4545a', { ink: 4, shade: 0 }); }
  if (kind === 'o') b.solid(P.oval(34, 50, 13, 17), '#5b1626', { ink: 4.5, shade: 0, inside: () => b.flat(P.oval(34, 64, 11, 8), '#ef6a70') });
  if (kind === 'wavy') b.stroke(P.d('M14 46 q7 -8 13 0 t13 0 t13 0'), '#7a2a30', 5);
  if (kind === 'grin') b.solid(P.d('M8 36 C22 42 46 42 62 32 C62 60 46 70 32 68 C18 66 8 54 8 36 Z'), '#5b1626', {
    ink: 4.5, shade: 0, inside() { b.flat(P.d('M6 30 L64 28 L62 44 C44 52 24 52 10 46 Z'), '#ffffff'); b.flat(P.oval(36, 68, 17, 10), '#ef6a70'); },
  });
  if (kind === 'teeth') b.solid(P.box(10, 36, 48, 19, 8), '#ffffff', { ink: 4.5, shade: 0, inside() { b.line(INK, 3, 8, 46, 60, 45); for (const x of [22, 34, 46]) b.line(INK, 3, x, 34, x, 58); } });
  if (kind === 'chew') { const k = Math.sin(t * 16) * 3; b.solid(P.oval(34, 47 + k * 0.4, 13 + k, 6 - k * 0.6), '#7a2a30', { ink: 4, shade: 0 }); }
  ctx.lineCap = 'round';
}

function eyes(b, f, t, look) {
  const both = f.open;
  const blink = typeof both === 'number' && (t % 3.9 < 0.12 || (t + 1.7) % 7.3 < 0.11);
  [[5, 14.5], [45, 12.5]].forEach(([x, r], i) => {
    const y = -12;
    f = Array.isArray(both) ? { ...f, open: both[i] } : f;
    if (f.open === 'arc') { b.stroke(P.line(x - r, y + 4, x, y - 14, x + r, y + 4), INK, 6); return; }
    if (f.open === 'squeeze') { const s = i ? -1 : 1; b.stroke(P.line(x - r * s, y - 9, x + r * 0.7 * s, y, x - r * s, y + 9), INK, 6); return; }
    if (blink) { b.stroke(P.line(x - r, y, x, y + 6, x + r, y), INK, 5.5); return; }
    const h = 16 * Math.max(0.35, f.open);
    b.solid(P.oval(x, y, r, Math.min(h, 19)), '#ffffff', {
      ink: 4.5, shade: 0,
      inside() {
        const px = x + 3 + look.x * 7, py = y + 1 + look.y * 6, q = f.pupil ?? 1;
        b.flat(P.oval(px, py, 8.5 * q, 9.5 * q), '#2b6f9e'); b.flat(P.oval(px, py, 5.6 * q, 6.6 * q), INK);
        b.flat(P.oval(px + 3, py - 4, 2.8, 2.8), '#ffffff');
        b.flat(P.box(x - 20, y - 22, 40, 7), 'rgba(30, 20, 60, .22)');
      },
    });
    if (f.open < 0.8) b.stroke(P.line(x - r - 1, y - h * 0.78, x, y - h * 1.12, x + r + 1, y - h * 0.72), INK, 6.5);
  });
}

function visor(b, k, t) {
  const { ctx } = b;
  // k: 1 on the eyes, 0 pushed up on the beanie
  b.at(mix(-4, 0, k), mix(-61, -10, k), mix(-0.1, 0, k), () => {
    b.bar(GEAR, 7, -52, -2, -16, -7);
    const shape = P.poly([[-22, -21], [30, -25], [76, -20], [80, -2], [66, 17], [44, 18], [31, 7], [18, 19], [-8, 20], [-22, 4]], 7);
    const g = ctx.createLinearGradient(-22, -20, 78, 18);
    g.addColorStop(0, '#ff3d9a'); g.addColorStop(0.45, '#8a4dff'); g.addColorStop(1, '#22e0e6');
    b.solid(shape, g, {
      ink: 6, shade: 0.4, rim: 0,
      inside() {
        const s = ((t * 0.35) % 3) * 150 - 40;
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(P.poly([[-4, -30], [12, -30], [-6, 30], [-22, 30]]));
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(P.poly([[s, -30], [s + 14, -30], [s - 6, 30], [s - 20, 30]]));
      },
    });
  }, mix(0.94, 1, k));
}

function head(b, t, pose) {
  const { ctx } = b;
  const f = FACES[pose.face] ?? FACES.calm, look = pose.look ?? { x: 0.3, y: 0 };
  const s = wob(t, 3) * 2 + (pose.swing ?? 0);
  // Hair at the back and the ear
  b.solid(P.tufts([[-46, -34], [-62, -16], [-64, 6], [-58, 28], [-40, 34], [-30, 4]], 0.22), BEARD_DARK, { ink: 5 });
  b.solid(P.oval(6, -2, 61, 66), SKIN, { shade: 0.9 });
  b.solid(P.oval(-44, 2, 13, 18, -0.1), SKIN, { ink: 5 });
  b.line(dark(SKIN, 0.3), 4, -47, -5, -38, 0, -45, 9);
  // Small features move a little when he turns his eyes: the head feels round
  b.at(look.x * 5, look.y * 4, 0, () => {
    b.flat(P.oval(-12, 14, 16, 10), 'rgba(240, 84, 84, .42)');
    b.flat(P.oval(61, 12, 8, 9), 'rgba(240, 84, 84, .42)');
    // Trimmed beard with a sharp chin
    const beard = P.d(`M-52 -16 C-56 14 -50 46 -34 70 C-22 88 ${2 + s} 104 ${24 + s * 1.8} 118 C${44 + s} 104 60 84 66 60 C72 40 70 20 66 10 C60 24 48 30 34 28 C10 26 -10 34 -24 22 C-34 12 -36 -4 -38 -18 Z`);
    b.solid(beard, BEARD, {
      shade: 1.1,
      inside() {
        b.flat(P.d('M-60 20 C-44 60 -10 90 30 124 L-60 130 Z'), fade(BEARD_DARK, 0.55));
        for (const [x, y, l] of [[-40, 22, 22], [-26, 44, 26], [-6, 60, 30], [16, 74, 30], [38, 66, 28], [56, 44, 22]]) b.stroke(P.line(x, y, x - 1, y + l * 0.6, x + 6 + s, y + l), BEARD_DARK, 4.5);
      },
    });
    mouth(b, f.mouth, t);
    // Moustache with curled tips
    const m = f.mouth === 'grin' ? -4 : 0;
    const lip = P.d(`M31 ${22 + m} C44 ${16 + m} 60 ${22 + m} 72 ${30 + m} C80 ${34 + m} 88 ${28 + m} 86 ${18 + m} C96 ${30 + m} 86 ${46 + m} 70 ${44 + m} C54 ${44 + m} 42 ${38 + m} 31 ${33 + m} C20 ${42 + m} 4 ${48 + m} -12 ${46 + m} C-30 ${46 + m} -38 ${32 + m} -30 ${20 + m} C-28 ${30 + m} -20 ${34 + m} -12 ${30 + m} C0 ${20 + m} 16 ${14 + m} 31 ${22 + m} Z`);
    b.solid(lip, '#ffffff', { ink: 5.5, shade: 0.6, inside() { b.line(BEARD_DARK, 3.5, 4, 36 + m, 14, 34 + m, 22, 29 + m); b.line(BEARD_DARK, 3.5, 42, 29 + m, 52, 34 + m, 64, 36 + m); } });
    if ((pose.visor ?? 0) < 0.6) eyes(b, f, t, look);
    // Nose
    b.solid(P.oval(29, 9, 16, 14), '#f58a72', { ink: 5, shade: 0.7 });
    b.flat(P.oval(24, 4, 5, 3.5, -0.5), '#ffd9c9');
    // Eyebrows
    const up = pose.visor > 0.6 ? 6 : 0;
    [[3, -36, 21], [47, -35, 17]].forEach(([x, y, w], i) => b.at(x, y - f.brow[i] - up, f.tilt[i], () => {
      b.solid(P.tufts([[-w, 3], [-w * 0.4, -8], [w * 0.4, -8], [w, 0], [w * 0.5, 7], [-w * 0.5, 8]], 0.18), '#ffffff', { ink: 5, shade: 0.4, rim: 0 });
    }));
  });
  // Beanie: soft top that swings, wide white cuff, pompom
  const q = s * 1.4;
  b.solid(P.tufts([[-58 - q, -132], [-44 - q, -148], [-26 - q, -146], [-18 - q, -128], [-28 - q, -112], [-48 - q, -112]], 0.34), WHITE, { ink: 5.5 });
  b.solid(P.d(`M-56 -44 C-66 -92 ${-58 - q} -122 ${-28 - q} -126 C14 -130 66 -108 68 -46 Z`), RED, {
    shade: 1.2,
    inside() {
      for (const [x, c] of [[-34, -44], [-12, -20], [12, 10], [36, 36]]) b.stroke(P.line(x * 1.1, -46, x * 1.25, -84, c - q * 0.6, -122), RED_DARK, 4.5);
      b.stroke(P.line(-44, -66, -46, -96, -26 - q, -114), fade('#ffffff', 0.35), 7);
    },
  });
  b.solid(P.box(-65, -66, 140, 36, 15), WHITE, { inside() { for (let x = -54; x < 74; x += 13) b.line(WHITE_DARK, 4.5, x, -60, x + 1, -36); } });
  b.solid(P.box(34, -60, 27, 20, 4), GEAR, { ink: 4, shade: 0 });
  b.line(TEAL, 4, 41, -50, 54, -50);
  visor(b, pose.visor ?? 0, t);
}

/* ---------- Arms and legs ---------- */

// The hand looks along +x from the wrist
function hand(b, kind) {
  const finger = (x, y, l, a, w = 15) => b.at(x, y, a, () => b.solid(P.box(-4, -w / 2, l, w, w / 2), WHITE, { ink: 5, shade: 0.5 }));
  if (kind === 'open') { finger(26, -17, 32, -0.5); finger(32, -7, 36, -0.16); finger(33, 5, 35, 0.14); finger(27, 16, 29, 0.46); }
  if (kind === 'point') finger(24, -12, 46, -0.04, 17);
  if (kind === 'pinch') { finger(26, -8, 28, 0.3); finger(20, 12, 28, -0.25); }
  b.solid(P.blob([[-16, -20], [6, -30], [34, -24], [42, 0], [34, 24], [6, 29], [-16, 20]]), WHITE, { ink: 5.5 });
  if (kind === 'fist' || kind === 'hold' || kind === 'thumb') for (const y of [-9, 2, 13]) b.line(WHITE_DARK, 4.5, 21, y, 33, y + 1);
  if (kind === 'point') for (const y of [4, 14]) b.line(WHITE_DARK, 4.5, 20, y, 31, y + 1);
  if (kind === 'thumb') b.at(8, -20, -1.45, () => b.solid(P.box(-6, -10, 40, 20, 10), WHITE, { ink: 5, shade: 0.5 }));
  else if (kind === 'open') b.at(4, -20, -1.1, () => b.solid(P.box(-6, -8, 32, 17, 8), WHITE, { ink: 5, shade: 0.5 }));
  else if (kind !== 'pinch') b.at(10, -15, 0.2, () => b.solid(P.box(-8, -9, 34, 18, 9), WHITE, { ink: 5, shade: 0.5 }));
  b.flat(P.box(-13, -17, 7, 34, 3), TEAL);
  // Knitted cuff
  b.solid(P.box(-34, -24, 24, 48, 8), RED_DARK, { ink: 5.5, inside() { for (const y of [-13, -3, 7, 17]) b.line('#6d0d1b', 3.5, -30, y, -15, y); } });
}

function sleeve(b, from, to, side, far) {
  const e = joint(from, to, ARM, side);
  const color = far ? dark(RED, 0.2) : RED;
  const path = new Path2D(); path.moveTo(from.x, from.y); path.arcTo(e.x, e.y, to.x, to.y, bendRadius(from, e, to, 40)); path.lineTo(to.x, to.y);
  b.stroke(path, INK, 74);
  b.stroke(path, dark(color, 0.3), 62);
  // Quilted puffs from the wrist up to the shoulder
  const puffs = [[e, to, 0.84, 25], [e, to, 0.52, 28.5], [e, to, 0.2, 31], [from, e, 0.82, 32], [from, e, 0.46, 33], [from, e, 0.08, 34]];
  for (const [p, q, k, w] of puffs) {
    const a = Math.atan2(q.y - p.y, q.x - p.x);
    b.at(mix(p.x, q.x, k), mix(p.y, q.y, k), a, () => {
      const c = Math.cos(a), s = Math.sin(a);
      const o = P.oval(0, 0, 25, w);
      b.ctx.fillStyle = color; b.ctx.fill(o);
      b.ctx.save(); b.ctx.clip(o);
      // Light in the world direction although the puff is rotated
      const l = turn(b.L.x, b.L.y, -a);
      b.flat(P.oval(-l.x * 1.4, -l.y * 1.4, 26, w), fade(b.L.shade, b.L.depth * 0.7));
      b.flat(P.oval(l.x * 0.1, l.y * 0.1, 23, w * 0.93), color);
      b.flat(P.oval(l.x * 0.95, l.y * 1.15, 8, w * 0.32), fade(RED_LIGHT, far ? 0.35 : 0.9));
      b.ctx.restore();
      b.stroke(P.line(-22, -w * 0.72, -29, 0, -22, w * 0.72), fade(RED_DARK, 0.9), 4.5);
      void c; void s;
    });
  }
  if (b.L.rim && !far) { b.ctx.save(); b.ctx.translate(b.L.rx * 3.6, b.L.ry * 3.6); b.stroke(path, fade(b.L.rimSoft ?? '#ffffff', 0), 1); b.ctx.restore(); }
  return e;
}

function arm(b, from, to, kind, angle, side, far, hold) {
  const d = Math.hypot(to.x - from.x, to.y - from.y), max = ARM * 2 - 4;
  if (d > max) to = { x: from.x + (to.x - from.x) * max / d, y: from.y + (to.y - from.y) * max / d };
  const e = sleeve(b, from, to, side, far);
  const a = angle ?? Math.atan2(to.y - e.y, to.x - e.x);
  b.at(to.x, to.y, a, () => {
    b.at(18, 0, 0, () => { if (hold?.under) hold.under(b); hand(b, kind ?? 'fist'); if (hold?.over) hold.over(b); });
  });
}

function sneaker(b, far) {
  const up = far ? '#c9cfe2' : '#ffffff';
  b.glow(20, 38, 92, TEAL, 0.32, 24);
  b.solid(P.d('M-31 -18 L24 -22 C30 -2 50 -2 68 12 C80 20 82 28 80 34 L-38 34 C-42 12 -38 -2 -31 -18 Z'), up, {
    inside() {
      b.flat(P.d('M-44 -20 L-12 -20 C-14 4 -20 20 -44 26 Z'), RED);
      b.flat(P.d('M-10 34 C0 16 24 12 40 34 Z'), fade('#8d97b8', 0.55));
      b.flat(P.d('M56 4 C78 10 84 24 82 36 L62 36 C64 22 62 12 56 4 Z'), fade('#8d97b8', 0.45));
    },
  });
  b.solid(P.d('M8 -36 C18 -40 26 -36 28 -24 L34 -6 L18 -10 Z'), RED, { ink: 5 });
  for (const [x, y] of [[20, -10], [29, -4], [39, 1]]) b.line(INK, 4.5, x - 8, y + 5, x + 6, y - 4);
  b.solid(P.box(-45, 24, 130, 20, 9), far ? '#dfe4f2' : WHITE, { ink: 6, shade: 0.4 });
  b.line(TEAL, 5, -34, 35, 74, 35);
  b.line('#d9fffb', 2, -34, 35, 74, 35);
}

function leg(b, hip, foot, far) {
  const ankle = { x: foot.x, y: foot.y - 42 };
  const k = joint(hip, ankle, LEG, -1), color = far ? PANTS_FAR : PANTS;
  b.limb(hip, k, ankle, 52, color);
  if (!far) {
    b.at(k.x + 2, k.y + 4, Math.atan2(ankle.y - k.y, ankle.x - k.x) - Math.PI / 2, () => {
      b.solid(P.box(-26, -52, 28, 34, 6), lite(PANTS, 0.08), { ink: 4, shade: 0.5 }); b.line(TEAL, 4, -20, -42, -6, -42);
    });
  }
  b.at(ankle.x, ankle.y, foot.a ?? 0, () => {
    b.solid(P.box(-29, -34, 56, 22, 8), GEAR, { ink: 5.5 });
    sneaker(b, far);
  });
}

/* ---------- Jacket ---------- */

function jacket(b, t, pose) {
  const { ctx } = b;
  const rows = [18, -34, -86, -136, -182], L = [-84, -97, -101, -95, -72], R = [88, 101, 105, 100, 80];
  const swell = 13 + wob(t, 8) * 1.2;
  const p = new Path2D();
  p.moveTo(L[0], rows[0]);
  for (let i = 1; i < 5; i++) p.quadraticCurveTo(Math.min(L[i - 1], L[i]) - swell, (rows[i - 1] + rows[i]) / 2, L[i], rows[i]);
  p.bezierCurveTo(-60, -218, 66, -220, R[4], rows[4]);
  for (let i = 3; i >= 0; i--) p.quadraticCurveTo(Math.max(R[i + 1], R[i]) + swell, (rows[i + 1] + rows[i]) / 2, R[i], rows[i]);
  p.quadraticCurveTo(0, 34, L[0], rows[0]);
  p.closePath();
  const g = grad(ctx, -110, -180, 110, 30, [0, RED_LIGHT], [0.35, RED], [1, dark(RED, 0.16)]);
  b.solid(P.box(-80, 6, 164, 36, 14), RED_DARK, { inside() { for (let x = -68; x < 80; x += 14) b.line('#6d0d1b', 4, x, 14, x, 38); } });
  b.solid(p, g, {
    ink: 7, shade: 1.9,
    inside() {
      for (let i = 1; i < 5; i++) {
        const y = rows[i];
        b.stroke(P.line(L[i] - 20, y + 2, 4, y + 26, R[i] + 20, y - 2), fade('#6d0d1b', 0.85), 6);
        b.stroke(P.line(L[i] - 8, y + 15, -34, y + 32, 8, y + 34), fade('#ffb09a', 0.5), 7);
        for (const x of [-66, -36, 62]) b.stroke(P.line(x, y + 4 + (1 - (x / 100) ** 2) * 13, x + 4, y - 14 + (1 - (x / 100) ** 2) * 13), fade('#6d0d1b', 0.5), 3.5);
      }
    },
  });
  // Zip, pocket, light strip
  b.stroke(P.line(34, -204, 52, -90, 42, 24), INK, 13);
  b.stroke(P.line(34, -204, 52, -90, 42, 24), '#ffffff', 6);
  ctx.setLineDash([3, 8]); ctx.lineCap = 'butt'; b.stroke(P.line(34, -204, 52, -90, 42, 24), '#8d97b8', 6); ctx.setLineDash([]); ctx.lineCap = 'round';
  b.at(46, -118, 0.1 + wob(t, 2) * 0.08, () => { b.solid(P.box(-5, 0, 10, 22, 4), TEAL, { ink: 4, shade: 0 }); });
  b.stroke(P.line(-54, -28, -34, -6), INK, 16); b.stroke(P.line(-54, -28, -34, -6), TEAL, 6);
  b.solid(P.box(-74, -132, 46, 26, 5), WHITE, { ink: 4.5, shade: 0.5 });
  ctx.save(); ctx.translate(-51, -118); ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = RED_DARK; ctx.fillText('ХО-ХО', 0, 1, 40); ctx.restore();
  void pose;
}

function collar(b, t) {
  b.solid(P.tufts([[-72, -196], [-58, -222], [-28, -234], [10, -238], [46, -232], [72, -216], [80, -194], [58, -176], [24, -168], [-14, -168], [-50, -176]], 0.3), WHITE, {
    shade: 0.9, inside() { for (let i = 0; i < 11; i++) b.stroke(P.line(-60 + i * 13, -188 - (i % 3) * 10, -55 + i * 13, -196 - (i % 3) * 10, -50 + i * 13, -188 - (i % 3) * 10), WHITE_DARK, 4); },
  });
  // Headphones around the neck
  b.stroke(P.d('M-62 -196 C-46 -160 52 -158 74 -196'), INK, 21); b.stroke(P.d('M-62 -196 C-46 -160 52 -158 74 -196'), GEAR, 10);
  for (const [x, r] of [[-60, 24], [74, 19]]) {
    b.solid(P.oval(x, -194, r, 29, x < 0 ? 0.2 : -0.2), GEAR);
    b.stroke(P.oval(x, -194, r - 9, 17, x < 0 ? 0.2 : -0.2), blend2(t), 5);
  }
}
const blend2 = (t) => (Math.sin(t * 2) > -0.95 ? TEAL : '#bafff8');

/* ---------- Poses ---------- */

// Feet of a walk: phase grows by 1 per two steps
function stride(phase, long, lift) {
  const p = phase - Math.floor(phase);
  const back = p < 0.55;
  const k = back ? p / 0.55 : (p - 0.55) / 0.45, e = k * k * (3 - 2 * k);
  return { x: back ? mix(long, -long, k) : mix(-long, long, e), y: back ? 0 : -Math.sin(e * Math.PI) * lift, a: back ? (k > 0.8 ? (k - 0.8) * 1.6 : k < 0.12 ? -(0.12 - k) * 2.4 : 0) : mix(0.34, -0.28, e) };
}

export const santa = {
  FACES: Object.keys(FACES),
  // Base pose for a mode; scenes change single fields: { ...santa.pose('walk', { walk }), face: 'wow' }
  pose(mode, { walk = 0, t = 0 } = {}) {
    const s = Math.sin(walk * TAU);
    if (mode === 'walk') return {
      hipY: -214 - Math.abs(Math.cos(walk * TAU)) * 10, lean: 0.07, head: Math.sin(walk * TAU * 2) * 0.03, swing: s * 4, face: 'cool',
      footNear: { ...stride(walk, 74, 46) }, footFar: { ...stride(walk + 0.5, 74, 46) },
      near: { x: -64 - s * 74, y: -248 - Math.abs(s) * 16 }, far: { x: 78 + s * 66, y: -252 - Math.abs(s) * 16 },
    };
    if (mode === 'tiptoe') {
      const a = stride(walk, 62, 96), b2 = stride(walk + 0.5, 62, 96), tip = (f) => ({ x: f.x, y: f.y - 14, a: f.y < -4 ? 0.5 : 0.3 });
      return {
        hipY: -196 - Math.abs(Math.cos(walk * TAU)) * 22, lean: 0.24 + s * 0.03, head: -0.12, swing: s * 3, face: 'sly',
        footNear: tip(a), footFar: tip(b2), near: { x: 34, y: -330 + s * 14 }, far: { x: 142, y: -346 - s * 14 }, handNear: 'pinch', handFar: 'pinch', angNear: 0.9, angFar: 0.9, farFront: true,
      };
    }
    if (mode === 'sit') return {
      hipY: -96, lean: -0.1, head: 0.05, face: 'cool', footNear: { x: 150, y: -18, a: -0.25 }, footFar: { x: 172, y: -26, a: -0.25 },
      near: { x: 96, y: -196 }, far: { x: 150, y: -204 }, farFront: true,
    };
    if (mode === 'jump') return {
      hipY: -260, lean: 0.1, head: -0.1, face: 'joy', swing: -9, footNear: { x: -66, y: -90, a: 0.7 }, footFar: { x: 62, y: -70, a: -0.2 },
      near: { x: -120, y: -520 }, far: { x: 150, y: -540 }, handNear: 'open', handFar: 'open',
    };
    if (mode === 'stuck') return {
      hipY: -60, lean: Math.sin(t * 9) * 0.05, head: Math.sin(t * 9 + 1) * 0.08, face: 'strain', near: { x: -118, y: -150 }, far: { x: 126, y: -150 }, handNear: 'open', handFar: 'open', angNear: 2.6, angFar: 0.5, noLegs: true,
    };
    return { hipY: -224, lean: 0, head: 0, face: 'calm', footNear: { x: -36, y: 0 }, footFar: { x: 40, y: -6 }, near: { x: -96, y: -236 }, far: { x: 110, y: -240 } };
  },

  // pose: { hipX, hipY, lean, head, face, look, visor, near, far, handNear, handFar, angNear, angFar, elbowNear, elbowFar,
  //   footNear, footFar, holdNear, holdFar, farFront, noLegs, swing, squash, flip, light }
  draw(ctx, t, pose = {}) {
    const q = { ...santa.pose(pose.mode ?? 'stand', { walk: pose.walk, t }), ...pose };
    const flip = q.flip ? -1 : 1;
    const l = { ...q.light };
    if (flip < 0) { if (l.x != null) l.x = -l.x; else l.x = 12; if (l.rx != null) l.rx = -l.rx; }
    const b = brush(ctx, l);
    ctx.save();
    const sq = q.squash ?? 0;
    ctx.scale(flip * (1 + sq * 0.6), 1 - sq);
    const breath = Math.sin(t * 2.2) * 1.6;
    const hip = { x: q.hipX ?? 0, y: q.hipY };
    const at = (x, y) => { const v = turn(x, y, q.lean); return { x: hip.x + v.x, y: hip.y + v.y }; };
    const shFar = at(66, -164), shNear = at(-64, -160);
    const farArm = () => arm(b, shFar, q.far, q.handFar, q.angFar, q.elbowFar ?? 1, true, q.holdFar);
    if (!q.farFront) farArm();
    if (!q.noLegs) {
      leg(b, { x: hip.x + 26, y: hip.y + 6 }, q.footFar, true);
      leg(b, { x: hip.x - 28, y: hip.y + 6 }, q.footNear, false);
    }
    b.at(hip.x, hip.y, q.lean, () => jacket(b, t, q));
    if (q.farFront) farArm();
    b.at(hip.x, hip.y + breath * 0.5, q.lean, () => collar(b, t));
    const n = at(10, -268 + breath);
    b.at(n.x, n.y, q.lean * 0.4 + (q.head ?? 0), () => head(b, t, q));
    arm(b, shNear, q.near, q.handNear, q.angNear, q.elbowNear ?? 1, false, q.holdNear);
    ctx.restore();
  },
};
void clamp;
