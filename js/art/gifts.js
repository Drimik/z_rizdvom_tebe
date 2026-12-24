// Ten presents. Each one stands around (0, 0), about 500 x 500, and shows its trick from t = 1.2 to 5; then it just lives.
// t = 0 is how it looks from the box.
import { brush, P, INK, TAU, mix, clamp, key, span, hump, wob, rnd, dark, lite, fade, grad, label } from '../core/draw.js';

const LIGHT = { x: -11, y: -12, shade: '#23114a', depth: 0.32, rim: '#fff2c4', rx: 6, ry: -3 };
const HAND = 'Caveat, cursive';

// Small friendly face: mood 'sleep' | 'ok' | 'joy' | 'sad' | 'wow'
function face(b, x, y, s, mood, t = 0, blush = true) {
  b.at(x, y, 0, () => {
    if (blush) for (const k of [-1, 1]) b.flat(P.oval(k * 62, 22, 19, 12), 'rgba(255, 110, 120, .5)');
    const blink = mood !== 'sleep' && mood !== 'joy' && (t + 1) % 2.9 < 0.12;
    for (const k of [-1, 1]) {
      if (mood === 'sleep' || blink) b.stroke(P.line(k * 36 - 15, -4, k * 36, 7, k * 36 + 15, -4), INK, 8);
      else if (mood === 'joy') b.stroke(P.line(k * 36 - 15, 6, k * 36, -14, k * 36 + 15, 6), INK, 8);
      else { b.flat(P.oval(k * 36, 0, 12, mood === 'wow' ? 18 : 15), INK); b.flat(P.oval(k * 36 + 4, -6, 4.5), '#ffffff'); if (mood === 'sad') b.line(INK, 6, k * 50, -24, k * 24, -33); }
    }
    if (mood === 'joy') b.solid(P.d('M-22 16 H22 C22 44 -22 44 -22 16 Z'), '#7a1f33', { ink: 6, shade: 0, inside() { b.flat(P.oval(0, 40, 14, 9), '#ff7d86'); } });
    else if (mood === 'wow') b.solid(P.oval(0, 30, 11, 14), '#7a1f33', { ink: 6, shade: 0 });
    else if (mood === 'sad') b.stroke(P.line(-15, 34, 0, 20, 15, 34), INK, 7);
    else if (mood === 'sleep') b.stroke(P.oval(0, 25, 7, 8), INK, 6);
    else b.stroke(P.line(-16, 20, 0, 34, 16, 20), INK, 7);
  }, s);
}
const heart = (b, x, y, s, c = '#ff4a5e') => b.at(x, y, 0, () => b.solid(P.d('M0 34 C-46 4 -42 -34 -20 -34 C-8 -34 0 -24 0 -16 C0 -24 8 -34 20 -34 C42 -34 46 4 0 34 Z'), c, { ink: 6 / Math.max(0.5, s), shade: 0.6 }), s);
const pop = (t, a) => key(t, [[a, 0], [a + 0.5, 1, 'back']]);
function confetti(b, t, a, n = 26, r = 300) { const q = (t - a) / 1.7; if (q <= 0 || q >= 1) return; for (let i = 0; i < n; i++) { const w = rnd(i) * TAU, d = r * (0.4 + rnd(i * 3)) * (1 - (1 - q) ** 3); b.alpha(1 - q * q, () => b.at(Math.cos(w) * d, Math.sin(w) * d - 60 + q * q * 240, q * 9 + i, () => b.flat(P.box(-9, -5, 18, 10, 2), ['#ffd257', '#ff5a4e', '#4fe08a', '#58b8ff', '#ff7ad1'][i % 5]))); } }
function snooze(b, t, x, y) { for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; b.alpha(Math.sin(k * Math.PI), () => label(b.ctx, 'z', x + k * 80 + Math.sin(k * 8) * 10, y - k * 130, { size: 44 + k * 46, font: HAND, color: '#ffffff' })); } }

/* ---------- The gifts ---------- */

function blanket(b, t) {
  const wrap = span(t, 1.2, 2.1), br = Math.sin(t * 2) * 5, w = 210 + br - wrap * 26, slap = hump(t, 2.95, 3.5);
  const plaid = () => { for (let i = -6; i < 7; i++) { b.line('rgba(255, 210, 87, .85)', 9, i * 72 + 20, -300, i * 72 - 40, 300); b.line('rgba(12, 70, 82, .55)', 17, i * 72 + 52, -300, i * 72 - 8, 300); b.line('rgba(255, 210, 87, .85)', 9, -300, i * 72 + 10, 300, i * 72 + 34); b.line('rgba(12, 70, 82, .4)', 17, -300, i * 72 + 44, 300, i * 72 + 68); } };
  // Alarm clock that rings and gets a slap
  const ring = t > 2.3 && t < 3.15 ? Math.sin(t * 90) * 0.08 : 0;
  b.at(212, 126 + slap * 14, ring, () => {
    for (const k of [-1, 1]) { b.solid(P.oval(k * 38, -62, 25, 20, k * 0.6), '#ffd257', { ink: 6 }); b.bar('#8d9cab', 8, k * 30, 48, k * 44, 66); }
    b.solid(P.oval(0, 0, 62), '#e4262f', { ink: 8 }); b.solid(P.oval(0, 0, 45), '#fffaf0', { ink: 5, shade: 0.5 }); b.line(INK, 7, 0, 0, 0, -28); b.line(INK, 7, 0, 0, 20, 10);
  }, 1, 1 - slap * 0.2);
  b.solid(P.d(`M${-w} 190 C${-w - 50} 40 ${-w + 16} -210 0 -${222 + br} C${w - 16} -210 ${w + 50} 40 ${w} 190 C${w - 60} 226 ${-w + 60} 226 ${-w} 190 Z`), '#2f8f99', { ink: 9, shade: 2.4, inside: plaid });
  b.solid(P.oval(0, -70, 122, 106 + br), '#ffe2c4', { ink: 8, shade: 0.8 }); face(b, 0, -72, 1.12, t > 2.3 && t < 3.05 ? 'sad' : 'sleep', t);
  for (const k of [-1, 1]) b.solid(P.d(`M${k * w} 196 C${k * (w + 34)} 40 ${k * mix(w + 60, 90, wrap)} ${mix(-30, 4, wrap)} ${k * mix(w - 10, -56, wrap)} ${mix(110, 60, wrap)} C${k * mix(w - 40, -30, wrap)} ${mix(170, 160, wrap)} ${k * 60} 214 ${k * w} 196 Z`), '#3aa6b0', { ink: 8, shade: 1.6, inside: plaid });
  if (slap > 0) b.at(mix(120, 208, slap), mix(120, 66, slap), 0.4, () => b.solid(P.oval(0, 0, 54, 38), '#3aa6b0', { ink: 8, inside: plaid }));
  const q = pop(t, 3.3); if (q > 0) b.at(212, -60, 0.08, () => { b.solid(P.box(-76, -40, 152, 80, 26), '#ffffff', { ink: 7 }); label(b.ctx, '+5 хв', 0, 2, { size: 52, weight: 800, color: '#e4262f' }); }, q);
  if (t < 2.2 || t > 3.6) snooze(b, t, -40, -230);
}

function monday(b, t) {
  const press = key(t, [[1.9, 0], [2.15, 1, 'in'], [2.5, 1], [2.8, 0, 'back']]), flip = span(t, 2.3, 2.8, 'in'), done = t > 2.55, jolt = hump(t, 2.15, 2.6) * Math.sin(t * 60) * 5;
  b.ctx.translate(jolt, 0);
  // Calendar
  b.at(0, -128, -0.03, () => {
    b.solid(P.box(-122, -118, 244, 220, 18), '#ffffff', { ink: 8 }); b.solid(P.box(-122, -118, 244, 60, 14), done ? '#2c9a78' : '#e4262f', { ink: 7 });
    label(b.ctx, done ? 'ВТ' : 'ПН', 0, 24, { size: 136, weight: 900, color: done ? '#2c9a78' : '#24305c' });
    if (flip > 0 && flip < 1) { b.at(0, -58, 0, () => { b.solid(P.box(-122, 0, 244, 160, 12), '#ffffff', { ink: 7 }); if (flip < 0.5) label(b.ctx, 'ПН', 0, 82, { size: 136, weight: 900, color: '#24305c' }); }, 1, 1 - flip * 2); }
    for (const x of [-62, 62]) { b.stroke(P.line(x, -140, x, -98), INK, 20); b.stroke(P.line(x, -140, x, -98), '#b9c6d1', 9); }
  });
  // Base with the stripes and the button
  b.solid(P.box(-206, 116, 412, 118, 26), '#ffd02e', { ink: 9, shade: 1.6, inside() { for (let i = -6; i < 8; i++) b.flat(P.poly([[i * 66, 250], [i * 66 + 34, 250], [i * 66 + 84, 100], [i * 66 + 50, 100]]), '#232830'); b.flat(P.box(-170, 138, 340, 72, 18), '#8d9cab'); } });
  b.stroke(P.box(-170, 138, 340, 72, 18), INK, 6);
  b.solid(P.d(`M-124 ${142 + press * 26} V${100 + press * 34} C-124 ${20 + press * 60} 124 ${20 + press * 60} 124 ${100 + press * 34} V${142 + press * 26} C60 ${168 + press * 12} -60 ${168 + press * 12} -124 ${142 + press * 26} Z`), press > 0.5 ? '#ff6a5e' : '#e4262f', { ink: 9, shade: 1.6, inside() { b.flat(P.oval(-50, 78 + press * 40, 36, 15, -0.3), 'rgba(255,255,255,.55)'); } });
  if (press > 0.5) b.glow(0, 90, 300, '#ff6a5e', 0.5);
  confetti(b, t, 2.55, 34, 330);
}

function silence(b, t) {
  const { ctx } = b, up = key(t, [[1.6, 0], [2.1, 1, 'back']]), out = clamp((t - 2) / 3);
  for (let i = 0; i < 4; i++) { const k = ((t - 2) * 0.33 + i / 4) % 1; if (t > 2 && t < 7) b.alpha((1 - k) * 0.5 * clamp(7 - t), () => b.stroke(P.oval(0, -160, 60 + k * 420, 40 + k * 330), '#dff1ff', 9 * (1 - k) + 2)); }
  const jar = P.d('M-150 -120 C-196 -90 -200 -50 -200 0 V150 C-200 210 -170 226 -120 226 H120 C170 226 200 210 200 150 V0 C200 -50 196 -90 150 -120 Z');
  b.solid(jar, grad(ctx, 0, -120, 0, 226, [0, '#152355'], [1, '#4b63b4']), {
    ink: 0, shade: 0, rim: 0,
    inside() {
      for (let i = 0; i < 22; i++) b.flat(P.oval((rnd(i) - 0.5) * 380, -110 + rnd(i * 5) * 170, 2.5), '#ffffff');
      b.glow(84, -30, 130, '#fff1c9', 0.6); b.flat(P.oval(84, -30, 32), '#fff4d6');
      b.flat(P.d('M-220 130 C-120 60 -20 130 60 100 C130 76 180 110 220 100 V240 H-220 Z'), '#dfeaff');
      b.at(-70, 122, 0, () => { b.solid(P.box(-46, -56, 92, 60), '#7a4a3c', { ink: 5 }); b.solid(P.poly([[-64, -52], [0, -108], [64, -52]], 5), '#ffffff', { ink: 5 }); b.solid(P.box(-16, -40, 32, 28, 3), '#ffcf6b', { ink: 4, shade: 0 }); b.glow(0, -26, 80, '#ffb347', 0.6); });
      for (const [x, s] of [[70, 1], [124, 0.75]]) b.at(x, 134, 0, () => { for (let k = 0; k < 3; k++) b.solid(P.poly([[-34 + k * 8, -k * 26], [0, -58 - k * 26], [34 - k * 8, -k * 26]], 3), '#2c7f6d', { ink: 4.5 }); }, s);
      for (let i = 0; i < 26; i++) { const k = (rnd(i * 3) + t * (0.06 + rnd(i) * 0.05)) % 1; b.flat(P.oval((rnd(i * 7) - 0.5) * 380 + Math.sin(t + i) * 12, -120 + k * 340, 4 + rnd(i * 9) * 4), 'rgba(255,255,255,.92)'); }
    },
  });
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill(P.d('M-172 -60 C-180 0 -178 90 -170 160 L-140 160 C-150 90 -150 0 -138 -70 Z'));
  b.stroke(jar, INK, 10); b.solid(P.box(-164, -158, 328, 46, 18), 'rgba(190, 226, 255, .55)', { ink: 9, shade: 0.4 });
  for (let i = 0; i < 16; i++) { const k = ((t - 2) * 0.2 + rnd(i)) % 1; if (out > 0) b.alpha(Math.sin(k * Math.PI) * 0.9, () => b.flat(P.oval((rnd(i * 3) - 0.5) * (200 + k * 420), -160 - k * 260, 5 + rnd(i) * 6), '#ffffff')); }
  b.at(up * 120, -160 - up * 96, up * 0.55, () => { b.solid(P.box(-138, -58, 276, 66, 16), '#c98f5c', { ink: 9, inside() { for (let i = 0; i < 26; i++) b.flat(P.oval((rnd(i) - 0.5) * 260, -50 + rnd(i * 5) * 54, 4, 3), '#96623a'); } }); });
  // Paper tag
  b.at(0, 176, -0.03, () => { b.solid(P.box(-92, -28, 184, 56, 10), '#fff8ea', { ink: 6 }); label(ctx, 'тссс', 0, 0, { size: 50, font: HAND, color: '#24305c' }); });
}

function powerbank(b, t) {
  const { ctx } = b, c = key(t, [[1.3, 0.12], [3.9, 1, 'inOut'], [4, 1]]), full = c > 0.985, hug = 0.5 + 0.5 * Math.sin(t * 3.2), sq = full ? hump(t % 1.5, 0, 0.5) * 0.05 : 0;
  ctx.scale(1 + sq, 1 - sq);
  if (full) b.glow(0, 0, 400, '#4fe08a', 0.35);
  for (const k of [-1, 1]) b.bar('#2a3044', 20, k * 70, 200, k * 74, 244);
  b.solid(P.box(-156, -226, 312, 436, 62), grad(ctx, -156, 0, 156, 0, [0, '#5b6bff'], [1, '#8a4fe0']), { ink: 10, shade: 2.2, inside() { b.stroke(P.line(-122, -160, -126, 40), 'rgba(255,255,255,.4)', 16); } });
  b.solid(P.box(-34, -250, 68, 30, 9), '#8d9cab', { ink: 8 });
  // Charge scale
  b.solid(P.box(-104, -186, 208, 56, 20), '#1a2146', { ink: 7, shade: 0 }); const n = Math.round(c * 5); for (let i = 0; i < 5; i++) b.flat(P.box(-92 + i * 38, -175, 30, 34, 8), i < n ? (c < 0.4 ? '#ff6a5e' : c < 0.8 ? '#ffd257' : '#4fe08a') : '#34406e');
  face(b, 0, -62, 1.15, full ? 'joy' : c < 0.4 ? 'sad' : 'ok', t);
  // Arms hug a heart
  heart(b, 0, 88 - hug * 4, 1.55 + hug * 0.08 + (full ? 0.15 : 0));
  label(ctx, `${Math.round(c * 100)}%`, 0, 84 - hug * 4, { size: 44, weight: 900 });
  for (const k of [-1, 1]) { const p = P.d(`M${k * 160} -20 C${k * 244} 40 ${k * 214} 150 ${k * (78 - hug * 8)} 122`); b.stroke(p, INK, 48); b.stroke(p, '#7a5cf0', 34); b.solid(P.oval(k * (74 - hug * 8), 120, 30), '#ffffff', { ink: 7 }); }
  if (full) for (let i = 0; i < 6; i++) { const k = (t * 0.4 + i / 6) % 1; b.alpha(Math.sin(k * Math.PI), () => heart(b, (rnd(i) - 0.5) * 420, -120 - k * 220, 0.5 + rnd(i * 3) * 0.4)); }
}

function sun(b, t) {
  const { ctx } = b, r = key(t, [[1.2, 0], [2.7, 1, 'back']]), y = mix(20, -96, r), warm = clamp(r);
  b.glow(0, y, 700, '#ffc93a', 0.62 * warm); b.glow(0, y, 300, '#ffe9a0', 0.6 * warm);
  b.at(0, y, t * 0.25, () => { for (let i = 0; i < 12; i++) { const l = mix(6, 62 + 14 * Math.sin(t * 3 + i * 1.7), r); if (l > 8) b.at(0, 0, i / 12 * TAU, () => b.solid(P.poly([[-20, -146], [0, -150 - l], [20, -146]], 5), i % 2 ? '#ffb02e' : '#ffd02e', { ink: 7, shade: 0 })); } });
  b.solid(P.oval(0, y, 142), grad(ctx, 0, y - 140, 0, y + 140, [0, '#ffe45c'], [1, '#ffb02e']), { ink: 9, shade: 1.2 }); face(b, 0, y - 18, 1.25, t < 1.6 ? 'sleep' : 'joy', t);
  // Denim pocket
  const p = P.poly([[-190, 40], [190, 40], [176, 214], [0, 262], [-176, 214]], 16);
  b.solid(p, '#3d5fa8', { ink: 10, shade: 2.2, inside() { for (let i = 0; i < 90; i++) b.line('rgba(255,255,255,.09)', 3, (rnd(i) - 0.5) * 380, 40 + rnd(i * 3) * 220, (rnd(i) - 0.5) * 380 + 10, 52 + rnd(i * 3) * 220); b.flat(P.box(-220, 30, 440, 46), 'rgba(20, 36, 80, .3)'); } });
  ctx.save(); ctx.setLineDash([15, 11]); b.stroke(P.poly([[-168, 92], [168, 92], [156, 200], [0, 240], [-156, 200]], 12), '#ffcf6b', 5); b.line('#ffcf6b', 5, -170, 62, 170, 62); ctx.restore();
  for (const x of [-166, 166]) b.solid(P.oval(x, 64, 12), '#e0a24a', { ink: 5 });
}

function borscht(b, t) {
  const { ctx } = b, bowl = pop(t, 3.0), to = 0.72;
  const a = t < 1.2 ? Math.sin(t * 2) * 0.3 - 1.4 : t < 3.3 ? -1.4 + (t - 1.2) * 9 + Math.sin(t * 13) * 1.2 : key(t, [[3.3, to + 1.5], [4.3, to, 'elastic']]) + Math.sin(t * 5) * 0.03;
  b.at(-34, 34, 0, () => {
    b.solid(P.oval(0, -214, 34), '#e0a24a', { ink: 9 }); b.stroke(P.oval(0, -214, 15), INK, 6); b.solid(P.box(-24, -200, 48, 34, 8), '#e0a24a', { ink: 8 });
    b.solid(P.oval(0, 0, 186), grad(ctx, -180, -180, 180, 180, [0, '#ffd98a'], [1, '#b8772e']), { ink: 10, shade: 1.8 }); b.solid(P.oval(0, 0, 150), '#fff6e2', { ink: 8, shade: 1 });
    for (let i = 0; i < 24; i++) { const q = i / 24 * TAU; b.line('#8a5a2e', i % 6 ? 4 : 8, Math.cos(q) * 138, Math.sin(q) * 138, Math.cos(q) * (i % 6 ? 126 : 118), Math.sin(q) * (i % 6 ? 126 : 118)); }
    label(ctx, 'Пн?', 0, -88, { size: 42, font: HAND, color: '#8a7a6a' }); label(ctx, 'Борщ!', 0, 88, { size: 56, font: HAND, color: '#b3121f' });
    b.at(0, 0, a, () => { b.solid(P.poly([[0, -122], [23, 0], [-23, 0]], 3), '#e4262f', { ink: 6 }); b.solid(P.poly([[0, 122], [23, 0], [-23, 0]], 3), '#8d9cab', { ink: 6 }); });
    b.solid(P.oval(0, 0, 17), '#ffd257', { ink: 6 }); b.flat(P.d('M-120 -70 A140 140 0 0 1 -20 -138 L-26 -108 A110 110 0 0 0 -96 -56 Z'), 'rgba(255,255,255,.6)');
  });
  if (bowl > 0) b.at(168, -152, 0, () => {
    for (let i = 0; i < 3; i++) b.stroke(P.d(`M${-36 + i * 36} -58 q${14 * Math.sin(t * 2.4 + i)} -24 0 -46 t0 -40`), 'rgba(255,255,255,.6)', 9);
    b.solid(P.d('M-122 -22 C-116 78 -60 96 0 96 C60 96 116 78 122 -22 Z'), '#ffffff', { ink: 9, shade: 1.6, inside() { for (let i = -4; i < 5; i++) { b.line('#e4262f', 6, i * 30 - 9, 22, i * 30 + 9, 40); b.line('#e4262f', 6, i * 30 + 9, 22, i * 30 - 9, 40); } } });
    b.solid(P.oval(0, -22, 122, 33), '#ffffff', { ink: 8, shade: 0 }); b.solid(P.oval(0, -20, 104, 25), '#b5172c', { ink: 5, shade: 0 }); b.solid(P.blob([[-34, -24], [-6, -36], [28, -28], [22, -12], [-14, -10]]), '#ffffff', { ink: 4.5, shade: 0.5 });
    for (const [x, y] of [[-62, -20], [54, -14], [40, -30], [-46, -32]]) b.line('#4fb04a', 5, x, y, x + 10, y - 6);
  }, bowl);
}

function remote(b, t) {
  const { ctx } = b, moods = [[0, 'sad', '#58b8ff'], [1.7, 'ok', '#4fe08a'], [2.5, 'wow', '#ff7ad1'], [3.3, 'joy', '#ffd257']], m = moods.filter(([a]) => t >= a).pop(), i = moods.indexOf(m);
  const press = Math.max(...[1.7, 2.5, 3.3, 4.1].map((a) => hump(t, a - 0.14, a + 0.16))), flash = hump(t, m[0], m[0] + 0.7);
  b.glow(0, 0, 520, m[2], 0.4 + flash * 0.4);
  if (i > 0) b.alpha(flash, () => b.stroke(P.oval(0, -120, 170 + (t - m[0]) * 340), m[2], 14));
  ctx.rotate(-0.12 + press * 0.02);
  b.solid(P.box(-118, -250, 236, 490, 56), '#2f3a5e', { ink: 10, shade: 2.2, inside() { b.stroke(P.line(-90, -200, -92, 170), 'rgba(255,255,255,.2)', 13); } });
  b.solid(P.box(-88, -216, 176, 150, 30), m[2], { ink: 8, shade: 0.5 }); face(b, 0, -150, 0.95, m[1], t, m[1] === 'joy');
  const btn = (x, y, r, c, hit, art) => { const d = hit ? press * 9 : 0; b.solid(P.oval(x, y + 9, r), dark(c, 0.5), { ink: 7, shade: 0 }); b.solid(P.oval(x, y + d, r), c, { ink: 7, shade: 0.7 }); b.at(x, y + d, 0, art); };
  btn(-46, -14, 31, '#58b8ff', i === 0, () => b.line('#ffffff', 8, -12, 0, 12, 0)); btn(46, -14, 31, '#4fe08a', t > 1.5 && t < 3.6, () => { b.line('#ffffff', 8, -12, 0, 12, 0); b.line('#ffffff', 8, 0, -12, 0, 12); });
  btn(-46, 62, 31, '#ff7ad1', false, () => heart(b, 0, 1, 0.42, '#ffffff')); btn(46, 62, 31, '#ffd257', false, () => { b.flat(P.oval(0, 0, 9), '#ffffff'); });
  btn(0, 158, 48, '#e4262f', t > 3.9 && t < 4.5, () => { b.solid(P.d('M-23 -9 H-9 L7 -23 V23 L-9 9 H-23 Z'), '#ffffff', { ink: 4, shade: 0 }); b.line('#ffffff', 7, 16, -11, 32, 11); b.line('#ffffff', 7, 32, -11, 16, 11); });
  // The inner critic goes mute
  const q = pop(t, 0.9) * (1 - span(t, 4.6, 5.1, 'in')); if (q > 0) b.at(196, -196, 0.12, () => { b.solid(P.tufts([[-84, 6], [-62, -42], [-8, -56], [54, -46], [86, 0], [58, 42], [0, 52], [-56, 44]], 0.24), '#d6dbea', { ink: 7 }); label(ctx, t < 4.15 ? 'бла-бла' : '…', 0, 0, { size: 38, max: 130, weight: 800, color: '#3b4666' }); if (t > 4.1) { b.line(INK, 20, -58, -38, 58, 38); b.line('#e4262f', 11, -58, -38, 58, 38); } }, q);
}

function cloud(b, t) {
  const { ctx } = b, hop = Math.max(hump(t, 1.4, 1.9), hump(t, 2.05, 2.55), t > 5.5 ? hump((t - 5.5) % 3.4, 0, 0.5) * 0.6 : 0), tail = Math.sin(t * 17) * 22, y = -30 - hop * 74, sq = hop > 0 ? -hop * 0.06 : Math.sin(t * 2.4) * 0.015;
  for (let i = 0; i < 18; i++) { const k = (rnd(i) + t * 0.42) % 1; b.alpha(Math.sin(k * Math.PI) * clamp((t - 0.9) * 2), () => { const x = (rnd(i * 3) - 0.5) * 360 + Math.sin(t * 2 + i) * 10, yy = 70 + k * 190; for (let q = 0; q < 3; q++) { const a = q / 3 * Math.PI + t; b.line('#ffffff', 5, x - Math.cos(a) * 11, yy - Math.sin(a) * 11, x + Math.cos(a) * 11, yy + Math.sin(a) * 11); } }); }
  // Leash
  b.stroke(P.d(`M-60 ${y + 88} C-150 ${y + 210} -260 ${120 + hop * 40} -262 250`), INK, 22); b.stroke(P.d(`M-60 ${y + 88} C-150 ${y + 210} -260 ${120 + hop * 40} -262 250`), '#e4262f', 11);
  b.at(0, y, hop * -0.07, () => {
    b.solid(P.d(`M176 -6 C214 -30 ${238 + tail * 0.4} ${-70 + tail} ${226 + tail} ${-112} C${206 + tail} ${-126} 180 -80 152 -46 Z`), '#ffffff', { ink: 8 });
    for (const x of [-104, -44, 66, 122]) b.solid(P.box(x - 22, 58, 44, 56 + (hop > 0 ? 14 : 0), 21), '#dfe8ff', { ink: 8 });
    b.solid(P.tufts([[-206, 36], [-214, -30], [-160, -92], [-92, -142], [-6, -168], [78, -140], [146, -98], [206, -36], [200, 42], [140, 88], [56, 100], [-40, 102], [-132, 88]], 0.27), '#ffffff', { ink: 9, shade: 2.3, inside() { b.flat(P.oval(-60, -84, 60, 26, -0.4), 'rgba(255,255,255,.9)'); } });
    // Ears, collar
    for (const k of [-1, 1]) b.solid(P.d(`M${-54 + k * 88} -88 C${-54 + k * 138} -${108 + hop * 60} ${-54 + k * 154} -40 ${-54 + k * 128} -8 C${-54 + k * 104} -6 ${-54 + k * 84} -46 ${-54 + k * 88} -88 Z`), '#cfdcff', { ink: 8 });
    face(b, -54, -26, 1.12, hop > 0.1 ? 'joy' : 'ok', t); b.solid(P.oval(-54, -4, 17, 12), INK, { ink: 0, shade: 0 });
    b.solid(P.d('M-136 66 C-90 96 -10 96 34 66 L38 90 C-10 122 -90 122 -140 90 Z'), '#e4262f', { ink: 7 }); b.solid(P.oval(-52, 116, 19), '#ffd257', { ink: 6 });
  }, 1 + sq, 1 - sq);
}

function oneSock(b, t, c1, c2, mood, sway) {
  b.at(0, 0, sway, () => {
    b.solid(P.d('M-62 -200 H62 V20 C64 70 150 76 164 128 C172 176 120 200 62 196 C-20 192 -64 160 -64 96 Z'), c1, { ink: 9, shade: 1.8, inside() { for (const y of [-128, -64, 0]) b.flat(P.box(-90, y, 200, 28), c2); b.flat(P.oval(146, 150, 50, 56, 0.3), c2); b.flat(P.oval(-46, 150, 52, 50), c2); } });
    b.solid(P.box(-74, -226, 148, 52, 16), c2, { ink: 8, inside() { for (let x = -60; x < 70; x += 17) b.line(dark(c2, 0.25), 5, x, -220, x, -180); } });
    face(b, 10, 72, 0.86, mood, t);
  });
}
function sock(b, t) {
  const come = key(t, [[1.9, 0], [2.5, 1, 'out']]), met = t > 2.5, bump = hump(t, 2.45, 2.9), dance = met ? Math.sin(t * 4.4) * 0.07 : 0;
  b.at(mix(-20, -112, clamp(come * 1.2)), 12, 0, () => oneSock(b, t, '#e4262f', '#fff1d8', met ? 'joy' : t > 1.9 ? 'wow' : 'sad', dance - bump * 0.16), 0.94);
  if (t > 1.9) { b.at(mix(760, 112, come), mix(-320, 12, come), (1 - come) * 5, () => oneSock(b, t + 1, '#e4262f', '#fff1d8', 'joy', -dance + bump * 0.16), -0.94, 0.94); if (come < 1) for (let i = 0; i < 8; i++) b.line('rgba(255,255,255,.7)', 7, mix(760, 112, come) + 130 + i * 22, mix(-320, 12, come) - 60 + i * 16 - 60, mix(760, 112, come) + 180 + i * 22, mix(-320, 12, come) - 86 + i * 16 - 60); }
  if (!met) for (let i = 0; i < 2; i++) { const k = (t * 0.6 + i / 2) % 1; b.alpha(1 - k, () => b.solid(P.d(`M${-34 + i * 62} ${84 + k * 70} q-10 18 0 22 q10 -4 0 -22 Z`), '#8fd6ff', { ink: 4, shade: 0 })); }
  if (met) { const q = pop(t, 2.6); heart(b, 0, -232 + Math.sin(t * 3) * 8, q * 1.25); }
  confetti(b, t, 2.5, 22, 280);
}

function generator(b, t) {
  const { ctx } = b, sneeze = hump(t, 1.35, 1.7), on = clamp((t - 2.1) / 0.5), sh = on * Math.sin(t * 62) * 3.4 + (t > 1.8 && t < 2.1 ? Math.sin(t * 90) * 7 : 0), pull = hump(t, 1.75, 2.15);
  // Clover leaves out of the pipe
  for (let i = 0; i < 16; i++) { const k = ((t - 2.2) * 0.42 + rnd(i)) % 1; if (t > 2.3 && (t - 2.2) * 0.42 > rnd(i) * 0.6) b.alpha(clamp((1 - k) * 2.4), () => b.at(176 + k * 150 * (rnd(i * 5) - 0.25) + Math.sin(k * 7 + i) * 26, -196 - k * 250, t * 2 + i, () => { for (let q = 0; q < 4; q++) b.at(0, 0, q / 4 * TAU, () => b.solid(P.d('M0 0 C-20 -8 -18 -32 -7 -30 C-2 -30 0 -26 0 -22 C0 -26 2 -30 7 -30 C18 -32 20 -8 0 0 Z'), '#3fc46a', { ink: 4, shade: 0.4 })); }, 0.8 + rnd(i * 3) * 0.6)); }
  ctx.translate(sh, sh * 0.5 + sneeze * 10); ctx.rotate(sneeze * 0.05);
  const frame = P.box(-222, -146, 444, 330, 46); b.stroke(frame, INK, 36); b.stroke(frame, '#39445c', 22); b.stroke(frame, 'rgba(255,255,255,.2)', 5);
  for (const x of [-150, 150]) b.solid(P.box(x - 34, 184, 68, 32, 10), '#232830', { ink: 7 });
  b.bar('#8d9cab', 22, 176, -96, 176, -176); b.solid(P.box(152, -200, 48, 26, 8), '#5d6a83', { ink: 7 });
  b.solid(P.box(-176, -190, 300, 104, 30), '#ff6a3a', { ink: 9, shade: 1.6, inside() { b.stroke(P.line(-140, -166, 60, -166), 'rgba(255,255,255,.4)', 12); } }); b.solid(P.box(-60, -214, 66, 30, 10), '#232830', { ink: 7 });
  b.solid(P.box(-192, -84, 384, 244, 26), '#e4262f', { ink: 9, shade: 2, inside() { for (let i = 0; i < 5; i++) b.line('#8f1322', 9, 118, -40 + i * 26, 170, -40 + i * 26); } });
  face(b, -52, 8, 1.2, sneeze > 0.2 ? 'wow' : on > 0.5 ? 'joy' : t > 1 && t < 1.35 ? 'sad' : 'ok', t);
  b.solid(P.box(-160, 96, 216, 46, 12), '#fff8ea', { ink: 6 }); label(ctx, 'ВЕЗІННЯ 3 кВт', -52, 120, { size: 28, max: 200, weight: 900, color: '#24305c' });
  // Starter cord
  b.solid(P.oval(134, 116, 27), '#39445c', { ink: 7 }); b.stroke(P.line(134, 116, 190 + pull * 90, 110 + pull * 70), INK, 11); b.stroke(P.line(134, 116, 190 + pull * 90, 110 + pull * 70), '#ffffff', 4); b.at(196 + pull * 90, 112 + pull * 72, 0.8, () => b.solid(P.box(-12, -30, 24, 60, 11), '#ffd257', { ink: 7 }));
  // Bulb
  b.stroke(P.d('M-206 -120 C-262 -150 -270 -190 -246 -214'), INK, 10); b.glow(-240, -252, 240, '#ffe08a', 0.85 * on); b.solid(P.oval(-240, -252, 39), on > 0.4 ? '#fff0a8' : '#8d9cab', { ink: 7, shade: 0.5 }); b.solid(P.box(-256, -222, 32, 24, 6), '#5d6a83', { ink: 6 });
  if (sneeze > 0) for (let i = 0; i < 7; i++) b.flat(P.oval(-52 - 30 + i * 12, 60 + sneeze * (40 + rnd(i) * 70), 9 * sneeze), 'rgba(255,255,255,.75)');
}

const make = (draw, cues) => ({ cues, draw(ctx, t) { ctx.save(); draw(brush(ctx, LIGHT), t); ctx.restore(); } });
export const gifts = {
  blanket: make(blanket, [{ at: 1.25, sfx: 'rustle' }, { at: 2.3, sfx: 'order', gain: 0.45, rate: 1.3 }, { at: 3.15, sfx: 'thud', gain: 0.6 }, { at: 3.9, sfx: 'snore' }]),
  monday: make(monday, [{ at: 2.1, sfx: 'button' }, { at: 2.4, sfx: 'paper' }, { at: 2.75, sfx: 'ding' }]),
  silence: make(silence, [{ at: 1.7, sfx: 'jar' }, { at: 2.3, hush: 2.4 }]),
  powerbank: make(powerbank, [{ at: 1.3, sfx: 'charge' }, { at: 3.9, sfx: 'ding' }]),
  sun: make(sun, [{ at: 1.2, sfx: 'sunrise' }]),
  borscht: make(borscht, [{ at: 1.25, sfx: 'spin' }, { at: 3.05, sfx: 'pop' }, { at: 3.5, sfx: 'ding', gain: 0.7 }, { at: 4.3, sfx: 'slurp' }]),
  remote: make(remote, [1.7, 2.5, 3.3, 4.1].map((at, i) => ({ at, sfx: 'click', rate: 1 + i * 0.08 }))),
  cloud: make(cloud, [{ at: 1.42, sfx: 'bark' }, { at: 2.08, sfx: 'bark', rate: 1.12 }, { at: 3.2, sfx: 'bells', gain: 0.5 }]),
  sock: make(sock, [{ at: 1.95, sfx: 'sock' }, { at: 2.5, sfx: 'pop', gain: 0.8 }, { at: 2.7, sfx: 'bells', gain: 0.6 }]),
  generator: make(generator, [{ at: 1.4, sfx: 'cough', rate: 1.4 }, { at: 1.8, sfx: 'generatorStart' }]),
};
void lite; void wob; void fade;
