// Село: санки обходять його дугою, дід на тракторі салютує, Санта стрибає на дах і сам себе видає сигналізацією.
import { brush, P, INK, TAU, mix, clamp, ease, key, span, hump, rnd, wob, snow } from '../core/draw.js';
import { santa } from '../art/santa.js';
import { sleigh, beam } from '../art/sleigh.js';
import { wind } from '../art/sky.js';
import { gift } from '../art/room.js';
import * as V from '../art/village.js';

const N = V.NIGHT, S = 0.42, R = V.HOME.ridge - 24;
const T = { hop: 6.35, land: 7.05, turn: 8.35, fob: 8.7, aim: 9.45, lock: 9.9, shh: 11.05, off: 12.35, go: 12.75 };
const HOVER = { x: 2772, y: 512 };

export const parcel = (b, t, name, s = 0.5) => b.at(0, 0, 0, () => {
  // The present without its floor shadow
  const p = new Path2D(); for (const [x, y] of [[-260, -430], [260, -430], [260, -34], [160, -34], [160, 5], [-157, 5], [-157, -34], [-260, -34]]) p.lineTo(x, y);
  b.ctx.save(); b.ctx.clip(p); gift(b.ctx, t, { name, light: N, tagSize: 1.05 }); b.ctx.restore();
}, s);

function route(t) {
  const x = V.spline(t, [[0, -300], [1.2, 430], [2.3, 1180], [3.4, 1900], [4.4, 2500], [5.2, 2755], [5.9, HOVER.x], [14, HOVER.x]]);
  const y = V.spline(t, [[0, -700], [1.0, 260], [1.9, 960], [2.7, 1130], [3.5, 1010], [4.3, 700], [5.1, 510], [5.8, HOVER.y], [14, HOVER.y]]);
  return { x, y };
}

const fobKey = (b, press) => b.at(20, -4, -0.1, () => {
  b.solid(P.box(4, -15, 46, 30, 10), '#2a3044', { ink: 5 }); b.solid(P.oval(22, 0, 7), press ? '#ffffff' : '#2fe6d6', { ink: 3, shade: 0 }); b.solid(P.oval(38, 0, 5), '#ff5a4e', { ink: 3, shade: 0 });
  b.stroke(P.oval(-4, 10, 9), INK, 5); if (press) b.glow(50, 0, 70, '#2fe6d6', 0.9);
});

function onRoof(t, env) {
  // Santa on the ridge in village units: { x, y, pose }
  const near = { x: -96, y: -236 }, carry = { under: (b) => b.at(34, 26, -Math.PI / 2 + 1.45, () => parcel(b, t, env.shown, 0.42)) };
  const base = { visor: 0, light: N, far: { x: 116, y: -262 }, angFar: 0.12, handFar: 'hold', holdFar: carry, farFront: true };
  const X0 = 3018, x1 = 3130;
  if (t < T.land) {
    const k = clamp((t - T.hop) / (T.land - T.hop)), from = { x: HOVER.x - 26, y: HOVER.y + 8 };
    const x = mix(from.x, X0, k), y = mix(from.y, R, k * k * 0.75 + k * 0.25) - Math.sin(k * Math.PI) * 84;
    return { x, y, pose: { ...base, mode: 'jump', face: 'joy', far: { x: 150, y: -330 }, near: { x: -130, y: -500 + k * 60 }, handNear: 'open', squash: -0.14 * Math.sin(k * Math.PI), lean: mix(-0.12, 0.12, k), footNear: { x: -60 + k * 40, y: -90 + k * 70, a: 0.7 - k * 0.6 }, footFar: { x: 62, y: -70 + k * 60, a: -0.2 } } };
  }
  const l = t - T.land, sq = 0.3 * Math.exp(-l * 5) * Math.cos(l * 15);
  let q = { ...base, mode: 'stand', near, face: 'grin', look: { x: 0.6, y: 0.4 }, squash: sq, hipY: -224 + 34 * Math.exp(-l * 6) };
  if (l < 0.7) { const u = Math.exp(-l * 4); q.near = { x: mix(-96, -168, u), y: mix(-236, -390, u) }; q.handNear = 'open'; }
  if (t > 7.7) { q.face = 'cool'; q.look = { x: 0.3 - span(t, 7.7, 8) * 1.1, y: -0.1 }; q.head = -0.05 * hump(t, 7.7, 8.3); }
  const flip = t > T.turn && t < T.go;
  if (flip) {
    // Fob from the pocket, aim, press
    q.look = { x: 0.8, y: -0.4 };
    q.near = key(t, [[T.turn, { x: -96, y: -236 }], [T.fob, { x: -66, y: -196 }, 'out'], [T.fob + 0.2, { x: -66, y: -196 }], [T.aim, { x: 132, y: -418 }, 'back'], [T.lock + 0.7, { x: 132, y: -418 }], [T.shh - 0.02, { x: 66, y: -486 }, 'out'], [T.go, { x: 66, y: -486 }]]);
    q.elbowNear = t > T.fob + 0.2 ? 1 : 1; q.handNear = 'hold'; q.head = -0.08 * span(t, T.aim - 0.3, T.aim);
    const press = t > T.lock - 0.06 && t < T.lock + 0.34;
    if (t > T.fob + 0.12 && t < T.shh - 0.2) q.holdNear = { over: (b) => fobKey(b, press) };
    if (press) q.near.x += 8;
    q.angNear = t > T.fob + 0.25 && t < T.shh - 0.3 ? -0.35 : undefined;
    const ow = t - T.lock - 0.32;
    if (ow > 0) { q.face = 'wow'; q.look = { x: 0.6, y: ow < 0.4 ? -0.5 : 0.9 }; q.squash = -0.1 * hump(ow, 0, 0.3); q.near = t < T.shh - 0.2 ? { x: 120 + Math.sin(t * 40) * 3, y: -396 } : q.near; }
    if (t > T.shh - 0.25) {
      // Finger to the lips, leaning to the sleigh
      const s = span(t, T.shh - 0.25, T.shh, 'back');
      q.face = 'shh'; q.handNear = 'point'; q.angNear = -1.35; q.holdNear = null; q.lean = 0.1 * s; q.look = { x: 0.9, y: -0.7 };
      q.near = { x: mix(110, 66, s), y: mix(-380, -386, s) }; q.squash = 0.05 * Math.sin(clamp((t - T.shh) / 0.9) * Math.PI);
      if (t > T.shh + 0.95) { q.face = 'oops'; q.look = { x: t < 11.95 + 0.25 ? 0.9 : -0.8, y: 0.8 }; q.lean = 0.03; q.near = { x: 70, y: -300 }; q.handNear = 'fist'; q.angNear = -0.5; }
      if (t > T.off + 0.12) { q.face = 'calm'; q.look = { x: 0.2, y: 0 }; q.squash = 0.07 * hump(t, T.off + 0.1, T.go); q.near = { x: -90, y: -240 }; q.angNear = undefined; }
    }
    return { x: X0, y: R, pose: { ...q, flip: true } };
  }
  if (t >= T.go) {
    const k = (t - T.go) / (14 - T.go), w = k * 1.6;
    const tip = santa.pose('tiptoe', { walk: w });
    return { x: mix(X0, x1, k), y: R, pose: { ...base, ...tip, light: N, look: { x: 0.8, y: 0.1 }, far: { x: 132, y: -300 }, handFar: 'hold', angFar: 0.1 } };
  }
  return { x: X0, y: R, pose: q };
}

export default {
  id: 's06', dur: 14,
  cues: [
    { at: 0.25, sfx: 'whoosh', gain: 0.8 }, { at: 1.2, sfx: 'tractor', gain: 0.75, pan: 0.3, dur: 4 },
    { at: 2.55, sfx: 'whoosh', gain: 0.6, pan: 0.2 }, { at: 5.5, music: null, fade: 2 },
    { at: T.hop, sfx: 'whoosh', gain: 0.45 }, { at: T.land, sfx: 'thud', gain: 0.7 }, { at: 7.4, sfx: 'putdown', gain: 0.4 },
    { at: T.fob, sfx: 'pocket', gain: 0.7 }, { at: T.lock, sfx: 'lock', gain: 1 }, { at: 10.1, sfx: 'dog', gain: 0.8, pan: -0.5 }, { at: 10.55, sfx: 'click', gain: 0.4, pan: -0.5 },
    { at: T.shh, sfx: 'shh', gain: 0.9 }, { at: T.off, sfx: 'click', gain: 0.4, pan: -0.5 },
    { at: 12.95, sfx: 'step', gain: 0.4 }, { at: 13.35, sfx: 'step', gain: 0.4 }, { at: 13.75, sfx: 'step', gain: 0.4 },
  ],
  draw(ctx, t, env) {
    const b = brush(ctx, N), st = env.stage;
    const p = route(t), q0 = route(t - 0.03), q1 = route(t + 0.03);
    const tilt = Math.atan2(q1.y - q0.y, Math.max(20, q1.x - q0.x)) * 0.62 * (1 - span(t, 4.6, 5.9)) + wob(t, 2) * 0.02;
    const bob = span(t, 5, 6) * Math.sin(t * 1.9) * 7;
    const jolt = Math.exp(-Math.max(0, t - T.land) * 9) * (t > T.land ? 1 : 0);
    const follow = span(t, 4.2, 5.9);
    const cam = {
      x: mix(p.x + 150, key(t, [[6, 2950], [7.4, 2968], [9, 2935], [10.7, 2930], [T.shh, 2978, 'out'], [11.95, 2978], [12.3, 2930], [T.go, 2935], [14, 3040]]), follow),
      y: mix(p.y + mix(150, 40, span(t, 0, 2)) - span(t, 1.6, 2.6) * 60 * (1 - follow), key(t, [[5, 1010], [6.1, 962], [7, 962], [8.4, 850], [10.3, 850], [10.7, 880], [T.shh, 668, 'out'], [11.95, 662], [12.3, 860], [T.go, 860], [14, 740]]), follow),
      zoom: key(t, [[0, 1.25], [1.5, 0.98], [4.4, 0.98], [5.8, 1.12], [7, 1.12], [8.6, 1.5], [10.3, 1.5], [10.7, 1.42], [T.shh, 2.7, 'out'], [11.95, 2.78], [12.3, 1.5], [T.go + 0.2, 1.5], [14, 1.95]]),
      rot: -0.05 * hump(t, 0.6, 3.4) + 0.04 * hump(t, 3.2, 5.6), sy: jolt * Math.sin(t * 70) * 9,
    };
    cam.y = Math.min(cam.y, 1010);
    const bark = t > 10.1 ? Math.max(hump(t, 10.1, 10.3), hump(t, 10.37, 10.57), hump(t, 10.92, 11.12)) : 0;
    const lamp = t < 10.55 || t > T.off ? 0 : 1;
    V.back(ctx, t, cam, st, { neighbour: lamp, who: lamp * span(t, 10.74, 10.9, 'back') * (1 - span(t, 12.25, 12.35)) });
    V.near(ctx, t, cam, st, { name: env.home, bark, slab: t > 7.1 ? (t - 7.1) / 1.3 : null });

    // Old man on the road
    const tx = 1330 + 300 * (Math.min(t, 3.9) - 1.8) + 70 * Math.max(0, t - 3.9);
    if (t < 8) V.plane(ctx, cam, 1, () => {
      b.at(tx, 1742, 0, () => {
        b.ground(10, 0, 420, 36, 0.4);
        const salute = key(t, [[2.05, 0], [2.4, 1, 'back'], [3.9, 1], [4.3, 0]]);
        V.tractor(ctx, t, { roll: tx * 2, salute, pump: clamp((t - 2.45) / 0.45, 0, 3) });
        for (let i = 0; i < 12; i++) { const k = (t * 1.7 + i / 12) % 1; b.alpha(1 - k, () => b.flat(P.oval(400 + k * 120 + rnd(i) * 40, -10 - Math.sin(k * Math.PI) * (50 + rnd(i * 3) * 70), 10 + rnd(i * 5) * 13), '#f4f8ff')); }
      }, 0.52);
    });

    // Chimney of our house, sleigh, Santa
    const seated = t < T.hop, man = seated ? null : onRoof(t, env);
    const flash = (t > T.lock && t < T.lock + 0.12) || (t > T.lock + 0.19 && t < T.lock + 0.33);
    V.plane(ctx, cam, 1, () => {
      b.at(V.HOME.chimney, R + 18, 0, () => { V.chimney(b, 'back'); V.smokeAt(b, t, 10, -390, { r: 20, h: 420, drift: 160, a: 0.22 }); V.chimney(b, 'front'); }, S);
      const nod = hump(t, 2.75, 3.1) + hump(t, 3.15, 3.5) * 0.8, stand = span(t, 5.95, T.hop - 0.1);
      const kick = t > T.hop ? Math.exp(-(t - T.hop) * 3) * Math.sin((t - T.hop) * 9) * 14 : 0;
      b.at(p.x, p.y + bob + kick, tilt + kick * 0.003, () => {
        const power = key(t, [[4.4, 1], [5.6, 0.42], [T.lock, 0.42], [T.lock + 0.3, 0.42], [T.lock + 0.6, 0.12]]);
        sleigh.draw(ctx, t, { power: flash ? 1 : power, beamOn: t < 5.4 || flash, light: N, rider: seated ? (c) => {
          c.translate(0, -stand * 96 + 26 * hump(t, 5.75, 6.05) + 30 * hump(t, 6.15, T.hop + 0.05));
          santa.draw(c, t, { mode: 'sit', noLegs: true, visor: 1 - span(t, 4.6, 5), face: nod > 0.02 || t < 1.6 ? 'grin' : t > 5 ? 'sly' : 'cool', head: 0.05 + nod * 0.3, look: { x: 0.6, y: 0.8 },
            near: { x: mix(96, 120, nod), y: mix(-196, -210, nod) }, far: key(t, [[2.5, { x: 150, y: -204 }], [2.75, { x: 128, y: -440 }, 'back'], [3.5, { x: 128, y: -440 }], [3.9, { x: 150, y: -204 }]]), handFar: t > 2.6 && t < 3.6 ? 'open' : 'fist', farFront: false, lean: mix(-0.1, 0.12, stand), light: N });
        } : null });
        if (flash) { b.glow(480, -150, 300, '#fff3c4', 0.95); b.glow(-470, -190, 240, '#ff9d3a', 0.95); b.glow(-60, -160, 480, '#ffdf9a', 0.22); }
      }, mix(0.5, 0.44, span(t, 0, 4)));
      if (man) {
        if (t >= T.land) b.ground(man.x + 4, R + 4, 62, 9, 0.4);
        b.at(man.x, man.y, 0, () => santa.draw(ctx, t, man.pose), S);
        // Snow puff of the landing
        const l = t - T.land; if (l > 0 && l < 0.9) for (let i = 0; i < 18; i++) { const a = -Math.PI * (0.05 + 0.9 * rnd(i)), v = 60 + rnd(i * 3) * 110; b.alpha(1 - l / 0.9, () => b.flat(P.oval(man.x + Math.cos(a) * v * l * 1.8, R + Math.sin(a) * v * l * 1.7 + 190 * l * l, 5 + rnd(i * 7) * 8), '#ffffff')); }
        // Sound marks of the alarm
        const z = t - T.lock; if (z > 0 && z < 0.75) for (const [d, x, y] of [[0, 480, -150], [0.19, 480, -150]]) { const k = (z - d) / 0.5; if (k > 0 && k < 1) b.alpha((1 - k) * 0.9, () => { for (const a of [-0.5, 0, 0.5, 2.6, 3.14, 3.7]) { const s0 = p.x + 20 + Math.cos(a) * (180 + k * 90), s1 = p.y - 60 + Math.sin(a) * (110 + k * 80); b.line(INK, 11, s0, s1, s0 + Math.cos(a) * 34, s1 + Math.sin(a) * 34); b.line('#ffe27a', 6, s0, s1, s0 + Math.cos(a) * 34, s1 + Math.sin(a) * 34); } }); }
      }
    });
    V.front(ctx, t, cam, st);
    if (t < 5.2) wind(ctx, t, { angle: tilt * 0.8, alpha: 0.4 * (1 - span(t, 4, 5.2)) });
    snow(ctx, t, { n: 46, depth: 0.35, wind: 26 }); snow(ctx, t, { n: 9, depth: 0.92, wind: t < 5 ? -500 : 20, alpha: 0.5, seed: 4 });
    V.cloudRush(ctx, 2600 * t, st, { cover: 1 - span(t, 0.1, 1.15) });
  },
};
void beam; void ease; void TAU;
