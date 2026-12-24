// Santa's phone: a night map without any brands, search, pin, neon route and a card with the name.
// phone(ctx, t, { stage, home, note, typed 0..1, keys, list, fly, pin, route, card, press, hand }): centre of the frame, 760 wide.
import { brush, P, INK, TAU, mix, clamp, rnd, wob, dark, lite, fade, grad, label, ease } from '../core/draw.js';
import { NIGHT } from './sky.js';

const TEAL = '#2fe6d6', RED = '#e4262f', FONT = 'system-ui, sans-serif';
export const SCREEN = { x: 200, y: 200, w: 680, h: 1380 };
const HOUSE = { x: 1010, y: 640 }, FROM = { x: 560, y: 970 };

/* ---------- Map ---------- */

function hut(b, x, y, s, roof, lit = true) {
  b.at(x, y, 0, () => {
    b.flat(P.oval(6, 6, 48, 13), 'rgba(4, 8, 30, .45)');
    b.solid(P.box(-32, -36, 64, 40, 3), '#c6d2f7', { ink: 5, inkColor: '#0d1433', shade: 0.5 });
    b.solid(P.poly([[-46, -32], [-26, -72], [26, -72], [46, -32]], 4), roof, { ink: 5, inkColor: '#0d1433', shade: 0.5 });
    b.flat(P.d('M-27 -72 L27 -72 L36 -54 Q24 -46 14 -54 Q0 -44 -12 -54 Q-24 -46 -36 -54 Z'), '#f1f6ff');
    for (const k of [-15, 13]) b.flat(P.box(k - 7, -25, 15, 16, 2), lit ? '#ffcb5e' : '#53639f');
  }, s);
}
function tree(b, x, y, s) { b.at(x, y, 0, () => { b.solid(P.poly([[-20, 0], [0, -56], [20, 0]], 3), '#2f7a68', { ink: 4, inkColor: '#0c2230', shade: 0.6 }); b.flat(P.poly([[-8, -30], [0, -55], [9, -30], [0, -24]]), '#dff0ff'); }, s); }
function mapStill(ctx) {
  const b = brush(ctx, { depth: 0.3 });
  ctx.fillStyle = '#1a2450'; ctx.fillRect(0, 0, 1800, 2400);
  for (let i = 0; i < 26; i++) b.flat(P.box(rnd(i) * 1700, rnd(i * 3) * 2300, 120 + rnd(i * 5) * 190, 90 + rnd(i * 7) * 170, 18), i % 2 ? '#1f2b5e' : '#202c63');
  // Forest and field
  b.flat(P.blob([[1220, 60], [1600, 20], [1860, 260], [1820, 640], [1540, 700], [1330, 480], [1180, 300]]), '#1d4a55'); b.flat(P.blob([[-60, 1420], [240, 1380], [380, 1600], [300, 1980], [-60, 2060]]), '#1d4a55');
  b.flat(P.blob([[980, 1500], [1360, 1440], [1500, 1700], [1300, 1940], [960, 1860]]), '#233f62');
  // River
  const river = P.d('M-80 420 C240 360 330 640 520 760 S700 1060 900 1090 S1240 1010 1420 1130 S1660 1420 1900 1380');
  b.stroke(river, '#12305e', 128); b.stroke(river, '#2a6fb0', 110); b.stroke(river, '#3f8fd0', 70); ctx.setLineDash([46, 70]); b.stroke(P.d('M-80 400 C240 340 340 620 530 740 S710 1040 910 1072 S1240 990 1430 1112 S1660 1400 1900 1360'), 'rgba(200, 236, 255, .45)', 6); ctx.setLineDash([]);
  // Streets
  const main = ['M560 2460 V1330 C560 1210 730 1150 740 1010 S790 780 1010 700 S1220 520 1180 300 S1240 40 1220 -40', 'M-60 1210 C240 1190 420 1330 560 1330 S980 1360 1180 1290 S1620 1190 1860 1230'];
  const small = ['M160 -40 V620 M160 860 V2440', 'M-40 180 H1200', 'M420 -40 C440 260 420 380 640 520 S960 600 1010 700', 'M1010 700 C1200 760 1420 800 1860 780', 'M740 1010 C600 960 420 980 160 960', 'M1180 1290 V2440', 'M160 1700 H1860', 'M160 2080 H1860', 'M860 1700 V2440', 'M1540 1220 V2440', 'M800 -40 C780 120 820 300 640 520', 'M1470 -40 C1440 300 1520 520 1440 790 S1420 1100 1400 1240'];
  for (const d of small) b.stroke(P.d(d), '#0f1738', 30); for (const d of main) b.stroke(P.d(d), '#0f1738', 48);
  for (const d of small) b.stroke(P.d(d), '#4a5c9e', 20); for (const d of main) b.stroke(P.d(d), '#7486c9', 34);
  ctx.setLineDash([18, 20]); for (const d of main) b.stroke(P.d(d), 'rgba(235, 241, 255, .6)', 4); ctx.setLineDash([]);
  for (const [x, y, a] of [[650, 868, 0.95], [1410, 1130, 1.6]]) b.at(x + 88, y + 96, a, () => { for (const k of [-24, 24]) b.line('#e4b777', 7, -70, k, 70, k); });
  for (let i = 0; i < 40; i++) { const x = 1240 + rnd(i) * 520, y = 90 + rnd(i * 3) * 520; if (Math.abs(x - 1470) < 50) continue; tree(b, x, y, 0.8 + rnd(i) * 0.5); }
  for (let i = 0; i < 26; i++) tree(b, 10 + rnd(i * 5) * 120 + (i % 3) * 70, 1470 + rnd(i * 9) * 500, 0.9);
  const R = ['#b8544a', '#9a7a55', '#7a5f9a', '#4f86a8'];
  [[270, 130], [560, 110], [690, 330], [300, 330], [280, 560], [860, 420], [1000, 110], [1100, 210], [820, 640], [1290, 660], [1290, 880], [1560, 900], [880, 900], [320, 900], [430, 1090], [300, 1300], [690, 1270], [880, 1260], [1040, 1400], [420, 1440], [680, 1480], [700, 1650], [400, 1660], [930, 1640], [1300, 1640], [1420, 1400], [1660, 1340], [300, 2030], [640, 2020], [1000, 2020]].forEach(([x, y], i) => hut(b, x, y, 1.05, R[i % 4], i % 5 !== 2));
}

/* ---------- Interface ---------- */

const UA = ['йцукенгшщзхї', 'фівапролджєґ', 'ячсмитьбю’'], EN = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const KB = 912; // top of the keyboard
export function keyAt(ch) {
  const c = ch.toLowerCase().replace(/['ʼ]/, '’');
  for (const rows of [UA, EN]) for (let r = 0; r < 3; r++) { const i = rows[r].indexOf(c); if (i >= 0) { const n = rows[r].length, w = Math.min(660 / n, 62), x0 = 340 - w * n / 2; return { x: x0 + w * (i + 0.5), y: KB + 62 + r * 104, w, en: rows === EN, c }; } }
  if (ch === ' ') return { x: 340, y: KB + 374, w: 330, c: ' ' };
  return { x: 96, y: KB + 374, w: 100, c: '?' };
}
function keyboard(b, ch, down) {
  const k = ch ? keyAt(ch) : null, rows = k?.en ? EN : UA;
  b.flat(P.box(-10, KB - 8, 700, 520), '#141b3c'); b.line('#33407a', 3, 0, KB - 8, 680, KB - 8);
  const cap = (x, y, w, text, hot) => { b.flat(P.box(x - w / 2 + 4, y - 40 + (hot ? 4 : 6), w - 8, 84, 12), '#090e26'); b.flat(P.box(x - w / 2 + 4, y - 44 + (hot ? 5 : 0), w - 8, 84, 12), hot ? TEAL : '#36427c'); if (text) label(b.ctx, text, x, y - 1 + (hot ? 5 : 0), { size: 42, weight: 600, font: FONT, color: hot ? '#07252a' : '#f1f5ff' }); };
  rows.forEach((row, r) => { const n = row.length, w = Math.min(660 / n, 62), x0 = 340 - w * n / 2; for (let i = 0; i < n; i++) cap(x0 + w * (i + 0.5), KB + 62 + r * 104, w, row[i], down && k?.c === row[i]); });
  cap(96, KB + 374, 120, '123', down && k?.c === '?'); cap(340, KB + 374, 330, '', down && k?.c === ' '); cap(584, KB + 374, 130, 'OK', false);
}
function wrap(ctx, text, max, font) {
  ctx.font = font; const out = []; let line = '';
  for (const w of text.split(' ')) { const n = line ? `${line} ${w}` : w; if (line && ctx.measureText(n).width > max) { out.push(line); line = w; } else line = n; }
  out.push(line); return out;
}
// Two lines cut at the end of a sentence when both fit, otherwise by words
function sentences(ctx, text, max, font) {
  ctx.font = font; const cuts = [...text.matchAll(/\. /g)].map((m) => [text.slice(0, m.index + 1), text.slice(m.index + 2)]).filter((p) => p.every((l) => ctx.measureText(l).width <= max));
  return cuts.length ? cuts.sort((p, q) => Math.abs(p[0].length - p[1].length) - Math.abs(q[0].length - q[1].length))[0] : wrap(ctx, text, max, font);
}
function lens(b, x, y) { b.stroke(P.oval(x, y, 15), '#c8d4ff', 6); b.line('#c8d4ff', 7, x + 11, y + 11, x + 23, y + 23); }
function marker(b, x, y, s = 1) { b.at(x, y, 0, () => { b.solid(P.d('M0 0 C-14 -34 -46 -52 -46 -90 A46 46 0 1 1 46 -90 C46 -52 14 -34 0 0 Z'), RED, { ink: 7, shade: 1 }); b.solid(P.oval(0, -90, 19), '#ffffff', { ink: 5, shade: 0 }); }, s); }

const ROUTE = 'M560 970 C625 972 690 988 740 1010 C750 870 790 780 1010 700';
let routeLength = 0;
function lengthOf() { if (!routeLength) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ROUTE); routeLength = p.getTotalLength(); } return routeLength; }

function screen(ctx, t, o) {
  const { stage, home, note, typed = 0, kb = 0, list = 0, tapList = 0, fly = 0, pin = 0, route = 0, card = 0, press = 0, focus = 0, letter, down } = o;
  const b = brush(ctx, { depth: 0.25 }), { w, h } = SCREEN;
  // The map flies: rises a bit, moves, then dives to the hut
  const e = ease(fly), z = mix(0.62, 0.95, e) - Math.sin(Math.min(1, fly) * Math.PI) * 0.12, cx = mix(760, 800, e) + Math.sin(t * 0.3) * 5, cy = mix(1250, 808, e), sx = 340, sy = mix(690, 720, e);
  ctx.save(); ctx.translate(sx, sy); ctx.scale(z, z); ctx.rotate(-0.1 * Math.sin(fly * Math.PI)); ctx.translate(-cx, -cy);
  if (stage) stage.layer(ctx, 's05-map', 0, 0, 1800, 2400, mapStill, 1.1); else mapStill(ctx);
  // Lights of the town breathe
  for (let i = 0; i < 9; i++) b.glow(300 + rnd(i) * 1100, 200 + rnd(i * 5) * 1500, 120, '#ffb95a', 0.1 + 0.08 * wob(t, i));
  if (fly > 0.5) {
    const q = clamp((fly - 0.5) * 2); b.glow(HOUSE.x, HOUSE.y - 30, 250, '#ffc864', 0.55 * q);
    for (let i = 0; i < 2; i++) { const k = (t * 0.6 + i / 2) % 1; b.alpha((1 - k) * pin, () => b.stroke(P.oval(HOUSE.x, HOUSE.y + 6, 50 + k * 130, 22 + k * 56), TEAL, 7)); }
    hut(b, HOUSE.x, HOUSE.y + 14, 1.05 + 0.75 * q, '#c0553f');
    if (route > 0) {
      const L = lengthOf(), p = P.d(ROUTE); ctx.save(); ctx.setLineDash([L * route, L * 2]); b.neon(p, TEAL, 17); ctx.restore();
      if (route >= 1) { ctx.save(); ctx.setLineDash([10, 60]); ctx.lineDashOffset = -t * 120; b.stroke(p, '#ffffff', 8); ctx.restore(); }
    }
    b.at(FROM.x, FROM.y, 0, () => { b.glow(0, 0, 120, TEAL, 0.7 * q); b.solid(P.oval(0, 0, 36), '#ffffff', { ink: 7, shade: 0 }); b.solid(P.poly([[0, -23], [18, 17], [0, 8], [-18, 17]], 3), RED, { ink: 4, shade: 0 }); }, q);
  }
  ctx.restore();
  // Pin with the name: in screen units, always sharp
  if (pin > 0) {
    const hx = sx + (HOUSE.x - cx) * z, hy = sy + (HOUSE.y - 74 - cy) * z, drop = pin < 1 ? (1 - pin) * -520 : 0, sq = o.pinSquash ?? 0;
    b.at(hx, hy + drop, 0, () => marker(b, 0, 0, 1.05), 1 + sq * 0.5, 1 - sq);
    if (o.tag > 0) {
      ctx.font = `800 66px ${FONT}`; const tw = Math.min(560, ctx.measureText(home).width), bw = tw + 64, x = clamp(hx, bw / 2 + 18, w - bw / 2 - 18), y = hy - 206;
      b.at(x, y, 0, () => { b.flat(P.box(-bw / 2 + 6, -46, bw, 100, 30), 'rgba(4, 8, 30, .45)'); b.solid(P.box(-bw / 2, -54, bw, 100, 30), '#ffffff', { ink: 7, shade: 0.4 }); b.flat(P.poly([[hx - x - 18, 41], [hx - x + 18, 41], [hx - x, 66]]), '#ffffff'); label(ctx, home, 0, -2, { size: 66, max: 560, weight: 800, font: FONT, color: '#b3121f', min: 20 }); }, o.tag);
    }
  }
  ctx.fillStyle = grad(ctx, 0, 0, 0, 230, [0, 'rgba(10, 15, 44, .9)'], [1, 'rgba(10, 15, 44, 0)']); ctx.fillRect(0, 0, w, 230);
  // Status row
  label(ctx, '23:58', 74, 40, { size: 32, font: FONT, color: '#f1f5ff' }); for (let i = 0; i < 4; i++) b.flat(P.box(530 + i * 13, 50 - 7 - i * 6, 8, 8 + i * 6, 2), '#f1f5ff'); b.stroke(P.box(594, 27, 44, 24, 6), '#f1f5ff', 3.5); b.flat(P.box(599, 32, 29, 14, 3), '#5be38a');
  // Search
  b.flat(P.box(24, 86, 632, 104, 52), 'rgba(4, 8, 30, .5)'); b.flat(P.box(24, 78, 632, 104, 52), '#f4f7ff'); b.stroke(P.box(24, 78, 632, 104, 52), focus ? TEAL : '#8b9ad8', focus ? 8 : 4);
  b.stroke(P.oval(72, 126, 15), '#53639f', 7); b.line('#53639f', 8, 83, 137, 95, 149);
  ctx.save(); ctx.font = `700 62px ${FONT}`; const full = ctx.measureText(home).width, size = Math.max(20, Math.min(62, 62 * 500 / full)), chars = [...home], n = Math.min(chars.length, Math.floor(typed * chars.length + 1e-6)), text = chars.slice(0, n).join('');
  if (n) label(ctx, text, 118, 132, { size, weight: 700, font: FONT, color: '#151d45', align: 'left' }); else label(ctx, 'Куди летимо?', 118, 132, { size: 48, weight: 500, font: FONT, color: '#8390c4', align: 'left' });
  if (focus && Math.sin(t * 7) > -0.2 && fly <= 0) { ctx.font = `700 ${size}px ${FONT}`; const cw = n ? ctx.measureText(text).width : 0; b.line('#12a99c', 6, 126 + cw, 102, 126 + cw, 158); }
  ctx.restore();
  // Suggestion
  if (list > 0) b.alpha(list, () => b.at(0, (1 - list) * -30, 0, () => {
    b.flat(P.box(24, 212, 632, 150, 34), 'rgba(4, 8, 30, .5)'); b.flat(P.box(24, 204, 632, 150, 34), tapList ? '#bdf5ef' : '#ffffff'); marker(b, 88, 316, 0.58);
    label(ctx, home, 146, 262, { size: 58, max: 480, weight: 800, font: FONT, color: '#151d45', align: 'left', min: 20 }); b.line('#c3cdf0', 9, 150, 318, 380, 318); b.line('#c3cdf0', 9, 404, 318, 480, 318);
  }));
  if (kb > 0) b.at(0, (1 - kb) * 520, 0, () => keyboard(b, letter, down));
  // Card with the trip
  if (card > 0) b.at(0, (1 - card) * 560, 0, () => {
    b.flat(P.box(0, 902, w, 640, 46), 'rgba(4, 8, 30, .45)'); b.flat(P.box(0, 914, w, 640, 46), '#f7f9ff'); b.flat(P.box(296, 928, 88, 9, 5), '#c3cdf0');
    label(ctx, home, 340, 1000, { size: 100, max: 600, weight: 800, font: FONT, color: '#b3121f', min: 24 });
    const lines = sentences(ctx, note, 610, `600 50px ${FONT}`); lines.forEach((l, i) => label(ctx, l, 340, 1094 + i * 60, { size: 50, max: 620, weight: 600, font: FONT, color: '#26315f' }));
    b.at(340, 1290, 0, () => { b.glow(0, 0, 360, TEAL, 0.25 + 0.12 * Math.sin(t * 3), 120); b.flat(P.box(-296, -56, 592, 124, 58), '#0c7f78'); b.at(0, press * 9, 0, () => { b.flat(P.box(-296, -66, 592, 124, 58), press > 0.5 ? '#9ff8ee' : TEAL); label(ctx, 'Поїхали', 0, -3, { size: 64, weight: 800, font: FONT, color: '#07323a' }); }); }, 1 - press * 0.03);
  });
  // Reflection on the glass
  ctx.fillStyle = 'rgba(255, 255, 255, .045)'; ctx.fill(P.poly([[330, 0], [560, 0], [60, h], [-170, h]]));
}

/* ---------- Hands ---------- */

const GLOVE = '#f6f3ec', GL2 = '#c5cbe0';
function sleeveTo(b, x0, y0, x1, y1, w) {
  const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0);
  b.at(x0, y0, a, () => {
    for (let i = Math.ceil(l / 120); i >= 0; i--) b.solid(P.oval(130 + i * 124, 0, 104, w * (0.62 + i * 0.03)), i % 2 ? '#d9202b' : RED, { ink: 9, shade: 1.6, inside() { b.stroke(P.line(100 + i * 124, -w * 0.34, 130 + i * 124, -w * 0.44, 170 + i * 124, -w * 0.4), '#ff7a68', 14); } });
    b.solid(P.box(-10, -w * 0.52, 82, w * 1.04, 22), '#9c1424', { ink: 9, inside() { for (let y = -w * 0.44; y < w * 0.5; y += 26) b.line('#6d0d1b', 8, 2, y, 60, y); } });
    b.solid(P.box(-40, -w * 0.45, 24, w * 0.9, 8), TEAL, { ink: 7, shade: 0.4 });
  });
}
// The thumb of the other hand: (x, y) is its tip
export function typingHand(ctx, x, y, { light = NIGHT, press = 0 } = {}) {
  const b = brush(ctx, light);
  b.at(x, y, 0, () => {
    sleeveTo(b, 356, 500, 760, 1160, 270);
    b.solid(P.blob([[120, 190], [240, 130], [390, 190], [478, 320], [470, 470], [360, 560], [220, 520], [130, 400], [100, 290]]), GLOVE, { ink: 10, shade: 2.6 });
    for (const [px, py, r] of [[168, 470, 0.5], [128, 392, 0.4], [112, 312, 0.3]]) b.at(px, py, r, () => b.solid(P.box(-54, -36, 150, 72, 36), GLOVE, { ink: 9, shade: 1.6 }));
    b.solid(P.d('M-34 8 C-46 -26 -6 -50 28 -28 C110 40 190 96 300 168 C350 210 330 300 260 290 C170 262 60 150 -34 8 Z'), press > 0.4 ? '#ffffff' : GLOVE, { ink: 10, shade: 2.2, inside() { b.stroke(P.d('M6 -14 C70 40 130 82 190 124'), 'rgba(255,255,255,.95)', 12); } });
    b.stroke(P.d('M196 250 C230 270 262 262 280 240'), GL2, 9);
  });
}

// Whole close shot of the phone with both hands
export function phone(ctx, t, o) {
  const b = brush(ctx, NIGHT), { x, y, w, h } = SCREEN;
  sleeveTo(b, 470, 1716, 300, 2260, 330);
  b.solid(P.blob([[130, 1400], [420, 1240], [740, 1240], [880, 1420], [820, 1660], [600, 1790], [370, 1770], [150, 1640]]), GLOVE, { ink: 10, shade: 2.6 });
  b.glow(540, 880, 900, '#7fb4ff', 0.3);
  b.solid(P.box(x - 34, y - 38, w + 68, h + 76, 92), grad(ctx, x, 0, x + w, 0, [0, '#4b5674'], [0.5, '#1d2436'], [1, '#39435e']), { ink: 10, shade: 0.8 });
  b.stroke(P.box(x - 24, y - 28, w + 48, h + 56, 84), 'rgba(190, 215, 255, .35)', 4);
  ctx.save(); ctx.clip(P.box(x, y, w, h, 62)); ctx.translate(x, y); screen(ctx, t, o); ctx.restore();
  b.stroke(P.box(x, y, w, h, 62), INK, 8); b.solid(P.box(490, y + 16, 100, 26, 13), '#0a0d18', { ink: 0, shade: 0 });
  // Fingers around the edges
  for (let i = 0; i < 4; i++) b.at(934, 1010 + i * 98, 0.06 * (i - 1.5), () => { b.solid(P.box(-52, -44, 118, 88, 42), GLOVE, { ink: 9, shade: 1.6 }); b.line('#ffffff', 9, -20, -20, 26, -22); });
  b.at(138, 1400, -1.62, () => { b.solid(P.box(-150, -58, 350, 112, 56), GLOVE, { ink: 10, shade: 2 }); b.line('#ffffff', 12, 60, -30, 150, -32); });
}
// Small phone in the hand, seen from its back; screen shines to the left
export function phoneSmall(b, t, on = 1, swipe = null) {
  // The thumb slides over the screen, we see its tip behind the edge
  if (swipe != null) b.at(-14, 4 - swipe * 44, -0.25, () => b.solid(P.box(-20, -17, 44, 34, 17), GLOVE, { ink: 5, shade: 0.5 }));
  b.solid(P.box(-10, -72, 62, 128, 12), '#2a3044', { ink: 5.5, shade: 0.7, inside() { b.line('rgba(255,255,255,.25)', 6, 30, -80, 0, 60); } });
  b.solid(P.box(20, -62, 24, 36, 8), '#141a2a', { ink: 4, shade: 0 }); b.flat(P.oval(32, -53, 6), '#6f86c9'); b.flat(P.oval(32, -36, 6), '#6f86c9');
  if (on > 0) { b.line(lite(TEAL, 0.5), 6, -10, -62, -10, 46); b.glow(-14, -8, 90, '#8fe9ff', 0.8 * on); }
}
void TAU; void dark; void fade; void lens;
