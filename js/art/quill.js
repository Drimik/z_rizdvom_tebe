// Art for the letter: handwriting that a pen can follow, Santa's hand with the quill, the desk, the envelope, the sheet, the paper plane.
import { brush, P, INK, TAU, mix, clamp, ease, rnd, wob, dark, lite, fade, blend, grad } from '../core/draw.js';

export const HAND = 'Caveat, cursive';
const RED = '#e4262f', RED_DARK = '#9c1424', RED_LIGHT = '#ff5a4e', GLOVE = '#f6f3ec', GLOVE_DARK = '#c5cbe0', TEAL = '#2fe6d6', GEAR = '#2a3044';
const SEPIA = '#4a3248', PAPER = '#f7e9c9';
// The candle stands at the top left
const WARM = { x: -10, y: -11, shade: '#1a1040', depth: 0.32, rim: null };

/* ---------- Handwriting ---------- */

const EM = 88, PAD = 36, BASE = 112, TALL = 176;
const glyphs = new Map();
let scan;

export const forgetGlyphs = () => glyphs.clear();
export const measure = (ch) => glyph(ch).adv;

// Zhang-Suen thinning: leaves the middle line of every stroke
function thin(a, w, h) {
  const n = new Int32Array([-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1]);
  for (let round = 0, more = true; more && round < 40; round++) {
    more = false;
    for (const odd of [0, 1]) {
      const kill = [];
      for (let y = 1; y < h - 1; y++) for (let i = y * w + 1, e = i + w - 2; i < e; i++) {
        if (!a[i]) continue;
        let sum = 0, turns = 0;
        for (let k = 0; k < 8; k++) { const v = a[i + n[k]]; sum += v; if (!v && a[i + n[(k + 1) & 7]]) turns++; }
        if (sum < 2 || sum > 6 || turns !== 1) continue;
        const up = a[i + n[0]], right = a[i + n[2]], down = a[i + n[4]], left = a[i + n[6]];
        if (odd ? (up && right && left) || (up && down && left) : (up && right && down) || (right && down && left)) continue;
        kill.push(i);
      }
      for (const i of kill) a[i] = 0;
      if (kill.length) more = true;
    }
  }
}

// Walks the thin lines the way a hand would: from a loose end, straight on at crossings, then to the nearest next piece
function walk(a, w, h) {
  const left = new Set(), near = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1], out = [];
  for (let i = 0; i < w * h; i++) if (a[i]) left.add(i);
  const all = new Set(left);
  let px = 0, py = h * 0.3;
  while (left.size) {
    let best = -1, cost = 1e9;
    for (const i of left) {
      const x = i % w, y = (i / w) | 0;
      let c = 0;
      for (const d of near) if (left.has(i + d)) c++;
      const v = Math.hypot(x - px, y - py) + (c === 1 ? 0 : 26) + y * 0.12 + x * 0.35;
      if (v < cost) { cost = v; best = i; }
    }
    const line = [];
    let i = best, dx = 0, dy = 0;
    while (i >= 0) {
      left.delete(i);
      const x = i % w, y = (i / w) | 0;
      line.push([x, y]);
      const back = line[Math.max(0, line.length - 6)];
      dx = x - back[0]; dy = y - back[1];
      let next = -1, score = -1e9;
      for (const d of near) {
        const j = i + d;
        if (!left.has(j)) continue;
        const ex = j % w - x, ey = ((j / w) | 0) - y;
        const s = (ex * dx + ey * dy) / (Math.hypot(ex, ey) * (Math.hypot(dx, dy) || 1)) - Math.hypot(ex, ey) * 0.01;
        if (s > score) { score = s; next = j; }
      }
      i = next;
    }
    // Crumbs at crossings are skipped, a lonely dot is kept
    const [fx, fy] = line[0];
    if (line.length > 4 || !near.some((d) => all.has(fy * w + fx + d) && !line.some(([x, y]) => y * w + x === fy * w + fx + d))) { out.push(line); [px, py] = line.at(-1); }
  }
  return out;
}

// { adv, pts: [{ x, y, s, up }], len, wide }: sizes in em, s is the way from the start, up marks a jump of the pen
export function glyph(ch) {
  let g = glyphs.get(ch);
  if (g) return g;
  scan ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const c = scan;
  c.font = `700 ${EM}px ${HAND}`;
  const adv = c.measureText(ch).width, w = Math.min(900, Math.ceil(adv) + PAD * 2), h = TALL;
  c.canvas.width = w; c.canvas.height = h;
  c.font = `700 ${EM}px ${HAND}`; c.fillStyle = '#000';
  c.fillText(ch, PAD, BASE);
  const d = c.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h);
  let area = 0, colour = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 120) {
    const x = i % w, y = (i / w) | 0;
    if (x < 1 || y < 1 || x > w - 2 || y > h - 2) continue;
    a[i] = 1; area++;
    if (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] > 120) colour++;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  let lines = [], wide = 0.2;
  if (colour > area * 0.1 || area > 3600) {
    // Emoji and other solid pictures: hatch them from left to right
    const line = [];
    for (let x = x0 + 3, k = 0; x <= x1 + 4; x += 7, k++) line.push([x, k % 2 ? y1 : y0], [x, k % 2 ? y0 : y1]);
    lines = [line]; wide = 0.17;
  } else if (area) {
    thin(a, w, h);
    lines = walk(a, w, h);
    const n = lines.reduce((s, l) => s + l.length, 0) || 1;
    wide = Math.max(0.1, area / n / EM * 1.9);
  }
  const pts = [];
  let s = 0, last = null;
  for (const line of lines) {
    const soft = line.length > 6 && wide !== 0.17;
    for (let i = 0; i < line.length; i += soft && i < line.length - 3 ? 2 : 1) {
      let [x, y] = line[i];
      if (soft && i > 0 && i < line.length - 1) { x = (line[i - 1][0] + x * 2 + line[i + 1][0]) / 4; y = (line[i - 1][1] + y * 2 + line[i + 1][1]) / 4; }
      const p = { x: (x + 0.5 - PAD) / EM, y: (y + 0.5 - BASE) / EM, s, up: i === 0 };
      if (last) { s += Math.hypot(p.x - last.x, p.y - last.y) * (p.up ? 0.45 : 1); p.s = s; }
      pts.push(p); last = p;
    }
  }
  g = { ch, adv: adv / EM, pts, len: s, wide };
  glyphs.set(ch, g);
  return g;
}

// Where the tip is after the share k of the letter
export function glyphAt(g, k) {
  const { pts, len } = g;
  if (!pts.length) return { x: g.adv / 2, y: -0.1, up: 0.5 };
  const s = clamp(k) * len;
  for (let i = 1; i < pts.length; i++) if (pts[i].s >= s) {
    const p = pts[i - 1], q = pts[i], m = q.s > p.s ? (s - p.s) / (q.s - p.s) : 1;
    return { x: mix(p.x, q.x, m), y: mix(p.y, q.y, m), up: q.up ? Math.sin(m * Math.PI) * 0.5 : 0 };
  }
  return { ...pts.at(-1), up: 0 };
}

let work;
// The letter with the share k already written, (x, y) is the start of its base line
export function drawGlyph(ctx, g, x, y, size, k, color) {
  if (k <= 0 || !g.pts.length) return;
  const put = (c) => { c.font = `700 ${size}px ${HAND}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = color; };
  if (k >= 1) { put(ctx); ctx.fillText(g.ch, x, y); return; }
  work ??= document.createElement('canvas').getContext('2d');
  const m = ctx.getTransform(), q = Math.hypot(m.a, m.b) || 1, w = (g.adv + 0.8) * size, h = size * 2;
  const pw = Math.ceil(w * q), ph = Math.ceil(h * q), c = work;
  if (c.canvas.width < pw || c.canvas.height < ph) { c.canvas.width = Math.max(pw, c.canvas.width); c.canvas.height = Math.max(ph, c.canvas.height); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(q, 0, 0, q, 0.4 * size * q, 1.3 * size * q);
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#000'; c.lineWidth = g.wide * size;
  const s = k * g.len, end = glyphAt(g, k);
  c.beginPath();
  for (const p of g.pts) {
    if (p.s > s) break;
    if (p.up) { c.moveTo(p.x * size, p.y * size); c.lineTo(p.x * size + 0.01, p.y * size); } else c.lineTo(p.x * size, p.y * size);
  }
  if (!end.up) c.lineTo(end.x * size, end.y * size);
  c.stroke();
  c.globalCompositeOperation = 'source-in'; put(c); c.fillText(g.ch, 0, 0);
  ctx.drawImage(c.canvas, 0, 0, pw, ph, x - 0.4 * size, y - 1.3 * size, pw / q, ph / q);
}

/* ---------- Santa's hand ---------- */

function finger(b, w, pts, { seam } = {}) {
  const p = P.line(...pts), { ctx } = b;
  b.stroke(p, INK, w + 12); b.stroke(p, '#aab2d2', w);
  ctx.save(); ctx.translate(-2.5, -3.5); b.stroke(p, GLOVE, w - 8); ctx.restore();
  ctx.save(); ctx.translate(-w * 0.16, -w * 0.2); b.stroke(p, '#ffffff', w * 0.2); ctx.restore();
  if (seam) for (const s of seam) b.line(GLOVE_DARK, 4, ...s);
}

function quill(b, t, sway) {
  const { ctx } = b;
  // The shaft lies along +x, the nib is in (0, 0)
  const bend = -70 + sway * 14;
  const vane = new Path2D();
  vane.moveTo(228, -5);
  vane.bezierCurveTo(250, -58, 330, -84, 400, -82);
  vane.lineTo(408, -68); vane.lineTo(424, -86);
  vane.bezierCurveTo(480, -96 + bend * 0.1, 540, -92 + bend * 0.4, 612, -40 + bend * 1.3);
  vane.bezierCurveTo(612, 6 + bend * 0.6, 580, 34 + bend * 0.3, 520, 44);
  vane.lineTo(508, 30); vane.lineTo(494, 50);
  vane.bezierCurveTo(440, 62, 380, 60, 344, 52);
  vane.lineTo(338, 38); vane.lineTo(322, 47);
  vane.bezierCurveTo(280, 38, 244, 26, 228, 6); vane.closePath();
  const rachis = new Path2D(); rachis.moveTo(60, 0); rachis.bezierCurveTo(260, 0, 460, 4, 600, -32 + bend * 1.2);
  b.solid(vane, grad(ctx, 228, 0, 612, 0, [0, '#dfe5f6'], [0.35, '#ffffff'], [0.72, '#f4f8ff'], [0.86, '#8ff3ea'], [1, TEAL]), {
    ink: 6, shade: 0.9,
    inside() {
      b.flat(P.d('M228 2 C340 2 480 6 620 -40 L620 80 L228 80 Z'), 'rgba(120, 134, 186, .28)');
      for (let i = 0; i < 15; i++) {
        const x = 246 + i * 24, y = x > 420 ? (x - 420) ** 2 / 180 ** 2 * bend * 0.75 : 0;
        b.line(fade('#7f8fbd', 0.5), 3, x, y - 4, x + 26, y - 26, x + 58, y - 70);
        b.line(fade('#7f8fbd', 0.5), 3, x, y + 4, x + 24, y + 18, x + 48, y + 46);
      }
    },
  });
  b.stroke(rachis, INK, 13); b.stroke(rachis, '#fff3d6', 5.5);
  b.bar('#fbeccb', 13, 62, 0, 230, 0);
  // Holder with a light ring, steel nib with neon
  b.solid(P.poly([[40, -9], [92, -13], [92, 13], [40, 9]], 3), GEAR, { ink: 5.5, shade: 0.5 });
  b.line(TEAL, 5, 80, -9, 80, 9); b.line('#d9fffb', 2, 80, -8, 80, 8);
  b.solid(P.d('M0 0 L30 -11 C38 -13 44 -11 46 -8 L46 8 C44 11 38 13 30 11 Z'), '#cfd9ea', { ink: 4.5, shade: 0.4 });
  b.line(INK, 2.5, 4, 0, 28, 0); b.flat(P.oval(30, 0, 4, 4), INK);
  const beat = 0.8 + 0.2 * Math.sin(t * 5);
  b.neon(P.line(6, 0, 25, 0), TEAL, 3.5, beat);
  b.glow(8, 0, 60, TEAL, 0.5 * beat);
}

const AXIS = -0.76, ELBOW = 0.86;
// (0, 0) is the tip of the nib. up: 0 touches the paper .. 1 in the air. turn: small tilt while writing
export function drawHand(ctx, t, { x, y, up = 0, turn = 0, scale = 1, sway = 0 }) {
  const b = brush(ctx, { ...WARM, x: -8, y: -10, depth: 0.3 });
  // Shadow falls away from the candle and drifts off when the hand goes up
  ctx.save(); ctx.translate(x + 26 + up * 34, y + 34 + up * 40); ctx.scale(scale, scale); ctx.rotate(turn);
  ctx.strokeStyle = `rgba(40, 14, 52, ${0.26 - up * 0.08})`; ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 16; ctx.stroke(P.line(-26 - up * 10, -34 - up * 10, 80, -96, 190, -150));
  const sh = new Path2D(); sh.addPath(P.oval(205, 0, 150, 98, 0.45)); ctx.fill(sh);
  ctx.lineWidth = 196; ctx.beginPath(); ctx.moveTo(390, 130); ctx.lineTo(1500, 1400); ctx.stroke();
  ctx.restore();

  ctx.save(); ctx.translate(x - up * 4, y - up * 24); ctx.scale(scale * (1 + up * 0.03), scale * (1 + up * 0.03)); ctx.rotate(turn);
  // Sleeve of the puffer jacket goes to the lower right corner
  b.at(366, 92, ELBOW - turn * 0.6, () => {
    const line = P.line(150, 0, 1500, 30);
    b.stroke(line, INK, 216); b.stroke(line, dark(RED, 0.3), 204);
    for (let i = 9; i >= 0; i--) {
      const px = 150 + i * 92, r = 100 + Math.min(i, 3) * 3, o = P.oval(px, i * 2, 66, r);
      b.solid(o, RED, {
        ink: 0, shade: 0,
        inside() {
          b.flat(P.oval(px + 22, 36, 74, r), fade('#4a0a26', 0.36)); b.flat(P.oval(px - 6, -12, 60, r * 0.92), RED);
          b.flat(P.oval(px - 4, -r * 0.55, 32, 17, 0.1), fade(RED_LIGHT, 0.95)); b.flat(P.oval(px - 10, -r * 0.62, 13, 6, 0.1), fade('#ffc2ae', 0.8));
        },
      });
      b.stroke(P.line(px - 50, -r * 0.68, px - 72, 0, px - 50, r * 0.68), fade('#6d0d1b', 0.85), 6);
      b.line(fade('#6d0d1b', 0.5), 4, px - 58, 34, px - 34, 28); b.line(fade('#6d0d1b', 0.5), 4, px - 60, -20, px - 38, -16);
    }
    // Knitted cuff and a light strap
    b.solid(P.box(2, -88, 88, 176, 24), RED_DARK, { ink: 7, shade: 0.9, inside() { for (let y = -72; y < 84; y += 15) { b.line('#6d0d1b', 6, 8, y, 84, y); b.line(fade('#ff7a6e', 0.4), 2.5, 10, y + 6, 82, y + 6); } } });
  });
  // Little finger and ring finger are tucked in and lie on the paper
  finger(b, 48, [268, 118, 178, 134, 148, 92]);
  finger(b, 50, [250, 92, 140, 104, 112, 56], { seam: [[128, 88, 136, 72]] });
  // Palm
  b.solid(P.d('M168 -118 C206 -162 274 -156 316 -108 C356 -66 398 14 408 62 C404 112 372 146 332 148 C276 150 214 146 184 108 C154 66 140 -76 168 -118 Z'), GLOVE, {
    ink: 7, shade: 1.3,
    inside() {
      b.flat(P.oval(252, 128, 124, 50, 0.15), 'rgba(110, 120, 176, .26)');
      b.stroke(P.line(236, -120, 262, -92, 296, -76), GLOVE_DARK, 5); b.stroke(P.line(270, -84, 296, -54, 330, -42), GLOVE_DARK, 5);
      b.flat(P.oval(232, -110, 34, 12, 0.5), '#ffffff');
    },
  });
  b.at(334, 66, ELBOW - turn * 0.6, () => { b.solid(P.box(-10, -74, 20, 148, 9), GEAR, { ink: 5, shade: 0.4 }); b.line(TEAL, 6, 0, -62, 0, 62); b.line('#d9fffb', 2.5, 0, -62, 0, 62); });
  // Middle finger supports the quill from below
  finger(b, 48, [224, 40, 118, 52, 82, -6], { seam: [[104, 34, 114, 20]] });
  // Index finger lies along the quill
  finger(b, 48, [230, -112, 140, -186, 82, -100], { seam: [[128, -150, 140, -136], [138, -157, 150, -143]] });
  b.at(0, 0, AXIS, () => quill(b, t, sway + wob(t, 4) * 0.5));
  // Thumb closes the grip over the quill
  finger(b, 54, [252, 6, 158, -8, 100, -66], { seam: [[166, -16, 158, 2], [178, -8, 170, 9]] });
  b.stroke(P.line(270, -30, 236, -36, 212, -22), GLOVE_DARK, 5);
  ctx.restore();
}

/* ---------- Desk ---------- */

export const DESK = 1200;
// One tile of boards, repeats every DESK units down
export function paintDesk(c) {
  const b = brush(c);
  for (let i = -1; i < 6; i++) {
    const x = i * 216 - 20, base = ['#6a4146', '#5f3a46', '#714840', '#623b42'][(i + 4) % 4];
    c.fillStyle = base; c.fillRect(x, 0, 216, DESK);
    c.save(); c.beginPath(); c.rect(x, 0, 216, DESK); c.clip();
    for (let k = 0; k < 11; k++) {
      const gx = x + 10 + k * 20 + rnd(i * 9 + k) * 12, p = new Path2D(), amp = 4 + rnd(k + i * 5) * 9, f = rnd(k * 3 + i) * TAU, n = 1 + Math.floor(rnd(k + i) * 3);
      for (let y = -20; y <= DESK + 20; y += 30) { const xx = gx + Math.sin(y / DESK * TAU * n + f) * amp; if (y < 0) p.moveTo(xx, y); else p.lineTo(xx, y); }
      b.stroke(p, k % 3 ? dark(base, 0.22) : lite(base, 0.1), k % 3 ? 3.5 : 3);
    }
    const ky = 200 + rnd(i + 3) * 800, kx = x + 70 + rnd(i * 2) * 80;
    b.flat(P.oval(kx, ky, 17, 34), dark(base, 0.4)); for (const r of [1.6, 2.2, 2.9]) b.stroke(P.oval(kx, ky, 17 * r, 34 * r), dark(base, 0.24), 3.5);
    const cut = (0.12 + rnd(i * 7 + 2) * 0.76) * DESK;
    b.line(INK, 6, x, cut, x + 216, cut); b.line(lite(base, 0.24), 3, x, cut + 6, x + 216, cut + 6);
    for (const [nx, ny] of [[28, -26], [188, -26], [28, 28], [188, 28]]) { b.flat(P.oval(x + nx, cut + ny, 6, 6), INK); b.flat(P.oval(x + nx - 1.5, cut + ny - 1.5, 2.4, 2.4), '#b98c84'); }
    c.restore();
    c.fillStyle = INK; c.fillRect(x - 3.5, 0, 7, DESK); c.fillStyle = lite(base, 0.2); c.fillRect(x + 4, 0, 3.5, DESK);
  }
}

function fir(b, x, y, a, s, seed) {
  b.at(x, y, a, () => {
    b.stroke(P.line(0, 0, 200, -20, 430, 10), INK, 17); b.stroke(P.line(0, 0, 200, -20, 430, 10), '#6d4632', 8);
    for (const [color, w, d] of [[INK, 15, 0], ['#176049', 9, 0], ['#2f9a63', 5, 1]]) for (let i = 0; i < 34; i++) {
      if (d && i % 2) continue;
      const k = i / 33, px = 22 + k * 410, py = Math.sin(k * 3) * -13 + k * 8, l = mix(112, 48, k) * (0.8 + rnd(i + seed) * 0.4), up = i % 2 ? 1 : -1;
      b.line(color, w, px, py, px + l * 0.5, py + up * l * 0.55, px + l * 0.82, py + up * l * 0.86 - d * 3);
    }
  }, s);
}

function cone(b, x, y, a, s = 1) {
  b.at(x, y, a, () => {
    b.solid(P.oval(0, 0, 46, 66), '#8a5238', { ink: 6 });
    for (let r = 0; r < 5; r++) for (let i = -2; i <= 2; i++) { const px = i * 21 + (r % 2 ? 10 : 0), py = -46 + r * 24; if (Math.abs(px) < 44 - Math.abs(py) * 0.22) b.stroke(P.line(px - 11, py - 4, px, py + 13, px + 11, py - 4), '#4c2822', 5); }
    b.flat(P.oval(-14, -52, 20, 7, -0.3), 'rgba(255,255,255,.85)');
  }, s);
}
const berry = (b, x, y, r = 19) => { b.solid(P.oval(x, y, r), RED, { ink: 5.5 }); b.flat(P.oval(x - r * 0.3, y - r * 0.38, r * 0.3, r * 0.2, -0.6), '#ffd0c4'); };

// Everything around the envelope that does not move
export function paintProps(c) {
  const b = brush(c, WARM);
  // Plate of the candle
  b.ground(196, 330, 210, 90, 0.5);
  b.solid(P.oval(180, 290, 176, 92), '#3f5fa8', { inside() { b.flat(P.oval(180, 284, 146, 70), '#5f82cc'); b.stroke(P.oval(180, 286, 158, 80), '#f6d98a', 5); } });
  b.solid(P.box(108, 84, 144, 206, 30), '#fbe6c2', { shade: 1.6, inside() { b.flat(P.d('M108 84 h144 v44 c-6 34 -22 20 -26 60 c-6 22 -24 14 -26 -14 c-4 -30 -30 -24 -34 8 c-4 30 -28 26 -30 -8 c-2 -26 -26 -20 -28 -40 Z'), '#fff6df'); } });
  b.solid(P.oval(180, 96, 72, 25), '#ffdf9a', { inside() { b.flat(P.oval(180, 100, 46, 14), '#ffc45a'); } });
  b.line(INK, 7, 180, 98, 182, 66);
  // Cocoa
  b.ground(900, 420, 200, 170, 0.45);
  b.stroke(P.d('M1000 330 C1110 300 1120 460 1010 444'), INK, 48); b.stroke(P.d('M1000 330 C1110 300 1120 460 1010 444'), '#d8232e', 34);
  b.solid(P.oval(880, 380, 158), RED, { shade: 1.4 });
  b.solid(P.oval(880, 380, 128), '#5b2d22', { ink: 6, inside() { b.flat(P.oval(872, 372, 112), '#8b4f36'); b.stroke(P.d('M806 390 C820 320 910 310 926 370 C936 420 860 436 858 396 C858 376 884 372 892 386'), '#c98d62', 11); b.flat(P.oval(888, 390, 128), 'rgba(40,10,30,.0)'); } });
  for (const [x, y, a, col] of [[832, 344, 0.3, '#fff7ee'], [900, 324, -0.4, '#ffd9e2'], [926, 408, 0.7, '#fff7ee'], [842, 428, -0.2, '#ffd9e2']]) b.at(x, y, a, () => b.solid(P.box(-29, -25, 58, 50, 15), col, { ink: 5.5 }));
  b.stroke(P.d('M764 340 C780 290 820 254 868 246'), 'rgba(255,255,255,.6)', 9);
  // Fir branch with cones
  fir(b, -90, 1830, -0.42, 1.1, 1); fir(b, -110, 1890, -0.02, 1.05, 7); cone(b, 120, 1775, 0.7); cone(b, 58, 1868, -0.3, 0.86);
  for (const [x, y] of [[210, 1840], [246, 1812], [236, 1862]]) berry(b, x, y);
  // His visor
  b.ground(842, 1830, 230, 60, 0.5);
  b.at(830, 1764, -0.14, () => {
    b.stroke(P.d('M-150 -6 C-290 -40 -300 90 -140 74'), INK, 30); b.stroke(P.d('M-150 -6 C-290 -40 -300 90 -140 74'), GEAR, 18);
    b.stroke(P.d('M150 -20 C300 -60 320 80 160 70'), INK, 30); b.stroke(P.d('M150 -20 C300 -60 320 80 160 70'), GEAR, 18);
    b.solid(P.poly([[-172, -52], [0, -76], [172, -60], [188, 10], [136, 82], [56, 84], [0, 40], [-60, 86], [-140, 76], [-190, 8]], 24), grad(c, -180, -60, 190, 80, [0, '#ff3d9a'], [0.45, '#8a4dff'], [1, '#22e0e6']), {
      ink: 8, shade: 0.8, inside() { c.fillStyle = 'rgba(255,255,255,.42)'; c.fill(P.poly([[-100, -90], [-56, -90], [-130, 100], [-174, 100]])); c.fill(P.poly([[-36, -90], [-20, -90], [-94, 100], [-110, 100]])); },
    });
  });
  // Gingerbread star with a bite, crumbs
  b.at(446, 1890, 0.2, () => {
    const s = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 52 : 104, a = i * Math.PI / 5 - 1.57; s.push([Math.cos(a) * r, Math.sin(a) * r]); }
    b.ground(14, 18, 130, 110, 0.4);
    b.solid(P.poly(s, 16), '#c47a3e', { shade: 1.3 }); b.stroke(P.poly(s.map(([x, y]) => [x * 0.74, y * 0.74]), 12), '#fff7ee', 7);
    for (const [x, y, k] of [[0, 0, RED], [-26, 16, TEAL], [24, 18, '#ffd400']]) b.solid(P.oval(x, y, 9), k, { ink: 4 });
  });
}

export function candle(ctx, t) {
  const b = brush(ctx), k = 1 + wob(t * 3, 2) * 0.09, s = wob(t * 2.3, 5) * 9;
  b.at(181, 76, 0, () => {
    b.flat(P.d(`M-27 -8 C-38 -48 ${-14 + s * 0.5} -76 ${s} ${-128 * k} C${20 + s * 0.5} -76 38 -46 27 -8 C16 10 -16 10 -27 -8 Z`), '#ff8a2a');
    b.flat(P.d(`M-17 -6 C-24 -38 ${-8 + s * 0.4} -56 ${s * 0.8} ${-96 * k} C${12 + s * 0.4} -56 24 -36 17 -6 C10 6 -10 6 -17 -6 Z`), '#ffd34d');
    b.flat(P.oval(0, -14, 10, 19), '#fffbe6');
  });
}

// Over everything: the paper near the candle is warm too
export function candleGlow(ctx, t) {
  const b = brush(ctx), k = 1 + wob(t * 3, 2) * 0.09;
  b.glow(180, 40, 620, '#ff9a3c', 0.3 * k); b.glow(180, 20, 190, '#ffd27a', 0.45 * k);
}

export function steam(ctx, t, x, y) {
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.22 + i / 3) % 1, yy = y - k * 210, a = Math.sin(k * Math.PI) * 0.34;
    ctx.strokeStyle = `rgba(255, 240, 224, ${a})`; ctx.lineWidth = 12 + k * 20;
    const o = (i - 1) * 40, w = Math.sin(t * 1.4 + i * 2) * 24;
    ctx.stroke(P.line(x + o, yy, x + o + 32 + w, yy - 40, x + o - 26 + w, yy - 76, x + o + w * 0.6, yy - 118));
  }
  ctx.restore();
}

// Moonlight from the window: four panes on the desk and the shadows of the falling snow
export function moonlight(ctx, t, a = 1) {
  ctx.save(); ctx.transform(1, 0.16, -0.42, 1, 560, 420);
  const p = new Path2D(); for (const [x, y] of [[0, 0], [330, 0], [0, 480], [330, 480]]) p.roundRect(x, y, 300, 446, 10);
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(84, 118, 232, ${0.2 * a})`; ctx.fill(p);
  ctx.clip(p); ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 30; i++) {
    const z = 0.5 + rnd(i * 5) * 0.8, y = (rnd(i) * 960 + t * 88 * z) % 960 - 10, x = rnd(i * 3) * 640 + Math.sin(t * 0.8 + i) * 22;
    ctx.fillStyle = `rgba(26, 22, 78, ${0.3 * a})`; ctx.beginPath(); ctx.arc(x, y, 8 * z, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Slow warm dust and rare snowflakes between the eye and the desk
export function motes(ctx, t) {
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const z = 0.5 + rnd(i * 3) * 0.9, x = (rnd(i) * 1200 + t * 13 * z + Math.sin(t * 0.7 + i * 2) * 30) % 1200 - 60, y = (rnd(i * 7) * 2500 + t * (i % 4 ? 26 : 74) * z) % 2500 - 280;
    ctx.globalAlpha = (0.25 + 0.3 * Math.sin(t * (0.6 + rnd(i)) + i)) * 0.8 + 0.12;
    ctx.fillStyle = i % 4 ? '#ffe2a6' : '#ffffff'; ctx.beginPath(); ctx.arc(x, y, (i % 4 ? 3.6 : 7) * z, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Night around, candlelight in the upper left. Painted once
export function paintNight(c) {
  const g = c.createRadialGradient(400, 640, 260, 500, 900, 1480);
  g.addColorStop(0, 'rgba(255, 190, 100, .07)'); g.addColorStop(0.42, 'rgba(50, 20, 80, .08)'); g.addColorStop(0.75, 'rgba(24, 14, 66, .42)'); g.addColorStop(1, 'rgba(10, 8, 42, .8)');
  c.fillStyle = g; c.fillRect(-60, -260, 1200, 2440);
}

/* ---------- Envelope ---------- */

function buck(b, color, w) {
  const { ctx } = b;
  b.flat(P.d('M0 48 C-15 44 -15 26 -21 6 C-24 -12 -12 -20 0 -20 C12 -20 24 -12 21 6 C15 26 15 44 0 48 Z'), color);
  for (const s of [-1, 1]) {
    ctx.save(); ctx.scale(s, 1);
    b.flat(P.d('M20 -6 C34 -18 46 -14 50 -6 C42 6 30 6 20 2 Z'), color);
    b.stroke(P.d('M9 -20 C14 -40 36 -38 41 -66 M24 -38 C22 -50 16 -56 15 -66 M37 -48 C48 -48 55 -54 58 -62'), color, w);
    ctx.restore();
  }
}

function seal(b, t, crack) {
  const { ctx } = b;
  const body = (() => { const pts = []; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, r = 100 + rnd(i * 3 + 1) * 17; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } return P.blob(pts); })();
  const paint = () => {
    b.solid(body, '#d31f2c', {
      ink: 7, shade: 1.5,
      inside() { b.stroke(P.oval(0, 0, 73), '#8e1020', 7); b.stroke(P.oval(2.5, 3, 73), '#ff7a68', 3); b.stroke(P.d('M-82 -34 C-70 -64 -40 -84 -8 -88'), 'rgba(255, 226, 210, .85)', 10); },
    });
    b.at(3, 9, 0, () => buck(b, '#ff8370', 7), 0.98); b.at(0, 6, 0, () => buck(b, '#7c0c1c', 7), 0.98);
  };
  if (crack <= 0) { paint(); return; }
  const zig = [[0, -140], [14, -84], [-15, -46], [17, -8], [-13, 34], [11, 74], [0, 140]];
  for (const s of [-1, 1]) {
    const k = clamp((crack - 0.22) / 0.78);
    ctx.save(); ctx.globalAlpha *= 1 - clamp((k - 0.62) / 0.38);
    ctx.translate(s * (Math.min(crack, 0.22) * 26 + k * 300), k * k * 760 - Math.sin(k * Math.PI) * 170); ctx.rotate(s * k * 1.9);
    ctx.clip(P.poly([...zig, [s * 180, 140], [s * 180, -140]]));
    paint(); ctx.clip(body); b.stroke(P.line(...zig.flat()), '#5c0814', 8);
    ctx.restore();
  }
  for (let i = 0; i < 14; i++) {
    const k = clamp((crack - 0.18) / 0.7); if (!k || k >= 1) break;
    const a = i / 14 * TAU + rnd(i), v = 170 + rnd(i * 3) * 330;
    b.at(Math.cos(a) * v * k, Math.sin(a) * v * k + k * k * 420, i + k * 9, () => b.solid(P.poly([[-11, -8], [12, -4], [3, 12]], 2), '#d31f2c', { ink: 4, shade: 0 }), 1 - k * 0.5);
  }
}

const EW = 430, EH = 292;
// (0, 0) is its middle. open 0..1 turns the flap, crack 0..1 breaks the seal, inside(b) draws what slides out
export function drawEnvelope(ctx, t, { open = 0, crack = 0, press = 0, glow = 1, inside } = {}) {
  const b = brush(ctx, WARM);
  ctx.save(); ctx.translate(34, 44); ctx.fillStyle = 'rgba(16, 6, 34, .42)'; ctx.fill(P.box(-EW, -EH, EW * 2, EH * 2, 26)); ctx.restore();
  b.solid(P.box(-EW, -EH, EW * 2, EH * 2, 22), '#1f8f92', {
    ink: 8, shade: 0, inside() {
      for (let i = 0; i < 24; i++) flake(b, -390 + (i % 8) * 112, -250 + Math.floor(i / 8) * 96 + (i % 2) * 40, 15, '#7ff0e4', 4);
      ctx.fillStyle = grad(ctx, 0, -EH, 0, 40, [0, 'rgba(10, 8, 50, .55)'], [1, 'rgba(10, 8, 50, .15)']); ctx.fillRect(-EW, -EH, EW * 2, 400);
    },
  });
  const c = Math.cos(open * Math.PI);
  const flap = () => {
    ctx.save(); ctx.translate(0, -EH); ctx.scale(1, c || 0.01);
    const p = P.d(`M${-EW + 6} 0 L${EW - 6} 0 C${EW - 30} 34 90 350 34 384 C14 398 -14 398 -34 384 C-90 350 ${-EW + 30} 34 ${-EW + 6} 0 Z`);
    if (c > 0) { ctx.save(); ctx.translate(8, 22); ctx.fillStyle = 'rgba(40, 12, 40, .3)'; ctx.fill(p); ctx.restore(); }
    b.solid(p, c > 0 ? grad(ctx, 0, 0, 0, 390, [0, '#f3dfb6'], [1, '#fff0cc']) : '#2ba9a8', {
      ink: 8, shade: c > 0 ? 0.8 : 0,
      inside() {
        if (c < 0) { for (let i = 0; i < 18; i++) flake(b, -320 + (i % 7) * 108, 40 + Math.floor(i / 7) * 100, 15, '#a8fff6', 4); return; }
        b.stroke(P.line(-EW + 60, 20, -100, 316, 0, 350), fade('#b98a56', 0.5), 5); b.stroke(P.line(EW - 60, 20, 100, 316, 0, 350), fade('#b98a56', 0.5), 5);
      },
    });
    ctx.restore();
  };
  if (c <= 0) flap();
  inside?.(b);
  b.solid(P.d(`M${-EW} ${-EH + 16} L-40 26 Q0 58 40 26 L${EW} ${-EH + 16} L${EW} ${EH - 22} Q${EW} ${EH} ${EW - 22} ${EH} L${-EW + 22} ${EH} Q${-EW} ${EH} ${-EW} ${EH - 22} Z`), grad(ctx, -EW, -EH, EW, EH, [0, '#fbeac4'], [1, '#e6c792']), {
    ink: 8, shade: 1.2,
    inside() {
      b.stroke(P.line(-EW, EH, -40, 20), '#c79c66', 6); b.stroke(P.line(EW, EH, 40, 20), '#c79c66', 6);
      b.flat(P.poly([[-EW, EH], [-50, 34], [0, 52], [50, 34], [EW, EH]]), 'rgba(255, 250, 226, .38)');
      // Air mail stripes
      for (let i = -2; i < 24; i++) for (const y of [EH - 34]) b.flat(P.poly([[-EW + i * 40, y], [-EW + 22 + i * 40, y], [-EW + 6 + i * 40, y + 40], [-EW - 16 + i * 40, y + 40]]), i % 2 ? RED : '#1f9d9a');
      flake(b, -326, 150, 38, fade('#c0563c', 0.55), 6); flake(b, 326, 150, 38, fade('#1f8f92', 0.6), 6); flake(b, -236, 214, 18, fade('#1f8f92', 0.5), 4); flake(b, 236, 214, 18, fade('#c0563c', 0.5), 4);
    },
  });
  if (c > 0) flap();
  if (crack < 1) {
    if (glow) b.glow(0, 52, 230, '#ff6a4a', 0.4 * glow);
    b.at(0, 52, 0.05, () => seal(b, t, crack), 1 + 0.035 * glow - press * 0.12, 1 + 0.035 * glow - press * 0.12);
  }
}

function flake(b, x, y, r, color, w) {
  const p = new Path2D();
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + 0.26, c = Math.cos(a), s = Math.sin(a);
    p.moveTo(x, y); p.lineTo(x + c * r, y + s * r);
    if (r > 14) for (const d of [-0.5, 0.5]) { p.moveTo(x + c * r * 0.55, y + s * r * 0.55); p.lineTo(x + c * r * 0.55 + Math.cos(a + d) * r * 0.36, y + s * r * 0.55 + Math.sin(a + d) * r * 0.36); }
  }
  b.stroke(p, color, w);
}

/* ---------- Sheet ---------- */

export const SHEET = { left: 62, right: 1018, top: 62 };
const outlines = new Map();
function outline(len) {
  let p = outlines.get(len);
  if (p) return p;
  const pts = [], { left, right, top } = SHEET;
  for (let x = left; x < right; x += 46) pts.push([x, top + rnd(x) * 9]);
  for (let y = top; y < len; y += 58) pts.push([right - rnd(y) * 9, y]);
  for (let x = right; x > left; x -= 46) pts.push([x, len - rnd(x * 3) * 9]);
  for (let y = len; y > top; y -= 58) pts.push([left + rnd(y * 5) * 9, y]);
  p = P.poly(pts, 6); outlines.clear(); outlines.set(len, p);
  return p;
}

const pine = (b, x, y, s) => b.at(x, y, 0, () => {
  b.line(SEPIA, 7, 0, 0, 0, 14);
  for (const [w, h, o] of [[46, 46, 0], [37, 42, -28], [26, 40, -54]]) b.solid(P.d(`M0 ${o - h} L${w} ${o} Q${w * 0.5} ${o + 9} 0 ${o + 2} Q${-w * 0.5} ${o + 9} ${-w} ${o} Z`), '#5da27c', { ink: 4.5, inkColor: SEPIA, shade: 0.6 });
  b.flat(P.d('M0 -94 L13 -72 Q0 -64 -13 -72 Z'), '#ffffff');
}, s);

function hut(b, x, y, s, wall, lit) {
  b.at(x, y, 0, () => {
    b.solid(P.box(24, -112, 20, 44, 2), '#b86a58', { ink: 4.5, inkColor: SEPIA });
    b.solid(P.box(-54, -58, 108, 58, 3), wall, { ink: 5, inkColor: SEPIA, shade: 0.8 });
    b.solid(P.d('M-72 -52 L0 -112 L72 -52 Q58 -42 44 -52 Q28 -40 12 -52 Q-6 -40 -22 -52 Q-40 -40 -52 -52 Q-62 -44 -72 -52 Z'), '#ffffff', { ink: 5, inkColor: SEPIA, shade: 0.7 });
    b.solid(P.box(-34, -40, 28, 28, 3), lit, { ink: 4, inkColor: SEPIA, shade: 0 }); b.line(SEPIA, 3, -20, -38, -20, -14); b.line(SEPIA, 3, -32, -26, -8, -26);
    b.solid(P.box(12, -42, 25, 42, 3), '#a8433f', { ink: 4, inkColor: SEPIA, shade: 0 });
  }, s);
}

const paws = (b, list) => { for (const [x, y, a] of list) b.at(x, y, a, () => { const c = 'rgba(74, 50, 96, .5)'; b.flat(P.oval(0, 6, 13, 11), c); for (const [px, py] of [[-14, -7], [-5, -15], [6, -15], [15, -7]]) b.flat(P.oval(px, py, 5, 6.5), c); }); };

function village(b, y) {
  const { ctx } = b;
  ctx.save(); ctx.translate(0, y);
  const box = P.d('M160 60 C260 -40 420 -20 540 -30 C680 -44 820 -30 920 50 C980 130 950 280 900 330 C760 372 320 372 180 330 C110 280 90 130 160 60 Z');
  b.flat(box, grad(ctx, 0, -40, 0, 360, [0, '#8fb4d9'], [0.6, '#d9d3d8'], [1, '#f6e7c8']));
  ctx.save(); ctx.clip(box);
  b.flat(P.oval(790, 66, 50), '#fff3c4'); b.stroke(P.oval(790, 66, 50), SEPIA, 5); b.flat(P.oval(774, 54, 9), '#ecd9a0'); b.flat(P.oval(804, 82, 13), '#ecd9a0');
  for (let i = 0; i < 22; i++) b.flat(P.oval(150 + rnd(i * 3) * 790, 0 + rnd(i * 5) * 190, 3 + rnd(i) * 3), '#ffffff');
  b.solid(P.d('M60 250 C200 150 340 190 470 238 C640 150 820 160 1010 250 L1010 420 L60 420 Z'), '#e8effa', { ink: 5, inkColor: SEPIA, shade: 0 });
  pine(b, 210, 240, 0.9); pine(b, 268, 226, 0.7); pine(b, 860, 226, 0.95); pine(b, 716, 222, 0.7);
  hut(b, 380, 262, 1, '#f3cf8f', '#ffd45c'); hut(b, 596, 254, 0.86, '#a9d6cf', '#ffd45c'); hut(b, 790, 282, 0.95, '#efb5a0', '#ffe07a');
  b.solid(P.d('M60 300 C260 240 420 312 560 304 C720 296 860 260 1010 306 L1010 420 L60 420 Z'), '#ffffff', { ink: 5, inkColor: SEPIA, shade: 0 });
  pine(b, 300, 330, 1.05); pine(b, 690, 336, 0.9);
  ctx.restore(); b.stroke(box, SEPIA, 6);
  // The sleigh flies out of the picture and leaves a dashed loop
  ctx.setLineDash([16, 17]); b.stroke(P.d('M212 330 C130 300 150 190 230 150 C300 110 320 190 262 186 C214 176 270 78 372 70'), RED_DARK, 5); ctx.setLineDash([]);
  b.at(440, 62, -0.12, () => {
    b.solid(P.d('M-62 -8 L-54 -32 L20 -30 L74 8 L58 18 L-56 18 Z'), '#d5dfee', { ink: 5, inkColor: SEPIA, shade: 0.6 }); b.solid(P.blob([[-50, -30], [-44, -66], [-14, -68], [-6, -30]]), RED, { ink: 5, inkColor: SEPIA, shade: 0.5 });
    b.stroke(P.d('M-60 34 L58 34 Q84 30 82 10'), SEPIA, 9); b.stroke(P.d('M-60 34 L58 34 Q84 30 82 10'), TEAL, 4);
  });
  ctx.restore();
}

function goodies(b, y) {
  b.at(0, y, 0, () => {
    const s = { inkColor: SEPIA, ink: 5.5, shade: 0.8 };
    // Bitten cane, mitten, box, bell
    b.at(230, 130, -0.2, () => { const p = P.d('M0 130 L0 -20 C0 -84 84 -84 84 -20'); b.stroke(p, SEPIA, 40); b.stroke(p, '#fff8ee', 29); b.ctx.save(); b.ctx.setLineDash([22, 24]); b.ctx.lineCap = 'butt'; b.stroke(p, RED, 29); b.ctx.restore(); });
    b.at(500, 130, 0.1, () => {
      b.solid(P.box(-92, -50, 184, 140, 8), '#8a6be0', s); b.solid(P.box(-18, -50, 36, 140, 0), '#ffd45c', s); b.solid(P.box(-104, -84, 208, 44, 8), '#9d80ee', s);
      b.solid(P.d('M0 -84 C-90 -160 -100 -70 0 -84 C90 -160 100 -70 0 -84 Z'), '#ffd45c', s);
    });
    b.at(780, 120, 0.22, () => { b.solid(P.d('M-60 70 L-66 -40 C-66 -112 54 -112 56 -36 L58 -20 C84 -46 116 -22 96 8 C84 30 66 40 56 48 L54 70 Z'), RED, { ...s, inside: () => flake(b, -4, -14, 34, '#fff3e0', 6) }); b.solid(P.box(-76, 62, 144, 42, 14), '#fff8ee', s); });
    paws(b, [[150, 330, 1.2], [226, 304, 1.4], [306, 336, 1.3], [390, 306, 1.5], [474, 336, 1.4], [560, 304, 1.5], [644, 334, 1.6], [730, 300, 1.5], [812, 330, 1.6], [900, 300, 1.4]]);
  });
}

function lights(b, y) {
  b.at(0, y, 0, () => {
    const p = P.d('M100 40 C220 180 360 180 440 70 C540 190 700 190 760 60 C820 150 900 160 980 60'); b.stroke(p, SEPIA, 7);
    [[150, 92], [224, 138], [312, 146], [394, 112], [500, 126], [590, 154], [684, 140], [800, 108], [880, 134], [948, 98]].forEach(([x, yy], i) => {
      const c = [RED, '#ffc93c', '#2ab5ad', '#8a6be0'][i % 4];
      b.at(x, yy + 8, wob(i, 3) * 0.3, () => { b.solid(P.box(-9, -8, 18, 18, 4), SEPIA, { ink: 0, shade: 0 }); b.solid(P.d('M-14 10 C-26 40 -8 62 0 66 C8 62 26 40 14 10 Z'), c, { ink: 5, inkColor: SEPIA, shade: 0.5 }); b.flat(P.oval(-6, 30, 4, 9, 0.2), 'rgba(255,255,255,.8)'); });
    });
    flake(b, 200, 260, 32, fade('#3f7fb0', 0.55), 6); flake(b, 520, 250, 24, fade('#c0563c', 0.5), 5); flake(b, 850, 262, 36, fade('#3f7fb0', 0.55), 6);
  });
}

// A piece of the long sheet is painted at once and kept as a layer. slots: where the questions begin, len: the lower edge
export function paintSheet(c, len, slots, last) {
  const b = brush(c), p = outline(len), { left, right, top } = SHEET;
  c.save(); c.translate(22, 26); c.fillStyle = 'rgba(16, 6, 34, .4)'; c.fill(p); c.restore();
  c.fillStyle = PAPER; c.fill(p);
  c.save(); c.clip(p);
  for (const [x0, x1] of [[left, left + 130], [right, right - 130]]) { c.fillStyle = grad(c, x0, 0, x1, 0, [0, 'rgba(196, 140, 78, .55)'], [0.4, 'rgba(214, 164, 100, .2)'], [1, 'rgba(214, 164, 100, 0)']); c.fillRect(Math.min(x0, x1), 0, 130, len); }
  for (const [y0, y1] of [[top, top + 130], [len, len - 130]]) { c.fillStyle = grad(c, 0, y0, 0, y1, [0, 'rgba(196, 140, 78, .5)'], [1, 'rgba(214, 164, 100, 0)']); c.fillRect(left, Math.min(y0, y1), right - left, 130); }
  // Fibres and age spots
  for (let i = 0; i < len / 9; i++) { const x = rnd(i) * 1080, y = rnd(i * 3 + 1) * len; b.line(`rgba(150, 104, 62, ${0.08 + rnd(i * 7) * 0.12})`, 2.5, x, y, x + 12 + rnd(i * 5) * 26, y + rnd(i * 11) * 12 - 6); }
  for (let i = 0; i < len / 170; i++) b.flat(P.oval(90 + rnd(i * 13) * 900, rnd(i * 17) * len, 3 + rnd(i) * 7), 'rgba(168, 112, 62, .2)');
  // Folds
  for (let y = top + FOLD; y < len - 60; y += FOLD) { c.fillStyle = grad(c, 0, y - 26, 0, y + 26, [0, 'rgba(120, 74, 50, 0)'], [0.48, 'rgba(120, 74, 50, .2)'], [0.52, 'rgba(255, 255, 240, .75)'], [1, 'rgba(255, 255, 240, 0)']); c.fillRect(left, y - 26, right - left, 52); }
  // Air mail frame between two thin lines
  const fx = left + 26, fy = top + 26, fw = right - left - 52, fh = len - top - 52;
  c.save(); const ring = P.box(fx, fy, fw, fh, 14); ring.addPath(P.box(fx + 17, fy + 17, fw - 34, fh - 34, 8)); c.clip(ring, 'evenodd');
  for (let i = -30; i < len / 34; i++) for (const [ox] of [[fx], [fx + fw - 17]]) b.flat(P.poly([[ox, i * 34], [ox + 17, i * 34 + 12], [ox + 17, i * 34 + 31], [ox, i * 34 + 19]]), i % 2 ? fade(RED, 0.72) : fade('#1f9d9a', 0.72));
  for (let i = 0; i < 30; i++) for (const oy of [fy, fy + fh - 17]) b.flat(P.poly([[fx + i * 34, oy], [fx + i * 34 + 19, oy], [fx + i * 34 + 31, oy + 17], [fx + i * 34 + 12, oy + 17]]), i % 2 ? fade(RED, 0.72) : fade('#1f9d9a', 0.72));
  c.restore();
  b.stroke(P.box(fx + 28, fy + 28, fw - 56, fh - 56, 6), fade(SEPIA, 0.5), 3);
  // Faint snowflakes in the background of the text
  for (let i = 0; i < len / 150; i++) flake(b, i % 2 ? 170 + rnd(i * 3) * 160 : 780 + rnd(i * 3) * 150, 210 + i * 150 + rnd(i) * 60, 20 + rnd(i * 7) * 24, 'rgba(92, 132, 178, .2)', 5);
  // Cocoa: a ring from the mug and drops
  for (const [x, y, r] of [[830, slots[0] + 1470, 104], [268, slots[2] + 1140, 96]]) {
    b.stroke(P.oval(x, y, r, r * 0.97, 0.3), 'rgba(122, 66, 34, .3)', 13); b.stroke(P.d(`M${x - r} ${y + 8} A${r} ${r} 0 0 1 ${x + 12} ${y - r}`), 'rgba(122, 66, 34, .3)', 20);
    for (const [dx, dy, q] of [[r + 34, 30, 11], [r + 52, -10, 6], [-r - 26, -50, 8]]) b.flat(P.oval(x + dx, y + dy, q), 'rgba(122, 66, 34, .34)');
  }
  village(b, slots[0] + 960); goodies(b, slots[1] + 1130); if (last > 2) lights(b, slots[2] + 1010);
  c.restore();
  b.stroke(p, INK, 7);
}
export const FOLD = 470;

// Things lying on the edges of the sheet
export function paintEdge(c, slots) {
  const b = brush(c, WARM);
  fir(b, 1130, slots[1] + 60, 2.7, 0.62, 3); berry(b, 1010, slots[1] + 34, 17); berry(b, 1034, slots[1] + 58, 15);
  cone(b, 36, slots[1] + 700, 0.5, 0.8); fir(b, -70, slots[2] + 130, 0.35, 0.6, 9); berry(b, 72, slots[2] + 168, 16); berry(b, 46, slots[2] + 190, 14);
  cone(b, 1046, slots[2] + 640, -0.6, 0.8);
}

/* ---------- Deer in the corner ---------- */

export function drawDeer(ctx, t, { x, y, look = { x: -0.5, y: 0.5 }, no = 0, talk = 0 }) {
  const b = brush(ctx, { ...WARM, x: -7, y: -7, depth: 0.22 }), s = { inkColor: SEPIA, ink: 5.5 }, shakeX = Math.sin(t * 17) * 12 * no;
  b.solid(P.oval(x, y, 124), '#b9d8e6', { ...s, ink: 6, shade: 0, inside() { for (let i = 0; i < 9; i++) flake(b, x - 100 + (i * 73) % 210, y - 96 + (i * 47) % 180, 11, '#ffffff', 4); } });
  b.stroke(P.oval(x, y, 136), fade(RED_DARK, 0.7), 4);
  ctx.save(); const cl = new Path2D(); cl.rect(x - 200, y - 220, 400, 220); cl.arc(x, y, 122, 0, Math.PI); ctx.clip(cl);
  b.at(x + shakeX, y + 14 + Math.sin(t * 2) * 2.5, wob(t, 1) * 0.05 + shakeX * 0.006, () => {
    for (const q of [-1, 1]) { ctx.save(); ctx.scale(q, 1); const p = P.d('M22 -62 C28 -104 66 -100 74 -152 M48 -100 C44 -126 34 -134 32 -154 M68 -122 C88 -122 100 -132 104 -148'); b.stroke(p, SEPIA, 19); b.stroke(p, '#c99a68', 9); b.solid(P.d('M48 -44 C74 -72 100 -64 106 -48 C92 -22 66 -20 46 -26 Z'), '#a9683e', s); b.flat(P.d('M60 -42 C76 -56 90 -54 94 -47 C84 -34 70 -32 60 -34 Z'), '#f3b9a2'); ctx.restore(); }
    b.solid(P.d('M-56 60 C-40 90 -60 140 -80 170 L90 170 C64 140 42 90 58 60 Z'), '#a9683e', s);
    b.solid(P.d('M-58 78 C-20 98 24 98 60 76 L68 108 C30 130 -28 130 -68 108 Z'), RED, { ...s, inside() { for (let i = -4; i < 5; i++) b.line('#fff3e0', 7, i * 18, 70, i * 18 + 8, 132); } });
    b.solid(P.d('M-56 -28 C-52 -82 52 -82 56 -28 C62 6 50 26 46 46 C40 86 -40 86 -46 46 C-50 26 -62 6 -56 -28 Z'), '#bf7a4a', s);
    b.solid(P.oval(0, 48, 45, 33), '#f0cfa4', { ...s, ink: 5 });
    b.solid(P.oval(look.x * 4, 28, 21, 17), RED, { ...s, ink: 5, shade: 0.8 }); b.flat(P.oval(-7 + look.x * 4, 21, 6, 4, -0.4), '#ffe0d6'); b.glow(look.x * 4, 28, 54, '#ff4a3c', 0.3 + 0.12 * Math.sin(t * 3));
    if (talk > 0) b.solid(P.oval(0, 62, 11, 4 + 7 * Math.abs(Math.sin(t * 11)) * talk), '#6e2430', { ink: 4, inkColor: SEPIA, shade: 0 }); else b.stroke(P.d('M-15 58 Q0 70 15 58'), SEPIA, 5);
    const blink = t % 3.7 < 0.13;
    for (const q of [-25, 25]) {
      if (blink) { b.line(SEPIA, 6, q - 11, -20, q, -15, q + 11, -20); continue; }
      b.solid(P.oval(q, -22, 14, 18), '#ffffff', { ink: 4.5, inkColor: SEPIA, shade: 0 }); b.flat(P.oval(q + look.x * 6, -21 + look.y * 8, 7.5, 9), INK); b.flat(P.oval(q + look.x * 6 + 2.5, -25 + look.y * 8, 2.8), '#ffffff');
      if (no > 0.2) b.line(SEPIA, 7, q - 14, -48 - (q < 0 ? 5 : -5), q + 14, -48 + (q < 0 ? 5 : -5));
    }
  });
  ctx.restore();
}

/* ---------- Small things ---------- */

export function drawInkwell(ctx, t, { x, y, dip = 0 }) {
  const b = brush(ctx, WARM);
  b.at(x, y, 0, () => {
    b.ground(16, 62, 104, 34, 0.4);
    b.solid(P.d('M-50 -26 C-88 -8 -86 66 -60 72 L60 72 C86 66 88 -8 50 -26 Z'), '#28407e', { ink: 7, shade: 1.3, inside() { b.flat(P.d('M-90 14 C-40 28 30 -2 90 16 L90 90 L-90 90 Z'), '#141a4a'); b.stroke(P.d('M-60 4 C-66 26 -62 44 -54 54'), 'rgba(255,255,255,.6)', 9); } });
    b.solid(P.oval(0, -28, 52, 20), '#e8b84e', { ink: 6 }); b.solid(P.oval(0, -31, 36, 12), '#0f1238', { ink: 4.5, shade: 0, inside() { b.stroke(P.oval(0, -27, 12 + dip * 18, 4 + dip * 6), fade('#7f9cff', 0.7 * (1 - dip) + 0.2), 3); } });
    b.at(0, 34, 0, () => { b.solid(P.box(-34, -19, 68, 38, 6), '#fff0cc', { ink: 4.5, shade: 0.4 }); flake(b, 0, 0, 15, RED_DARK, 4); });
  });
}

// Hand-drawn frame with crayon inside. pale 0..1: the answer that was not chosen
export function drawAnswer(ctx, t, { x, y, w, h, text, color, k = 1, pale = 0, press = 0, seed = 1, size = 130 }) {
  if (k <= 0) return;
  const b = brush(ctx), j = (i) => (rnd(seed * 31 + i) - 0.5) * 11;
  ctx.save(); ctx.globalAlpha *= clamp(k * 2) * (1 - pale * 0.76);
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(wob(t, seed) * 0.008); const z = mix(0.82, 1, k) * (1 - press * 0.05); ctx.scale(z, z); ctx.translate(-w / 2, -h / 2);
  const p = P.d(`M${24 + j(1)} ${j(2)} C${w * 0.3} ${j(3) - 5} ${w * 0.7} ${j(4) + 4} ${w - 24} ${j(5)} Q${w + 3} ${2 + j(6)} ${w + j(7)} 30 C${w + 6} ${h * 0.4} ${w - 6} ${h * 0.6} ${w + j(8)} ${h - 28} Q${w} ${h + 3} ${w - 30} ${h + j(9)} C${w * 0.7} ${h + 6} ${w * 0.3} ${h - 6} ${28 + j(10)} ${h} Q${-3} ${h} ${j(11)} ${h - 28} C${-6} ${h * 0.6} ${6} ${h * 0.4} ${j(12)} 28 Q${2} ${2} ${24 + j(1)} ${j(2)} Z`);
  b.flat(p, 'rgba(255, 252, 238, .75)');
  ctx.save(); ctx.clip(p); ctx.globalAlpha *= 0.62;
  for (let i = -2; i < w / 17 + 9; i++) b.line(color, 9 + rnd(i + seed) * 5, i * 17 + rnd(i) * 7, -8, i * 17 - h * 0.5 + rnd(i * 3) * 10, h + 8);
  ctx.restore();
  b.stroke(p, '#20264f', 7); ctx.save(); ctx.translate(4, 5); ctx.rotate(0.008); b.stroke(p, 'rgba(32, 38, 79, .5)', 3); ctx.restore();
  ctx.font = `700 ${size}px ${HAND}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(255, 252, 238, .92)'; ctx.strokeText(text, w / 2, h / 2 + 4); ctx.fillStyle = '#1b2350'; ctx.fillText(text, w / 2, h / 2 + 4);
  ctx.restore();
}

// Speech bubble of the deer
export function drawBubble(ctx, t, { x, y, w, h, lines, size, k, tail }) {
  if (k <= 0) return;
  const b = brush(ctx);
  b.at(tail.x, tail.y, wob(t, 3) * 0.012, () => {
    ctx.translate(-tail.x, -tail.y);
    const p = P.d(`M${x + 36} ${y} L${x + w - 36} ${y} Q${x + w} ${y} ${x + w} ${y + 36} L${x + w} ${y + h * 0.42} L${tail.x} ${tail.y} L${x + w} ${y + h * 0.66} L${x + w} ${y + h - 36} Q${x + w} ${y + h} ${x + w - 36} ${y + h} L${x + 36} ${y + h} Q${x} ${y + h} ${x} ${y + h - 36} L${x} ${y + 36} Q${x} ${y} ${x + 36} ${y} Z`);
    ctx.save(); ctx.translate(8, 10); ctx.fillStyle = 'rgba(60, 24, 50, .25)'; ctx.fill(p); ctx.restore();
    b.solid(p, '#ffffff', { ink: 6.5, shade: 0.4 });
    ctx.font = `700 ${size}px ${HAND}`; ctx.fillStyle = RED_DARK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * size * 0.92 + 3));
  }, k);
}

// Rubber stamp. k 0..1: it falls until 0.4, hits, goes away. The print stays
export function drawPrint(ctx, x, y, r, k) {
  if (k <= 0) return;
  const b = brush(ctx), c = '#c01f35';
  b.at(x, y, -0.2, () => {
    ctx.globalAlpha *= 0.86;
    b.stroke(P.oval(0, 0, r), c, 11); b.stroke(P.oval(0, 0, r - 21), c, 5);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.flat(P.oval(Math.cos(a) * (r - 11), Math.sin(a) * (r - 11), 4.5), c); }
    b.at(0, -r * 0.1, 0, () => buck(b, c, 8), r / 100);
    const tick = new Path2D(); tick.moveTo(-r * 0.6, r * 0.3); tick.lineTo(-r * 0.14, r * 0.74); tick.lineTo(r * 0.86, -r * 0.5);
    b.stroke(tick, PAPER, 38); b.stroke(tick, '#1f8f5c', 21);
    // Dry spots of ink
    for (let i = 0; i < 46; i++) b.flat(P.oval((rnd(i) - 0.5) * r * 2.1, (rnd(i * 3) - 0.5) * r * 2.1, 2 + rnd(i * 5) * 4), fade(PAPER, 0.85));
  });
}
export function drawStamp(ctx, x, y, r, high) {
  const b = brush(ctx, WARM);
  ctx.save(); ctx.fillStyle = `rgba(30, 10, 46, ${0.38 - high * 0.22})`; ctx.fill(P.oval(x + 26 + high * 130, y + 30 + high * 160, r * (1.12 + high * 0.2))); ctx.restore();
  b.at(x - high * 40, y - high * 900, -0.2, () => {
    b.solid(P.oval(0, 0, r * 1.14), '#7a4632', { ink: 8, shade: 1.5, inside() { for (const q of [0.98, 0.82, 0.68]) b.stroke(P.oval(0, 0, r * q), '#5a2f28', 5); } });
    b.solid(P.oval(-4, -10, r * 0.6), '#d8a25a', { ink: 7, shade: 1.6 }); b.solid(P.oval(-10, -26, r * 0.44), RED, { ink: 7, shade: 1.4 }); b.flat(P.oval(-28, -50, r * 0.13, r * 0.08, -0.6), '#ffd0c4');
  }, 1 + high * 0.3);
}

export function drawDust(ctx, x, y, r, k) {
  if (k <= 0 || k >= 1) return;
  const b = brush(ctx);
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + rnd(i), d = r * (1.1 + ease(k) * (0.6 + rnd(i * 3) * 0.5)); b.flat(P.oval(x + Math.cos(a) * d, y + Math.sin(a) * d, (18 + rnd(i) * 18) * (1 - k * 0.4)), `rgba(255, 244, 218, ${0.85 * (1 - k)})`); }
}

const PLANE = {
  far: [[238, -14], [-196, -146], [-150, -74], [-112, -12]],
  near: [[238, -14], [-250, 62], [-172, 40], [-112, -12]],
  keel: [[238, -14], [-112, -12], [-92, 78]],
};
const CLEAN = { shade: 0.5, ink: 7 };
export function drawPlane(ctx, t) {
  const b = brush(ctx, WARM);
  b.solid(P.poly(PLANE.keel, 2), '#c9ab80', CLEAN);
  b.solid(P.poly(PLANE.far, 2), '#e8d2a6', CLEAN);
  b.solid(P.poly(PLANE.near, 2), '#fff1d2', { ...CLEAN, inside() { for (let i = 0; i < 3; i++) b.line('rgba(40, 48, 110, .5)', 5, -150 + i * 62, 20 - i * 9, -60 + i * 72, 6 - i * 8); b.line(fade(RED, 0.8), 7, -232, 62, 190, -4); } });
}
// The dart that was folded flat turns into the plane. pts: corners of the flat sheet, k 0..1
export function morphPlane(ctx, flat, rot, k) {
  const b = brush(ctx, WARM), e = ease(k), c = Math.cos(rot), s = Math.sin(rot);
  const at = (p, q) => p.map(([x, y], i) => { const [u, v] = q[i]; return [mix(x, u * c - v * s, e), mix(y, u * s + v * c, e)]; });
  b.solid(P.poly(at(flat.keel, PLANE.keel), 2), '#c9ab80', CLEAN);
  b.solid(P.poly(at(flat.left, PLANE.far), 2), blend('#f3e2bd', '#e8d2a6', e), CLEAN);
  b.solid(P.poly(at(flat.right, PLANE.near), 2), blend('#f3e2bd', '#fff1d2', e), CLEAN);
}
