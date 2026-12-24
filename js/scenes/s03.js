// Take-off: lights, hologram deer, 3-2-1 on the gate, launch with a loop over the headquarters.
import { brush, P, mix, clamp, key, span, hump, camera, snow, wob, rnd, fade, TAU, blend } from '../core/draw.js';
import { hq, HQ_LIGHT, SCREEN_R } from '../art/hq.js';
import { santa } from '../art/santa.js';
import { sleigh, sleighDeer, beam } from '../art/sleigh.js';
import { sky, aurora, moon, cloudSea, cloud, wind, townLights, NIGHT } from '../art/sky.js';
import { pole, runway, gateFront, GATE } from '../art/pole.js';
import { burst, whip, puff, smoke, penguin, drone, robotArm } from '../art/guests.js';

const NOSE = 1.0, DOORS = 1.95, SIDE = 3.25, GO = 3.6, OUT = 4.0, FAN = 7.05, HEAVEN = 8.15;
const PARK = { x: 560, y: 1640, s: 0.94 }, L = HQ_LIGHT, TEAL = '#2fe6d6';

function driver(c, t, o = {}) {
  santa.draw(c, t, { mode: 'sit', noLegs: true, visor: 1, face: 'cool', near: { x: 146, y: -186 }, far: { x: 158, y: -196 }, light: L, ...o });
}

function cockpit(ctx, t, env) {
  const on = span(t, 0.62, 0.85), grip = hump(t, 0.12, 0.34) + hump(t, 0.36, 0.56);
  const cam = { x: key(t, [[0, 505], [0.7, 520], [NOSE, 700, 'in']]), y: key(t, [[0, 1260], [0.7, 1275], [NOSE, 1400, 'in']]), zoom: key(t, [[0, 2.1], [0.7, 2.2], [NOSE, 2.1]]), shake: 2 * on };
  camera(ctx, cam, t, () => {
    const b = brush(ctx, L);
    hq(ctx, t, { stage: env.stage, name: env.shown, place: SCREEN_R, count: 0.71, power: mix(0.6, 1, on) });
    ctx.save(); ctx.translate(PARK.x, PARK.y + Math.sin(t * 70) * 1.6 * on); ctx.scale(PARK.s, PARK.s); b.ground(0, 6, 560, 60, 0.6);
    sleigh.draw(ctx, t, { power: mix(0.3, 0.62, on), beamOn: on > 0.5, light: L, rider: (c) => driver(c, t, { near: { x: 146 - grip * 12, y: -186 - grip * 16 }, handNear: grip > 0.3 ? 'open' : 'fist', far: { x: 158, y: -196 }, face: t > 0.7 ? 'sly' : 'cool', head: 0.05 - 0.06 * on, lean: -0.1 + 0.04 * on }) });
    // Light of the dashboard on his face
    b.glow(80, -400, 260, TEAL, 0.34 * on); ctx.restore();
  });
  whip(ctx, span(t, NOSE - 0.14, NOSE, 'in') * 0.7, { seed: 9 });
}

// Deer that gathers from squares of light, k 0..1
function pixelDeer(b, t, k, phase, lead) {
  const { ctx } = b, C = 30;
  if (k >= 1) { sleighDeer(b, t, { phase, lead }); return; }
  if (k <= 0) return;
  ctx.save(); const clip = new Path2D();
  for (let i = -5; i < 7; i++) for (let j = -13; j < 1; j++) if (rnd(i * 17 + j * 31 + phase * 9) * 0.8 < k - 0.15) clip.rect(i * C, j * C, C + 0.6, C + 0.6);
  ctx.clip(clip); sleighDeer(b, t, { phase, lead }); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = -4; i < 6; i++) for (let j = -11; j < 0; j++) {
    const q = rnd(i * 17 + j * 31 + phase * 9) * 0.8, s = clamp((k - q + 0.32) / 0.47); if (s <= 0 || s >= 1 || rnd(i * 5 + j * 7) < 0.35) continue;
    const e = 1 - (1 - s) ** 3, x = mix(-330 + rnd(i + j * 9) * 160, i * C, e), y = mix(-40 - rnd(i * 3 + j) * 240, j * C, e) - Math.sin(s * Math.PI) * 90 * (rnd(i * j) - 0.3), r = C * mix(0.3, 0.8, e);
    ctx.fillStyle = fade(i % 3 ? '#5ff4ff' : '#ffffff', Math.sin(s * Math.PI) * 0.9); ctx.fillRect(x, y, r, r);
  }
  ctx.restore();
}

function hallSide(ctx, t, env, { x, y = 1560, s = 0.9, tilt = 0, power, deer, stretch = 0, beamOn = true, cam, flash = 0, open = 0, fx }) {
  camera(ctx, cam, t, () => {
    const b = brush(ctx, L);
    hq(ctx, t, { stage: env.stage, name: env.shown, screen: false, power: 1 });
    if (open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(1140, 0, 300, 0); g.addColorStop(0, fade('#8fe6ff', 0.5 * open)); g.addColorStop(1, fade('#8fe6ff', 0)); ctx.fillStyle = g; ctx.fillRect(-60, -300, 1200, 3400); ctx.restore(); }
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (1 + stretch), s * (1 - stretch * 0.4)); b.ground(0, 10, 560, 60, 0.6);
    // Tilts around the back of the runners
    ctx.translate(-430, 0); ctx.rotate(tilt); ctx.translate(430, 0);
    sleigh.draw(ctx, t, { power, beamOn, light: L, rider: (c) => driver(c, t, { lean: -0.1 - stretch * 0.8 + tilt * 1.2, face: stretch > 0.1 ? 'grin' : 'cool', head: 0.05 - stretch }) });
    if (flash) { b.glow(490, -146, 420 * flash, '#e8fbff', 0.9 * flash); }
    if (deer) for (let i = 0; i < 2; i++) { ctx.save(); ctx.translate(690 + i * 260, -10); pixelDeer(b, t, clamp(deer - i * 0.25), i * 0.37, i === 1); ctx.restore(); }
    if (deer > 0.8 && deer < 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; b.stroke(P.d('M470 -150 C540 -120 580 -170 930 -186'), fade('#5ff4ff', 0.8 * clamp((deer - 0.8) * 5)), 4); ctx.restore(); }
    ctx.restore();
    if (fx) fx(b);
  });
}

function nose(ctx, t, env) {
  const lit = key(t, [[1.08, 0.15], [1.2, 1, 'out']]);
  hallSide(ctx, t, env, { x: 120, power: mix(0.3, 0.75, lit), beamOn: lit > 0.3, deer: span(t, 1.2, 1.88, 'lin') * 1.25, flash: hump(t, 1.08, 1.5), cam: { x: key(t, [[NOSE, 420], [1.3, 520, 'out'], [DOORS, 800, 'inOut']]), y: 1400, zoom: key(t, [[NOSE, 1.9], [DOORS, 1.7]]), shake: 3 } });
  whip(ctx, (1 - span(t, NOSE, NOSE + 0.16, 'out')) * 0.7, { seed: 9 });
}

function doors(ctx, t) {
  const N = [[1.98, 3], [2.3, 2], [2.62, 1]], open = key(t, [[2.9, 0], [2.95, 0.03], [3.2, 0.92, 'inOut'], [SIDE, 0.96]]);
  let n = '', at = 0; for (const [a, v] of N) if (t >= a) { n = v; at = a; } if (t >= 2.88) n = '';
  camera(ctx, { x: 540, y: 960, zoom: key(t, [[DOORS, 1], [2.95, 1.1, 'lin'], [SIDE, 1.24, 'in']]), shake: 3 * (n ? Math.exp(-(t - at) * 9) : 1.6) }, t, () => {
    const b = brush(ctx, NIGHT);
    gateFront(ctx, t, { n, hit: t - at, open, outside: () => { sky(ctx, t, { horizon: 1400 }); aurora(ctx, t, { y: 760, h: 600, alpha: 1.5 }); b.flat(P.poly([[0, 1420], [220, 1130], [420, 1420]]), '#6a83d2'); b.flat(P.poly([[560, 1420], [800, 1080], [1080, 1420]]), '#6a83d2'); b.flat(P.box(-60, 1400, 1200, 260), '#8fb0ee'); } });
    // Headlight on the doors and elf drones with light sticks
    b.glow(540, 1180, 620, '#d9f8ff', 0.3 * (1 - open), 420);
    for (const k of [-1, 1]) b.at(540 + k * 330, 1330 + Math.sin(t * 5 + k) * 14, 0, () => drone(ctx, t, { light: NIGHT, face: n === 1 || !n ? 'wow' : 'happy', wands: Math.sin((t - 2) / 0.36 * Math.PI) * 0.7 }), 1.05);
    // Steam from the seals
    const s = t - 2.88; if (s > 0) for (const k of [-1, 1]) smoke(ctx, Array.from({ length: 13 }, (_, i) => [540 + k * (20 + open * 470 + s * 260 * rnd(i)) + (rnd(i * 3) - 0.5) * 130, 1660 - rnd(i * 7) * 620 * clamp(s * 5), (50 + rnd(i * 5) * 70) * clamp(s * 9 - rnd(i))]), 0.92);
  });
  whip(ctx, hump(t, DOORS - 0.05, DOORS + 0.1) * 0.4, { angle: 1.57 });
}

function side(ctx, t, env) {
  // Squats back, then goes
  const squat = key(t, [[SIDE, 0], [3.5, 1, 'inOut'], [GO, 1]]), g = Math.max(0, t - GO), run = g * g * 9500 + g * 900;
  // Streaks of its lights and a heap of steam where it stood
  const dust = (b) => {
    if (g > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [y, c, h] of [[1546, TEAL, 12], [1534, '#ffffff', 5], [1360, '#ff5a6a', 9], [1386, TEAL, 30], [1438, TEAL, 30]]) { ctx.fillStyle = fade(c, 0.8 * Math.exp(-g * 3.4)); ctx.fillRect(-60, y, Math.min(1260, run + 60), h); } ctx.restore(); }
    const s = t < GO ? squat * 0.12 : 0.12 + g * 2.4, l = []; for (let i = 0; i < 26; i++) { const q = rnd(i * 3), k = clamp(s * 5 - rnd(i) * 0.6); l.push([20 + q * (120 + 1000 * clamp(g * 4)) - s * 40 * rnd(i * 5), 1560 - rnd(i * 7) * (40 + s * 260) * (1 - q * 0.5), (34 + rnd(i * 11) * 62) * k * (1 + s * 0.5) * (1 - q * 0.35)]); }
    smoke(ctx, l, 0.95); void b;
  };
  hallSide(ctx, t, env, { x: 430 - squat * 58 + run, s: 0.92, tilt: t < GO ? -0.075 * squat : -0.04, stretch: t < GO ? -0.05 * squat : clamp(g * 1.6, 0, 0.22), power: t < GO ? 0.75 : 1, deer: 2, open: 1, fx: dust, cam: { x: 540, y: key(t, [[SIDE, 1290], [GO, 1330]]), zoom: key(t, [[SIDE, 1.12], [GO, 1.26], [3.74, 1.08, 'out']]), shake: t < GO ? 4 * squat : 16 * Math.exp(-g * 5) } });
  wind(ctx, t, { alpha: 0.75 * clamp(g * 8), y0: 700, y1: 1800, n: 22, speed: 4200 });
}

/* ---------- Outside ---------- */

// Path of the sleigh in world units, u is seconds after it leaves the gate
const LOOP = { x: 1420, y: -760, r: 430 };
function way(u) {
  if (u < 0.42) { const k = u / 0.42; return { x: mix(560, LOOP.x, k), y: -20 - 310 * k * k * (3 - 2 * k) }; }
  const w = 1.5; u -= 0.42;
  if (u < w) { const k = u / w, a = Math.PI / 2 - TAU * (k + Math.sin(k * TAU) * 0.035); return { x: LOOP.x + Math.cos(a) * LOOP.r + k * 90, y: LOOP.y + Math.sin(a) * LOOP.r }; }
  u -= w; return { x: LOOP.x + 90 + u * 1000, y: LOOP.y + LOOP.r - u * u * 900 };
}

function outside(ctx, t, env) {
  const u = t - OUT - 0.32, cu = span(t, FAN - 0.12, FAN + 0.2, 'inOut');
  const cam = {
    x: mix(key(t, [[OUT, 900], [4.4, 930], [4.95, 1290, 'inOut'], [6.6, 1370]]), 1235, cu), y: mix(key(t, [[OUT, -660], [4.4, -660], [5.1, -810, 'inOut'], [6.6, -790]]), -140, cu),
    zoom: mix(key(t, [[OUT, 0.84], [4.4, 0.88], [5.0, 0.68, 'out'], [6.6, 0.7]]), 1.75, cu), shake: 16 * hump(t, 4.32, 4.7),
  };
  // Penguin: looks into the gate, gets blown off, sits up in the snow, claps
  const f = clamp((t - 4.42) / 0.75), land = 5.17, pw = { x: 1240, y: 170 };
  pole(ctx, t, {
    stage: env.stage, cam, gate: 1, shed: t - 4.36,
    behind(b) {
      runway(b, t);
      const trail = []; for (let i = 0; i <= 60; i++) { const w = u - i * 0.028; if (w < 0) break; trail.push(way(w)); }
      if (trail.length > 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 1; i < trail.length; i++) { const a = 1 - i / 60, p = trail[i - 1], q = trail[i]; b.line(fade(TEAL, 0.2 * a), 58 * a + 8, p.x, p.y, q.x, q.y); b.line(fade(blend('#2a7bff', '#2fe6d6', a), 0.75 * a), 20 * a + 3, p.x, p.y, q.x, q.y); b.line(fade('#ffffff', 0.8 * a * a), 7 * a + 1, p.x, p.y, q.x, q.y); } ctx.restore(); }
      if (u > 0 && u < 3.4) {
        const p = way(u), q = way(u + 0.02), a = Math.atan2(q.y - p.y, q.x - p.x);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a); ctx.scale(0.46, 0.46); ctx.translate(0, 90);
        sleigh.draw(ctx, t, { power: 1, deer: 2, light: NIGHT, rider: (c) => driver(c, t, { light: NIGHT, face: 'grin', far: { x: 150, y: -470 }, handFar: 'open', lean: -0.16 }) }); ctx.restore();
      }
    },
    actors(b) {
      { const s = t - 4.3; if (s > 0 && s < 1.5) smoke(ctx, Array.from({ length: 30 }, (_, i) => { const e = 1 - Math.exp(-s * 5); return [790 + e * rnd(i * 3) * 620, 24 - rnd(i * 5) * (60 + e * 170) * (1 - rnd(i * 3) * 0.5) - s * 40, (30 + rnd(i * 7) * 66) * clamp(s * 9 - rnd(i * 3)) * (1 - clamp((s - 0.5) / 1) ** 2)]; }), 0.95); }
      const air = t > 4.42 && t < land, x = mix(1010, pw.x, f), y = mix(120, pw.y, f) - Math.sin(f * Math.PI) * 420;
      b.ground(x, mix(120, pw.y, f) + 2, 80, 14, 0.4 * (air ? 0.4 : 1));
      b.at(x, y, air ? f * TAU * 1.0 : 0, () => {
        if (air) ctx.translate(0, 0);
        const lands = 0.28 * hump(t, land, land + 0.25), c = t > 6.35;
        penguin(ctx, t, { light: NIGHT, eye: c && t > 7.35 ? 'joy' : t < 4.42 ? 'normal' : 'wide', look: t < 4.42 ? { x: -1, y: 0 } : { x: 0.7, y: -1 }, arms: air ? 1 : t > land && t < 6 ? 0.2 : 0, clap: c ? (t - 6.35) * 13 + 0.1 : 0, squash: lands - (c ? Math.abs(Math.sin((t - 6.35) * 6.5)) * 0.05 : 0) });
        if (t > land) { b.solid(P.tufts([[-34, -206], [-22, -226], [6, -238], [32, -226], [42, -206], [6, -200]], 0.2), '#f4f9ff', { ink: 5.5 }); }
      }, 1.5);
      if (t > FAN) burst(ctx, ((t - 6.35) * 13 / Math.PI + 0.5) % 1, pw.x + 4, pw.y - 108, { r: 46, n: 6, color: '#ffffff', w: 6, turnBy: 0.5 });
      if (t > land && t < land + 0.7) for (let i = 0; i < 9; i++) puff(ctx, pw.x + (i - 4) * 34 * (1 + (t - land) * 2), pw.y - 80 * (t - land) * rnd(i), 46, 0.7 * (1 - (t - land) / 0.7), '#eef5ff');
    },
  });
  snow(ctx, t, { n: 40, depth: 0.4, wind: 40 });
}

function heaven(ctx, t, env) {
  const s = t - HEAVEN, k = span(t, HEAVEN, 10, 'lin'), up = span(t, HEAVEN, 9.1, 'out'), dive = span(t, 9.25, 9.97, 'inOut');
  sky(ctx, t, { horizon: 1560 }); aurora(ctx, t, { y: 330, alpha: 1 });
  const m = { x: 640, y: mix(760, 690, up) };
  camera(ctx, { x: 540, y: 960, zoom: mix(1, 1.18, k * k) }, t, () => {
    const b = brush(ctx, NIGHT);
    moon(ctx, t, { ...m, r: 300 }); townLights(ctx, t, { y: 1560, h: 330, drift: s * 30 });
    // The sleigh crosses the moon and draws its trail
    const pos = (w) => ({ x: -260 + w * 700 - 40 * w * w, y: 1290 - w * 560 + 90 * w * w }), p = pos(s), q = pos(s + 0.02);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const a = 1 - i / 40, u = pos(s - i * 0.03), v = pos(s - (i + 1) * 0.03); b.line(fade(TEAL, 0.17 * a), 44 * a + 6, u.x, u.y, v.x, v.y); b.line(fade(TEAL, 0.7 * a), 13 * a + 2, u.x, u.y, v.x, v.y); } ctx.restore();
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x)); const z = mix(0.5, 0.36, k); ctx.scale(z, z); ctx.translate(0, 100); sleigh.draw(ctx, t, { power: 1, deer: 2, light: NIGHT, rider: (c) => driver(c, t, { light: NIGHT, face: 'grin' }) }); ctx.restore();
    cloudSea(ctx, t, { y: mix(1700, 1430, up), stage: env.stage, rows: 3 });
  });
  // Clouds come up to the camera and cover the frame: the next scene starts inside them
  veil(ctx, t, dive);
}

// Soft cloud over the whole frame, k 0..1
export function veil(ctx, t, k) {
  if (k <= 0) return;
  ctx.fillStyle = fade('#cfd6f7', clamp(k * 3 - 2)); ctx.fillRect(-200, -400, 1480, 2800);
  for (let i = 0; i < 12; i++) { const x = 540 + ((i % 3) - 1) * 520 + (Math.floor(i / 3) % 2) * 230 - 110, y = mix(2700, 620, k) + Math.floor(i / 3) * 420 + (i % 3) * 90; ctx.save(); ctx.translate(x, y); ctx.scale(3.2 + (i % 3) * 0.7, 3.4 + (i % 2)); cloud(ctx, { seed: i * 3 + 2, light: '#e9edff', shade: '#c3caf2' }); ctx.restore(); }
  puff(ctx, 540, mix(2600, 960, k), 1700, k * 0.45, '#ffffff');
}

export default {
  id: 's03', dur: 10,
  cues: [
    { at: 0.1, sfx: 'creak', gain: 0.3 }, { at: 0.55, sfx: 'engineStart', gain: 0.85 }, { at: 1.08, sfx: 'glow', gain: 0.45, pan: 0.3 }, { at: 1.5, sfx: 'engine', gain: 0.55, dur: 2.2 },
    { at: 1.98, sfx: 'button', gain: 0.55 }, { at: 2.3, sfx: 'button', gain: 0.55 }, { at: 2.62, sfx: 'button', gain: 0.65 }, { at: 2.88, sfx: 'gate', gain: 0.85 },
    { at: GO, music: 'flight', fade: 0.3 }, { at: GO, sfx: 'launch', gain: 1 }, { at: 4.36, sfx: 'flyby', gain: 0.7, pan: 0.2 }, { at: 5.17, sfx: 'thud', gain: 0.4, pan: 0.1 }, { at: 5.3, sfx: 'whoosh', gain: 0.6, pan: 0.3 },
    { at: 8.35, sfx: 'flyby', gain: 0.55, pan: 0.1 }, { at: 9.4, sfx: 'whoosh', gain: 0.4 },
  ],
  draw(ctx, t, env) { if (t < NOSE) cockpit(ctx, t, env); else if (t < DOORS) nose(ctx, t, env); else if (t < SIDE) doors(ctx, t); else if (t < OUT) side(ctx, t, env); else if (t < HEAVEN) outside(ctx, t, env); else heaven(ctx, t, env); },
};
void beam; void GATE; void wob; void robotArm;
