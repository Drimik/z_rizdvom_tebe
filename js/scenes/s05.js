// Телефон: Санта на автопілоті шукає дім на мапі, шпилька падає, маршрут світиться, «Поїхали» і санки пірнають у хмари.
import { brush, P, INK, key, span, hump, clamp, mix, wob, snow } from '../core/draw.js';
import { sky, aurora, moon, cloudSea, wind, NIGHT } from '../art/sky.js';
import { santa } from '../art/santa.js';
import { sleigh } from '../art/sleigh.js';
import { phone, phoneSmall, typingHand, keyAt, SCREEN } from '../art/phone.js';
import { cloudRush } from '../art/village.js';
import { MAP } from '../content.js';

const T = { cut: 4, focus: 4.42, type: 4.75, typed: 7.15, tap: 7.62, fly: 7.72, landed: 8.95, pin: 9.18, route: 9.35, card: 9.45, go: 14 };
const STEP = 0.24;

function backdrop(ctx, t, st, { y = 0, clouds = 1500, zoom = 1 } = {}) {
  ctx.save(); ctx.translate(540, 700); ctx.scale(zoom, zoom); ctx.translate(-540, -700 + y);
  sky(ctx, t, { horizon: 1560 }); aurora(ctx, t, { y: 330, alpha: 0.9 }); moon(ctx, t, { x: 830, y: 470, r: 230 });
  ctx.restore();
  cloudSea(ctx, t + 30, { y: clouds, stage: st, rows: 3 });
}

function pull(ctx, t, env) {
  // Middle shot in the sleigh
  const b = brush(ctx, NIGHT), z = key(t, [[0, 1.42], [2.6, 1.66], [3.55, 1.72], [4, 5.2, 'in']]), f = key(t, [[0, { x: -20, y: -330 }], [2.6, { x: -20, y: -400 }], [3.55, { x: 0, y: -410 }], [4, { x: 26, y: -432 }, 'in']]);
  backdrop(ctx, t, env.stage, { clouds: 1560, zoom: mix(1, 1.12, span(t, 3.5, 4, 'in')) });
  const lit = span(t, 1.0, 1.2), buzz = t < 0.6 ? Math.sin(t * 95) * (Math.sin(t * 12) > -0.3 ? 1 : 0) : 0;
  const near = key(t, [[0, { x: 60, y: -190 }], [0.42, { x: -52, y: -112 }], [0.7, { x: -52, y: -108 }], [1.12, { x: 84, y: -306 }, 'back'], [4, { x: 88, y: -312 }]]);
  const far = key(t, [[0, { x: 150, y: -204 }], [1.25, { x: 150, y: -204 }], [1.5, { x: 96, y: -404 }, 'out'], [1.62, { x: 96, y: -404 }], [1.86, { x: 82, y: -474 }, 'out'], [1.98, { x: 82, y: -474 }], [2.3, { x: 150, y: -204 }]]);
  const visor = key(t, [[1.6, 1], [1.88, 0, 'back']]), sw = t > 2.35 ? Math.max(hump(t, 2.4, 2.75), hump(t, 2.85, 3.2), hump(t, 3.25, 3.55)) : 0;
  ctx.save(); ctx.translate(540, 1010 + wob(t, 1) * 12); ctx.scale(z, z); ctx.rotate(-0.05 + wob(t, 2) * 0.012); ctx.translate(-f.x, -f.y);
  sleigh.draw(ctx, t, { power: 0.8, light: NIGHT, beamOn: true, rider: (c) => {
    santa.draw(c, t, {
      mode: 'sit', noLegs: true, visor, light: lit > 0.3 && visor < 0.8 ? { ...NIGHT, rim: '#a6f4ff' } : NIGHT, near: { x: near.x + buzz * 1.5, y: near.y }, far, farFront: true, handFar: t > 1.3 && t < 2.1 ? 'pinch' : 'fist',
      handNear: 'hold', angNear: t > 0.75 ? key(t, [[0.75, 0.6], [1.12, -0.7]]) : undefined, holdNear: t > 0.72 ? { under: (q) => q.at(26, -14, key(t, [[0.75, 0], [1.12, 0.52]]), () => phoneSmall(q, t, lit, t > 2.2 ? sw : null)) } : null,
      face: t < 0.7 ? 'cool' : t < 2 ? 'calm' : t < 2.9 ? 'sly' : 'grin', look: t < 0.8 ? { x: -0.5, y: 1 } : { x: 0.75, y: 0.55 - sw * 0.3 }, head: key(t, [[0, 0.16], [0.7, 0.16], [1.1, 0.08], [1.7, 0.02], [2.2, 0.1]]), lean: -0.06,
    });
    if (lit > 0) { b.glow(42, -372, 190, '#7fe4ff', (0.42 - sw * 0.14) * lit); b.glow(20, -300, 120, '#d8fbff', 0.22 * lit); }
    // The pocket buzzes
    if (t < 0.55) for (const k of [-1, 1]) for (let i = 0; i < 2; i++) { const x = -56 + k * (54 + i * 22), p = P.line(x, -152 - i * 6, x + k * 13 + buzz * 3, -126, x, -100 + i * 6); b.stroke(p, INK, 12); b.stroke(p, '#ffe27a', 6); }
  } });
  ctx.restore();
  wind(ctx, t, { angle: -0.05, alpha: 0.28 }); snow(ctx, t, { n: 14, depth: 0.9, wind: -700, speed: 0.7, alpha: 0.5 });
}

function close(ctx, t, env) {
  const st = env.stage, chars = [...env.home], N = chars.length;
  const typed = clamp((t - T.type) / (T.typed - T.type)), at = typed * N, i = Math.min(N - 1, Math.floor(at)), part = at - Math.floor(at), typing = t > T.type - 0.2 && t < T.typed;
  const off = key(t, [[T.cut, 520], [4.4, 0, 'back'], [14.08, 0], [14.2, -34, 'out'], [14.62, 2500, 'in']]), sway = 1 - span(t, T.pin, T.pin + 0.4);
  // Where the thumb is, in frame units
  const S = SCREEN, spot = (k) => ({ x: S.x + k.x, y: S.y + k.y }), here = spot(keyAt(chars[i])), next = spot(keyAt(chars[Math.min(N - 1, i + 1)]));
  let tip, down = false;
  const REST = { x: 1000, y: 1880 };
  if (typing) { const k = t < T.type ? 0 : clamp((part - 0.55) / 0.45), e = k * k * (3 - 2 * k); down = t >= T.type && part < 0.55; tip = { x: mix(here.x, next.x, e), y: mix(here.y, next.y, e) - Math.sin(k * Math.PI) * 26 }; }
  else if (t <= T.type) tip = key(t, [[T.cut, REST], [T.focus - 0.02, { x: S.x + 390, y: S.y + 138 }, 'out'], [T.focus + 0.05, { x: S.x + 390, y: S.y + 138 }], [T.type - 0.2, spot(keyAt(chars[0]))]]);
  else tip = key(t, [[T.typed, here], [T.tap - 0.06, { x: S.x + 350, y: S.y + 300 }], [T.tap + 0.06, { x: S.x + 350, y: S.y + 300 }], [T.tap + 0.6, REST], [13.3, REST], [13.86, { x: S.x + 410, y: S.y + 1284 }], [T.go + 0.1, { x: S.x + 410, y: S.y + 1294 }], [14.35, { x: 1100, y: 1700 }]]);
  const pin = span(t, T.landed, T.pin, 'in'), l = t - T.pin, zoom = key(t, [[T.cut, 1.12], [4.45, 1, 'out'], [T.pin, 1.0], [T.pin + 0.5, 1.03], [13.8, 1.045]]);
  ctx.save(); ctx.translate(540, 960 + off + (l > 0 && l < 0.4 ? Math.sin(l * 70) * 7 * Math.exp(-l * 9) : 0)); ctx.rotate((-0.018 + wob(t, 3) * 0.008) * sway - 0.004 + span(t, 14.2, 14.6, 'in') * 0.2); ctx.scale(zoom, zoom); ctx.translate(-540, -930);
  phone(ctx, t, {
    stage: st, home: env.home, note: MAP, typed: t < T.type ? 0 : clamp((Math.floor(at) + (part > 0.02 ? 1 : 0)) / N), focus: t > T.focus ? 1 : 0, kb: key(t, [[T.focus + 0.02, 0], [T.focus + 0.26, 1, 'out'], [T.tap + 0.05, 1], [T.tap + 0.3, 0, 'in']]),
    list: span(t, T.typed, T.typed + 0.18, 'out') * (1 - span(t, T.tap + 0.1, T.tap + 0.25)), tapList: t > T.tap - 0.05, fly: t < T.fly ? 0 : clamp((t - T.fly) / (T.landed - T.fly)), letter: chars[i], down,
    pin, pinSquash: l > 0 ? 0.32 * Math.exp(-l * 9) * Math.cos(l * 24) : 0, tag: span(t, T.pin + 0.02, T.pin + 0.26, 'back'), route: span(t, T.route, T.route + 0.7), card: span(t, T.card, T.card + 0.35, 'back'), press: t > 13.94 && t < 14.12 ? 1 : 0,
  });
  typingHand(ctx, tip.x, tip.y, { press: down ? 1 : 0 });
  ctx.restore();
}

function dive(ctx, t, env, under) {
  // Wide shot: nose up for a moment, then straight down through the clouds
  const st = env.stage, k = span(t, 14.62, 15.75, 'in'), up = hump(t, 14.2, 14.85), rise = 1500 * k;
  ctx.save(); ctx.translate(540, 960); const roll = -0.16 * span(t, 14.6, 15.4); ctx.rotate(roll); ctx.scale(1 + Math.abs(roll) * 1.2, 1 + Math.abs(roll) * 1.2); ctx.translate(-540, -960);
  backdrop(ctx, t, st, { y: -rise * 0.25, clouds: 1500 - rise * 1.05 });
  const tilt = key(t, [[14.2, -0.1], [14.55, -0.26, 'out'], [15.1, 0.72], [16, 0.82]]), b = brush(ctx, NIGHT);
  b.at(key(t, [[14.2, 430], [14.6, 390], [15.3, 560], [16, 700]]), key(t, [[14.2, 1010], [14.6, 930, 'out'], [15.35, 1060], [16, 1240]]) - up * 10, tilt, () => sleigh.draw(ctx, t, { power: key(t, [[14.2, 0.8], [14.6, 0.5], [14.75, 1]]), light: NIGHT, rider: (c) => santa.draw(c, t, { mode: 'sit', noLegs: true, visor: key(t, [[14.3, 0], [14.55, 1, 'back']]), face: t > 14.6 ? 'joy' : 'cool', light: NIGHT, lean: key(t, [[14.2, -0.1], [14.55, -0.2], [15, 0.2]]), far: key(t, [[14.2, { x: 80, y: -470 }], [14.55, { x: 80, y: -470 }], [14.75, { x: 150, y: -210 }], [15.2, { x: 150, y: -210 }], [15.45, { x: 120, y: -470 }, 'back']]), handFar: t > 15.2 ? 'open' : 'fist', farFront: t < 15.2 }) }), 0.74);
  ctx.restore();
  wind(ctx, t, { angle: 0.75 * span(t, 14.6, 15.1), alpha: 0.5, speed: 2600, n: 20 }); snow(ctx, t, { n: 14, depth: 0.9, wind: -700, speed: mix(0.7, -5, 0), alpha: 0.5 });
  under?.();
  cloudRush(ctx, 2600 * (t - 16), st, { cover: span(t, 14.95, 15.8, 'lin') });
}

export default {
  id: 's05', dur: 16,
  cues: [
    { at: 0.5, sfx: 'pocket', gain: 0.9 }, { at: 1.86, sfx: 'snap', gain: 0.4 }, { at: 2.45, sfx: 'tap', gain: 0.35 }, { at: 2.9, sfx: 'tap', gain: 0.35 }, { at: 3.3, sfx: 'tap', gain: 0.35 }, { at: 3.72, sfx: 'whoosh', gain: 0.5 },
    { at: T.focus, sfx: 'tap', gain: 0.6 }, ...Array.from({ length: 10 }, (_, i) => ({ at: +(T.type + STEP * i).toFixed(2), sfx: 'key', gain: 0.6 })),
    { at: T.tap, sfx: 'tap', gain: 0.8 }, { at: T.fly + 0.1, sfx: 'whoosh', gain: 0.45 }, { at: T.pin, sfx: 'ding', gain: 0.9 }, { at: T.route, sfx: 'route', gain: 0.6 },
    { at: T.go, sfx: 'button', gain: 0.8 }, { at: 14.62, sfx: 'launch', gain: 0.6 }, { at: 15.1, sfx: 'whoosh', gain: 0.8 },
  ],
  draw(ctx, t, env) {
    if (t < T.cut) return pull(ctx, t, env);
    if (t >= 14.05) return dive(ctx, Math.max(t, 14.05), env, t < 14.7 ? () => close(ctx, t, env) : null);
    backdrop(ctx, t, env.stage, { clouds: 1420 });
    const g = ctx.createRadialGradient(540, 900, 500, 540, 900, 1300); g.addColorStop(0, 'rgba(8, 10, 40, .2)'); g.addColorStop(1, 'rgba(8, 10, 40, .72)'); ctx.fillStyle = g; ctx.fillRect(-60, -260, 1200, 2460);
    snow(ctx, t, { n: 20, depth: 0.8, wind: -700, speed: 0.7, alpha: 0.5 });
    close(ctx, t, env);
  },
};
