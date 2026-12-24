// The finale: Santa behind your window, a greeting written with light in the sky, snowflake fireworks,
// a little box on a parachute. After the end the scene lives on under the last screen.
import { brush, P, camera, key, span, hump, mix, clamp, wob, rnd, fade, grad, snow, neonText, TAU } from '../core/draw.js';
import { sky, aurora, moon, hills, wind, NIGHT } from '../art/sky.js';
import { room, wallpaper, curtains } from '../art/room.js';
import { sleigh } from '../art/sleigh.js';
import { santa } from '../art/santa.js';
import { INK } from '../core/draw.js';

const WIN = { x: 170, y: 330, w: 740, h: 1080 };
const HAND = 'Caveat, cursive', TEAL = '#2fe6d6';

/* ---------- Village under the window ---------- */

function house(b, x, y, s, wall, roof, seed) {
  b.at(x, y, 0, () => {
    b.solid(P.box(-80, -96, 160, 100, 4), wall, { ink: 6 });
    b.solid(P.box(44, -196, 30, 76, 3), '#8a5a5a', { ink: 5.5 }); b.flat(P.box(38, -204, 42, 14, 6), '#ffffff');
    b.solid(P.poly([[-106, -88], [-10, -184], [10, -184], [106, -88]], 8), roof, { ink: 6 });
    b.solid(P.tufts([[-108, -92], [-60, -142], [-12, -190], [12, -190], [60, -142], [108, -92], [70, -104], [30, -96], [-10, -106], [-54, -96]], 0.16), '#f2f8ff', { ink: 5, shade: 0.7 });
    for (const q of seed % 2 ? [-44, 10] : [-40, 30]) { b.solid(P.box(q - 16, -72, 34, 38, 4), '#ffcf6b', { ink: 5, shade: 0 }); b.line(INK, 3.5, q + 1, -72, q + 1, -34); b.glow(q, -52, 86, '#ffb347', 0.42); }
    b.solid(P.box(-6, -58, 30, 62, 5), dimDoor, { ink: 5 });
  }, s);
}
const dimDoor = '#6b3b3b';

function villageStill(ctx) {
  const b = brush(ctx, NIGHT);
  hills(ctx, 0, { y: 1330, color: '#9db8ee', shade: '#38478e', seed: 2, amp: 70 });
  for (const [x, y, s, w, r, n] of [[150, 1400, 0.8, '#c9b7d8', '#6d4a78', 1], [420, 1372, 0.66, '#d8c3a8', '#8a4f43', 2], [690, 1392, 0.72, '#b9c8e4', '#44598f', 3], [940, 1420, 0.86, '#d9b9b0', '#7b3f4f', 4]]) house(b, x, y, s, w, r, n);
  hills(ctx, 0, { y: 1520, color: '#d3e2ff', shade: '#4a5aa6', seed: 5, amp: 54 });
  for (const [x, y, s, w, r, n] of [[90, 1690, 1.35, '#e4c9a6', '#9b5a3a', 5], [975, 1680, 1.3, '#c3d0ea', '#5a4a86', 6]]) house(b, x, y, s, w, r, n);
  ctx.fillStyle = grad(ctx, 0, 1660, 0, 2170, [0, '#eef5ff'], [1, '#7f96d8']); ctx.beginPath(); ctx.moveTo(-60, 2200); ctx.lineTo(-60, 1730); ctx.bezierCurveTo(260, 1640, 700, 1740, 1140, 1690); ctx.lineTo(1140, 2200); ctx.fill();
}

function smoke(b, t, x, y, s) { for (let i = 0; i < 5; i++) { const k = (t * 0.22 + i / 5) % 1; b.flat(P.oval(x + Math.sin(k * 5 + i) * 14 + k * 40, y - k * 170 * s, (9 + k * 26) * s), `rgba(214, 222, 246, ${(0.34 * Math.sin(k * Math.PI)).toFixed(3)})`); } }

/* ---------- Fireworks in the shape of snowflakes ---------- */

const BURSTS = [[9.1, 250, 860, '#8ff7ee', 1], [9.9, 820, 780, '#ffd257', 1.15], [10.7, 520, 1010, '#ff7ad1', 0.9], [11.6, 190, 620, '#ffffff', 0.9], [12.3, 890, 1000, '#8ff7ee', 1.05], [13.2, 540, 830, '#ffd257', 1.35]];
function burst(b, q, x, y, color, s) {
  if (q < -0.7 || q > 2.3) return;
  const { ctx } = b;
  if (q < 0) { const k = 1 + q / 0.7, yy = mix(1500, y, 1 - (1 - k) ** 2); b.glow(x, yy, 60, color, 0.8); b.line(fade(color, 0.6), 6, x, yy, x + 4, yy + 90 * (1 - k) + 20); return; }
  const r = 260 * s * (1 - (1 - clamp(q / 1.1)) ** 3), a = clamp(1.35 - q / 1.45) ** 1.6, drop = q * q * 26;
  b.glow(x, y, 420 * s, color, 0.5 * Math.max(0, 1 - q * 1.2));
  ctx.save(); ctx.translate(x, y + drop); ctx.rotate(q * 0.12); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.rotate(i / 6 * TAU);
    ctx.strokeStyle = fade(color, 0.55 * a); ctx.lineWidth = 6 * a + 1; ctx.beginPath(); ctx.moveTo(0, -r * 0.25); ctx.lineTo(0, -r);
    for (const [p, l] of [[0.5, 0.2], [0.76, 0.17]]) for (const d of [-1, 1]) { ctx.moveTo(0, -r * p); ctx.lineTo(d * r * l, -r * (p + l * 0.8)); }
    ctx.stroke();
    ctx.fillStyle = fade('#ffffff', a); for (const [dx, dy] of [[0, 1], [0.2, 0.66], [-0.2, 0.66], [0.17, 0.9], [-0.17, 0.9]]) { const f = 5 + 4 * Math.sin(q * 14 + i * 3 + dy * 9); ctx.beginPath(); ctx.arc(dx * r, -dy * r, Math.max(1, f * a), 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}

/* ---------- Greeting of light ---------- */

function sizeFor(ctx, text, want, max) { ctx.font = `700 ${want}px ${HAND}`; const w = ctx.measureText(text).width; return w > max ? want * max / w : want; }
function lines(ctx, env) {
  const i = env.sky.indexOf(' ', 4), a = i > 0 ? env.sky.slice(0, i) : env.sky, b = i > 0 ? env.sky.slice(i + 1) : '';
  return [[a, 372, sizeFor(ctx, a, 196, 900)], [b, 590, sizeFor(ctx, b, 236, 930)]].map(([text, y, size]) => { ctx.font = `700 ${size}px ${HAND}`; return { text, y, size, w: ctx.measureText(text).width }; });
}
function written(ctx, t, l, k) {
  if (k <= 0 || !l.text) return;
  const x0 = 540 - l.w / 2 - 40, x1 = x0 + (l.w + 80) * k, pulse = 0.85 + 0.15 * Math.sin(t * 2.2);
  ctx.save();
  if (k < 1) { ctx.beginPath(); ctx.rect(x0 - 60, l.y - 260, x1 - x0 + 60, 420); ctx.clip(); }
  neonText(ctx, l.text, 540, l.y, { size: l.size, color: TEAL, font: HAND, weight: 700, halo: [[48, 0.12], [30, 0.2], [15, 0.42]], body: 0, core: 0, fill: '#f2fffd', p: 0.9 + 0.1 * pulse });
  ctx.restore();
}

/* ---------- The box on a parachute ---------- */

function drop(b, t, x, y, { open = 0, chute = 1, swing = 0 } = {}) {
  b.at(x, y, swing, () => {
    if (chute > 0) b.alpha(clamp(chute * 1.4), () => {
      const f = 1 - chute;
      for (const q of [-104, -40, 40, 104]) b.line(INK, 4, q * (1 + f * 0.3), -262 + f * 190, q * 0.2, -88);
      b.solid(P.d(`M-128 ${-256 + f * 190} C-128 ${-400 + f * 330} 128 ${-400 + f * 330} 128 ${-256 + f * 190} Q96 ${-284 + f * 190} 64 ${-256 + f * 190} Q32 ${-284 + f * 190} 0 ${-256 + f * 190} Q-32 ${-284 + f * 190} -64 ${-256 + f * 190} Q-96 ${-284 + f * 190} -128 ${-256 + f * 190} Z`), '#ffd400', { ink: 6.5, inside() { b.flat(P.d(`M-140 ${-420 + f * 330} H140 V${-318 + f * 220} Q0 ${-350 + f * 220} -140 ${-318 + f * 220} Z`), '#1f7bff'); } });
    });
    if (open > 0) { b.glow(0, -60, 460 * open, '#ffe08a', 0.8); b.solid(P.poly([[-50, -72], [50, -72], [42, -92], [-42, -92]]), '#fff0b8', { ink: 5, shade: 0 }); }
    b.solid(P.box(-52, -74, 104, 76, 6), '#e4262f', { ink: 6.5, inside() { b.flat(P.box(-10, -80, 20, 90), '#ffd257'); } });
    b.at(open * 70, -open * 86, open * 0.9, () => { b.solid(P.box(-58, -92, 116, 28, 6), '#ff4a44', { ink: 6 }); b.solid(P.box(-10, -92, 20, 28), '#ffd257', { ink: 4 }); for (const k of [-1, 1]) b.solid(P.d(`M0 -92 C${k * 10} -122 ${k * 44} -124 ${k * 42} -104 C${k * 40} -88 ${k * 14} -88 0 -92 Z`), '#ffd257', { ink: 5 }); });
  });
}

/* ---------- Wall with the window ---------- */

function wall(ctx) {
  const W = room.WARM, b = brush(ctx, W);
  ctx.save(); const hole = new Path2D(); hole.rect(-700, -900, 2480, 3800); hole.rect(WIN.x, WIN.y, WIN.w, WIN.h); ctx.clip(hole, 'evenodd'); wallpaper(b, -500, 1580, -700, 2140, '#46305f'); ctx.restore();
  ctx.fillStyle = 'rgba(190, 220, 255, .1)'; ctx.fill(P.poly([[WIN.x, 900], [WIN.x + 420, WIN.y], [WIN.x + 560, WIN.y], [WIN.x, 1140]]));
  // Frost in the corners
  for (const [x, y, sx, sy] of [[WIN.x, WIN.y + WIN.h, 1, -1], [WIN.x + WIN.w, WIN.y + WIN.h, -1, -1], [WIN.x + WIN.w, WIN.y, -1, 1]]) b.at(x, y, 0, () => { b.flat(P.tufts([[0, 0], [170, 0], [120, 34], [84, 60], [50, 104], [0, 190]], -0.2), 'rgba(236, 246, 255, .62)'); for (let i = 0; i < 9; i++) { const a = rnd(i) * 1.5, l = 60 + rnd(i * 3) * 130; b.line('rgba(255,255,255,.7)', 3, 0, 0, Math.cos(a) * l, Math.sin(a) * l); } }, sx, sy);
  const pane = P.box(WIN.x, WIN.y, WIN.w, WIN.h, 8);
  for (const [c, l] of [[INK, 64], ['#d9c8c0', 44], ['#efe2da', 14]]) b.stroke(pane, c, l);
  for (const [c, l] of [[INK, 34], ['#d9c8c0', 18]]) b.line(c, l, WIN.x + 10, WIN.y + 176, WIN.x + WIN.w - 10, WIN.y + 176);
  b.solid(P.box(WIN.x - 80, WIN.y + WIN.h + 4, WIN.w + 160, 62, 10), '#e6d6cc', { ink: 9 });
  b.at(540, WIN.y + WIN.h, 0, () => curtains(b, WIN.w + 20, WIN.h));
  // Things on the sill
  b.at(250, WIN.y + WIN.h + 6, 0, () => { b.solid(P.box(-26, -92, 52, 94, 8), '#f6ead2', { ink: 6 }); b.flat(P.oval(0, -112, 9, 20), '#ffd257'); b.glow(0, -112, 150, '#ffb347', 0.6); });
  b.at(800, WIN.y + WIN.h + 6, 0, () => { b.solid(P.box(-44, -58, 88, 60, 8), '#b0563a', { ink: 6 }); b.solid(P.tufts([[-54, -60], [-30, -110], [0, -170], [30, -110], [54, -60]], 0.22), '#1f7a50', { ink: 6 }); b.solid(P.oval(0, -168, 12), '#ffd257', { ink: 4.5 }); });
}

const FLY = [5.5, 7.1, 7.3, 9.0];

export default {
  id: 's12', dur: 20,
  cues: [
    { at: 0, music: 'finale', fade: 0.6 }, { at: 0.1, sfx: 'farEngine', gain: 0.6, dur: 4 }, { at: 1.35, sfx: 'snap', gain: 0.7 }, { at: 2.3, sfx: 'wink' }, { at: 4.2, sfx: 'launch', gain: 0.8 },
    { at: 5.5, sfx: 'skywrite', gain: 0.8 }, { at: 7.3, sfx: 'skywrite', gain: 0.8, rate: 1.1 },
    ...BURSTS.flatMap(([at, x]) => [{ at: at - 0.7, sfx: 'fireworkLaunch', gain: 0.45, pan: (x - 540) / 700 }, { at, sfx: 'firework', gain: 0.6, pan: (x - 540) / 700 }]),
    { at: 14.1, sfx: 'flyby', gain: 0.7 }, { at: 15.2, sfx: 'pop', gain: 0.7 }, { at: 18.0, sfx: 'putdown', gain: 0.7 }, { at: 18.7, sfx: 'glow' },
  ],
  draw(ctx, t, env) {
    const b = brush(ctx, NIGHT);
    const zoom = key(t, [[0, 0.9], [1.1, 1, 'out'], [4.3, 1.05, 'lin'], [6.0, 3.4, 'in']]), indoors = zoom < 3.3;
    // Night outside, with a light push in while we leave the room
    const far = key(t, [[0, 1.12], [4.3, 1.1], [6.2, 1, 'inOut']]);
    camera(ctx, { x: 540, y: 960, zoom: far }, t, () => {
      sky(ctx, t, { horizon: 1420 }); aurora(ctx, t, { y: 300, alpha: 0.95 }); moon(ctx, t, { x: 880, y: 210, r: 92 });
      env.stage.layer(ctx, 's12-village', -60, 1130, 1200, 1040, villageStill);
      smoke(b, t, 194, 1236, 0.8); smoke(b, t, 460, 1236, 0.66); smoke(b, t, 734, 1250, 0.7); smoke(b, t, 170, 1420, 1.3); smoke(b, t, 1052, 1420, 1.3);
      const all = lines(ctx, env);
      written(ctx, t, all[0], span(t, FLY[0], FLY[1], 'lin')); written(ctx, t, all[1], span(t, FLY[2], FLY[3], 'lin'));
      for (const [at, x, y, c, s] of BURSTS) burst(b, t - at, x, y, c, s);
      // The show goes on quietly under the last screen
      if (t > 21) { const n = Math.floor((t - 21) / 4), q = (t - 21) % 4 - 0.7; burst(b, q, 160 + rnd(n) * 760, 720 + rnd(n * 3) * 200, ['#8ff7ee', '#ffd257', '#ff7ad1'][n % 3], 0.75); }

      // Santa at the window
      if (t < 5.4) {
        const go = span(t, 4.2, 5.3, 'in'), dip = hump(t, 3.7, 4.25);
        const vis = 1 - span(t, 1.25, 1.55, 'back'), thumb = span(t, 2.7, 3.0, 'back') * (1 - span(t, 3.6, 3.9));
        ctx.save(); ctx.translate(mix(-560, 500, span(t, 0, 1.1, 'out')) + go * 1500 - dip * 50, 1196 + Math.sin(t * 2) * 12 - go * 960); ctx.rotate(-go * 0.5 + dip * 0.08); ctx.scale(0.86, 0.86);
        sleigh.draw(ctx, t, { power: 0.45 + go * 0.55 + dip * 0.2, light: { ...NIGHT, rim: '#ffc98a', rx: 5, ry: 1 }, beamOn: go > 0.1, rider: (c) => santa.draw(c, t, {
          mode: 'sit', noLegs: true, visor: clamp(vis), face: t > 2.25 && t < 3.0 ? 'wink' : t > 1.5 ? 'grin' : 'cool', look: { x: 0.1, y: 0.2 }, head: hump(t, 2.1, 3) * -0.12,
          near: { x: 96, y: -170 }, far: t < 1.7 && t > 0.8 ? { x: 92, y: -372 } : { x: 170, y: mix(-190, -400, thumb) }, handFar: thumb > 0.4 ? 'thumb' : 'fist', angFar: thumb > 0.4 ? -0.1 : undefined, farFront: t < 1.7 && t > 0.8, light: { ...NIGHT, rim: '#ffc98a', rx: 5, ry: 1 } }) });
        ctx.restore();
        const glint = hump(t, 2.3, 2.75); if (glint > 0) b.at(494, 742, t * 2, () => { b.flat(P.poly([[0, -56], [9, -9], [56, 0], [9, 9], [0, 56], [-9, 9], [-56, 0], [-9, -9]]), '#ffffff'); b.glow(0, 0, 130, '#ffffff', 0.7); }, glint);
      }
      // He writes with light
      if (t > 5.3 && t < 9.8) {
        const first = t < 7.2, l = all[first ? 0 : 1], k = first ? span(t, FLY[0], FLY[1], 'lin') : span(t, FLY[2], FLY[3], 'lin');
        const x = 540 - l.w / 2 - 20 + (l.w + 40) * k + Math.max(0, t - 9.0) * 1500 + (first ? Math.max(0, t - 7.1) * 1500 : 0), y = l.y + Math.sin(k * l.text.length * 2.6) * l.size * 0.22 - Math.max(0, t - 9) * 500;
        b.glow(x, y, 200, TEAL, 0.8); for (let i = 0; i < 14; i++) b.flat(P.oval(x - rnd(i) * 130, y + (rnd(i * 3) - 0.5) * 90, 3 + rnd(i * 5) * 5), 'rgba(220, 255, 250, .9)');
        ctx.save(); ctx.translate(x + 92, y + 10); ctx.rotate(Math.cos(k * l.text.length * 2.6) * 0.3); ctx.scale(0.24, 0.24); sleigh.draw(ctx, t, { power: 1, light: NIGHT, rider: (c) => santa.draw(c, t, { mode: 'sit', noLegs: true, visor: 1, face: 'grin', near: { x: 96, y: -170 }, far: { x: 150, y: -186 }, light: NIGHT }) }); ctx.restore();
      }
      // One more pass with the present for the others
      if (t > 13.9 && t < 17.4) { const k = (t - 13.9) / 3.5; ctx.save(); ctx.translate(-560 + k * 2300, 1010 - Math.sin(k * Math.PI) * 60); ctx.rotate(-0.06 + k * 0.05); ctx.scale(0.46, 0.46); sleigh.draw(ctx, t, { power: 1, deer: 1, light: NIGHT, rider: (c) => santa.draw(c, t, { mode: 'sit', noLegs: true, visor: 0, face: 'joy', near: t > 14.9 && t < 15.6 ? { x: -150, y: -250 } : { x: 96, y: -170 }, handNear: 'open', far: { x: 170, y: -470 }, handFar: 'open', light: NIGHT }) }); ctx.restore(); }
      if (t > 15.2) {
        const k = span(t, 15.2, 18.0, 'lin'), land = t > 18, free = clamp((t - 15.2) / 0.5);
        drop(b, t, mix(470, 540, k) + (land ? 0 : Math.sin((t - 15.2) * 2.6) * 36 * (1 - k)), mix(1010, 1745, 1 - (1 - k) ** 1.15), { chute: land ? 1 - clamp((t - 18) / 0.6) : clamp(free * 1.5), swing: land ? 0 : Math.sin((t - 15.2) * 2.6 + 1) * 0.16 * (1 - k * 0.6), open: span(t, 18.6, 19.2, 'back') });
      }
      snow(ctx, t, { n: 70, depth: 0.42, wind: 16 }); if (t > 4.4 && t < 9.4) wind(ctx, t, { n: 8, alpha: 0.22 });
    });
    if (indoors) {
      ctx.save(); ctx.translate(540, 900); ctx.scale(zoom, zoom); ctx.translate(-540, -900);
      env.stage.layer(ctx, 's12-wall', -140, -420, 1360, 2740, wall, 1);
      b.glow(540, 1900, 900, '#ff9a4a', 0.12); ctx.restore();
    }
    void wob;
  },
};
