// Димар: Санта міряє трубу, стрибає «солдатиком», застрягає, «чпок», летить між цеглою і виходить із каміна в сажі.
import { brush, P, INK, TAU, mix, clamp, key, span, hump, rnd, wob, turn, snow, grad, blend } from '../core/draw.js';
import { santa } from '../art/santa.js';
import { sleigh } from '../art/sleigh.js';
import { room } from '../art/room.js';
import * as V from '../art/village.js';
import { parcel } from './s06.js';

const N = V.NIGHT, S = 0.42, R = V.HOME.ridge - 24, RIM = -V.STACK.h - 22;
const T = { toss: 1.0, measure: 1.65, exhale: 2.4, jump: 2.95, stuck: 3.5, twist: 4.3, pop: 5.3, hatFall: 5.68 };
const X0 = (3130 - V.HOME.chimney) / S;

/* ---------- 0..6: on the roof. Units are Santa's own, (0, 0) is the chimney foot on the ridge ---------- */

function rooftop(ctx, t, env) {
  const b = brush(ctx, N), st = env.stage;
  const hit = (at, k = 9) => (t > at ? Math.exp(-(t - at) * k) : 0);
  const cam = {
    x: key(t, [[0, 3040], [1.2, 3150], [2.9, 3160], [3.5, 3222], [6, 3222]]),
    y: key(t, [[0, 740], [1.2, 672], [2.8, 672], [3.3, 590, 'out'], [3.7, 610], [4.2, 590], [5.2, 590], [5.6, 600], [6, 650, 'in']]),
    zoom: key(t, [[0, 1.95], [1.2, 2.25], [2.8, 2.25], [3.3, 2.05, 'out'], [4.2, 2.75], [5.2, 2.85], [5.35, 2.5, 'out'], [5.7, 2.5], [6, 3.3, 'in']]),
    sy: hit(T.stuck) * Math.sin(t * 75) * 13 + hit(T.pop) * Math.sin(t * 80) * 11,
  };
  V.back(ctx, t + 14, cam, st);
  V.near(ctx, t + 14, cam, st, { name: env.home });
  V.plane(ctx, cam, 1, () => {
    b.at(2772, 512 + Math.sin((t + 14) * 1.9) * 7, 0, () => sleigh.draw(ctx, t + 14, { power: 0.12, beamOn: false, light: N }), 0.44);
    V.roofTop(ctx, st);
    b.at(V.HOME.chimney, R, 0, () => {
      const twist = t > T.twist && t < T.pop ? 1 : 0, shake = twist * Math.sin(t * 27) * 0.012 * span(t, T.twist, T.pop, 'lin');
      const bulge = 0.05 * hit(T.stuck, 7) + twist * 0.018 * Math.sin(t * 21) + (t < T.pop ? 0.05 * span(t, T.pop - 0.25, T.pop, 'in') : -0.07 * hit(T.pop, 10) * Math.cos((t - T.pop) * 30));
      const stack = (part) => b.at(0, 18, shake, () => V.chimney(b, part), 1 + bulge, 1 - bulge * 0.5);
      stack('back');
      if (t < T.jump) V.smokeAt(b, t + 14, 10, -390, { r: 20, h: 420, drift: 160, a: 0.2 });
      const g = t - T.toss;
      // The present flies into the pipe first
      const flying = g > 0.28 && g < 0.95;
      if (flying) { const k = (g - 0.28) / 0.67, x = mix(X0 + 150, 0, Math.min(1, k * 1.25)), y = mix(-330, RIM + 260, k * k) - Math.sin(Math.min(1, k * 1.1) * Math.PI) * 250; b.at(x, y, k * 0.5, () => parcel(b, t, env.shown, 0.52)); }
      if (t > T.jump && t < T.pop + 0.3) man(ctx, b, t, env);
      stack('front');
      if (t <= T.jump) man(ctx, b, t, env);
      // The hat stays in the air for a moment
      if (t >= T.pop) {
        const f = t - T.hatFall, y = RIM - 290 - 34 * hump(t, T.pop, T.pop + 0.3) + (f > 0 ? 3600 * f * f : 0), k = clamp((y - (RIM - 160)) / 130);
        ctx.save(); const c = new Path2D(); c.rect(-900, -3000, 1800, 3000 + RIM + 18); c.ellipse(0, RIM + 18, 128, 30, 0, 0, TAU); ctx.clip(c);
        if (k < 3) b.at(10, y, -0.06 + wob(t * 6, 2) * 0.05 + Math.max(0, f) * 0.6, () => V.beanie(b, t, { swing: f > 0 ? -14 : Math.sin(t * 18) * 4 }), 1, f > 0 ? 1.14 : 1);
        ctx.restore();
      }
      // Snow that jumps off the pipe
      for (const [at, n] of [[T.stuck, 16], [T.twist + 0.1, 9], [T.twist + 0.5, 9], [T.pop, 22]]) { const l = t - at; if (l > 0 && l < 0.9) for (let i = 0; i < n; i++) { const a = -Math.PI * rnd(i + at * 9), v = 220 + rnd(i * 3 + at) * 330; b.alpha(1.2 - l / 0.75, () => b.flat(P.oval((rnd(i * 5) - 0.5) * 300 + Math.cos(a) * v * l, RIM + Math.sin(a) * v * l + 900 * l * l, 6 + rnd(i * 7) * 12), '#ffffff')); } }
    }, S);
  });
  snow(ctx, t + 14, { n: 46, depth: 0.35, wind: 26 }); snow(ctx, t + 14, { n: 8, depth: 0.92, wind: 20, alpha: 0.45, seed: 4 });
}

function man(ctx, b, t, env) {
  const put = (x, y, pose, a = 0) => b.at(x, y, a, () => santa.draw(ctx, t + 14, { visor: 0, light: N, ...pose }));
  const holds = { angFar: 0.12, handFar: 'hold', far: { x: 122, y: -286 }, farFront: true, holdFar: { under: (q) => q.at(34, 26, -Math.PI / 2 + 1.45, () => parcel(q, t, env.shown, 0.42)) } };
  if (t < T.jump) {
    b.ground(X0 + 8, 6, 150, 20, 0.35);
    // Peeks into the pipe
    const peek = hump(t, 0.25, 1.05), g = t - T.toss;
    if (t < 0.25) { const e = span(t, 0, 0.25), tip = santa.pose('tiptoe', { walk: 1.6 }); return put(X0, 0, { ...tip, ...holds, hipY: mix(tip.hipY, -220, e), lean: mix(tip.lean, 0.08, e), footNear: { x: mix(tip.footNear.x, -36, e), y: mix(tip.footNear.y, 0, e), a: (tip.footNear.a ?? 0) * (1 - e) }, footFar: { x: mix(tip.footFar.x, 40, e), y: mix(tip.footFar.y, -4, e), a: (tip.footFar.a ?? 0) * (1 - e) }, near: { x: mix(34, 60, e), y: mix(-330, -330, e) }, look: { x: 0.8, y: 0.4 } }); }
    if (g < 0.02) return put(X0, 0, { mode: 'stand', ...holds, face: peek > 0.5 ? 'wow' : 'cool', lean: 0.08 + 0.2 * peek, head: 0.26 * peek, hipX: -22 * peek, look: { x: 0.8, y: 0.4 + peek * 0.6 }, near: { x: mix(60, 96, peek), y: mix(-330, -392, peek) }, handNear: 'open', angNear: 0.2 });
    if (g < 0.65) {
      // Toss: down first, then up and over
      const w = hump(g, 0, 0.3), u = span(g, 0.18, 0.34, 'out');
      return put(X0, 0, { mode: 'stand', ...holds, holdFar: g < 0.3 ? holds.holdFar : null, handFar: g < 0.3 ? 'hold' : 'open', angFar: -0.5 * u, face: 'grin', squash: 0.08 * w - 0.08 * hump(g, 0.2, 0.5), lean: -0.08 * w + 0.14 * u, far: { x: mix(122, 176, u), y: mix(-286 + w * 60, -470, u) }, near: { x: -90, y: -240 }, look: { x: 0.8, y: -0.4 + g } });
    }
    // Measures the pipe, then his own belly
    const m = key(t, [[T.measure, 0], [T.measure + 0.22, 1, 'back'], [T.measure + 0.42, 1], [T.measure + 0.66, 2, 'back'], [T.exhale + 0.1, 2], [T.exhale + 0.3, 3]]);
    const a = [{ n: [-90, -240], f: [110, -240] }, { n: [112, -404], f: [250, -408] }, { n: [-128, -262], f: [142, -262] }, { n: [-104, -300], f: [118, -300] }], i = Math.min(2, Math.floor(m)), k = m - i, A = a[i], B = a[i + 1];
    const crouch = span(t, T.jump - 0.24, T.jump - 0.04, 'out'), puff = hump(t, T.exhale + 0.12, T.jump - 0.1);
    put(X0, 0, {
      mode: 'stand', handNear: 'open', handFar: 'open', farFront: m < 1.6, angNear: m < 1.5 ? -1.2 : m < 2.6 ? 1.3 : undefined, angFar: m < 1.5 ? -1.2 : m < 2.6 ? 1.7 : undefined,
      near: { x: mix(A.n[0], B.n[0], k), y: mix(A.n[1], B.n[1], k) + crouch * 50 }, far: { x: mix(A.f[0], B.f[0], k), y: mix(A.f[1], B.f[1], k) + crouch * 50 },
      face: t < T.measure ? 'sly' : m < 1.5 ? 'cool' : t < T.exhale + 0.1 ? 'oops' : 'strain', look: m < 1.5 ? { x: 0.9, y: 0.5 } : { x: 0.1, y: 0.9 }, head: m > 1.5 && m < 2.4 ? 0.12 : 0,
      lean: m > 0.5 && m < 1.5 ? 0.12 : 0, squash: crouch * 0.22 - puff * 0.09, hipY: -224 + crouch * 36,
    });
    if (puff > 0 && t < T.jump - 0.05) { const q = (t - T.exhale - 0.12) / 0.4; for (let j = 0; j < 4; j++) b.alpha((1 - q) * 0.7, () => b.flat(P.oval(X0 + 110 + q * (60 + j * 26), -436 - j * 9 + q * 10, 12 + q * (14 + j * 5)), '#e8f0ff')); }
    return;
  }
  if (t < T.stuck) {
    // Straight like a soldier: up, over the pipe, down
    const k = (t - T.jump) / (T.stuck - T.jump), y = mix(0, RIM + 60 + 164, k * k) - Math.sin(k * Math.PI) * 560;
    return put(mix(X0, 0, clamp(k * 1.5)), y, { mode: 'stand', hipY: -224, face: k < 0.55 ? 'grin' : 'wow', footNear: { x: -20, y: 0, a: 0.55 }, footFar: { x: 22, y: 0, a: 0.55 }, near: { x: -92, y: -214 }, far: { x: 100, y: -214 }, angNear: 1.5, angFar: 1.6, handNear: 'open', handFar: 'open', squash: -0.17 * Math.sin(k * Math.PI), look: { x: 0.2, y: k < 0.5 ? -0.8 : 0.9 } }, -0.06 * Math.sin(k * TAU));
  }
  const y = RIM + 74;
  if (t < T.pop) {
    const l = t - T.stuck, tw = span(t, T.twist, T.twist + 0.12), pow = tw * mix(0.6, 1, span(t, T.twist, T.pop, 'lin')), s = Math.sin(t * 27), up = span(t, T.pop - 0.2, T.pop, 'in');
    const slow = l > 0.38 && l < 0.5; // one slow blink into the camera
    return put(0, y - up * 34, {
      mode: 'stuck', lean: s * 0.1 * pow, head: Math.sin(t * 27 + 1) * 0.1 * pow + (tw ? 0 : 0.05 * Math.sin(l * 3)), squash: 0.3 * Math.exp(-l * 7) * Math.cos(l * 19) + pow * 0.035 * Math.sin(t * 54) - up * 0.16,
      face: tw ? 'strain' : slow ? 'chew' : l < 0.3 ? 'wow' : 'calm', look: l < 0.3 ? { x: 0.3, y: 1 } : { x: -0.45, y: 0.1 },
      near: { x: mix(-116, -138, pow), y: mix(-104, -34 + s * 12, pow) }, far: { x: mix(124, 140, pow), y: mix(-104, -34 - s * 12, pow) }, angNear: mix(0.35, 1.5, tw), angFar: mix(2.8, 1.6, tw), elbowNear: 1, elbowFar: tw ? -1 : -1, handNear: tw ? 'open' : 'fist', handFar: tw ? 'open' : 'fist', farFront: true,
    });
  }
  const f = t - T.pop; if (f < 0.16) put(0, y + 9000 * f * f + f * 900, { mode: 'stuck', lean: 0, head: 0, face: 'wow', squash: -0.24, near: { x: -84, y: -420 }, far: { x: 96, y: -420 }, angNear: -1.5, angFar: -1.5 });
}

/* ---------- 6..9: inside the pipe ---------- */

const HITS = [0.35, 0.75, 1.12, 1.48, 1.85, 2.2];
// Bald head: the hat is cut off and a dome is drawn instead. pose must have squash 0
function hatless(ctx, t, pose, b) {
  const q = { ...santa.pose(pose.mode ?? 'stand'), ...pose }, br = Math.sin(t * 2.2) * 1.6, v = turn(10, -268 + br, q.lean), a = q.lean * 0.4 + (q.head ?? 0), n = { x: (q.hipX ?? 0) + v.x, y: q.hipY + v.y };
  const m = new Path2D(); m.rect(-900, -1200, 1800, 2000); const hole = [[-100, -190], [110, -190], [110, -33], [-100, -33]].map(([x, y]) => turn(x, y, a)); hole.forEach((p, i) => (i ? m.lineTo(n.x + p.x, n.y + p.y) : m.moveTo(n.x + p.x, n.y + p.y))); m.closePath();
  ctx.save(); ctx.clip(m, 'evenodd'); santa.draw(ctx, t, pose); ctx.restore();
  b.at(n.x, n.y, a, () => {
    ctx.save(); const c = new Path2D(); c.rect(-140, -220, 280, 190); ctx.clip(c);
    b.solid(P.oval(6, -2, 61, 66), '#f3b893', { ink: 6 }); b.flat(P.oval(24, -50, 18, 7, 0.2), 'rgba(255, 246, 226, .8)'); ctx.restore();
    b.solid(P.tufts([[-54, -46], [-72, -34], [-70, -14], [-56, -8], [-44, -26]], 0.3), '#e8edf7', { ink: 5 });
    for (const [x, u, w] of [[-4, -22, -96], [4, 8, -102], [12, 34, -92]]) { const s = Math.sin(t * 23 + x) * 6; b.line(INK, 9, x, -66, x + s, -84, u + s, w); b.line('#ffffff', 4, x, -66, x + s, -84, u + s, w); }
    for (const [x, w, z] of [[3, 21, -0.3], [47, 17, 0.3]]) b.at(x, -52, z, () => b.solid(P.tufts([[-w, 3], [-w * 0.4, -8], [w * 0.4, -8], [w, 0], [w * 0.5, 7], [-w * 0.5, 8]], 0.18), '#ffffff', { ink: 5, shade: 0.4, rim: 0 }));
  });
}
function wallBricks(c, w, h, dim) {
  const b = brush(c, { depth: 0 }); c.fillStyle = blend('#4a2838', '#140d22', dim); c.fillRect(0, 0, w, h);
  for (let r = 0; r < h / 60; r++) for (let i = -1; i < w / 120 + 1; i++) { const x = i * 124 + (r % 2) * 62, k = rnd(r * 7 + i * 3); b.solid(P.box(x + 4, r * 60 + 4, 116, 52, 7), blend(blend('#a8544c', k > 0.5 ? '#7d3b45' : '#c57058', 0.3 + k * 0.4), '#140d22', dim), { ink: 4, shade: 0, inkColor: '#1a1026' }); b.line(`rgba(255, 220, 190, ${0.16 * (1 - dim)})`, 4, x + 14, r * 60 + 13, x + 80, r * 60 + 13); }
}
function shaft(ctx, t, env) {
  const b = brush(ctx, N), st = env.stage, fall = 1900 * t + 200 * t * t, hot = span(t, 1, 3, 'in');
  const wall = (id, x, w, v, dim) => { const H = 1200, off = ((v % H) + H) % H; for (let y = -H - off + 0; y < 2300; y += H) V.still(st, ctx, id, x, y, w, H + 1, (c) => { c.save(); c.setTransform(c.getTransform().a, 0, 0, c.getTransform().d, 0, 0); wallBricks(c, w, H, dim); c.restore(); }); };
  const hits = HITS.map((h) => t - h), jolt = hits.reduce((s, l) => s + (l > 0 ? Math.exp(-l * 12) : 0), 0);
  ctx.save(); ctx.translate(540, 960); ctx.rotate(wob(t * 3, 1) * 0.02); ctx.scale(1.04, 1.04); ctx.translate(-540 + jolt * Math.sin(t * 90) * 10, -960 + jolt * Math.cos(t * 80) * 8);
  wall('s07-deep', 180, 720, fall * 0.75, 0.62);
  ctx.fillStyle = grad(ctx, 0, -260, 0, 2200, [0, `rgba(110, 150, 255, ${0.42 * (1 - hot)})`], [0.45, 'rgba(12, 8, 30, .25)'], [1, `rgba(255, 128, 40, ${0.18 + 0.6 * hot})`]); ctx.fillRect(170, -300, 740, 2560);
  // Speed streaks: soot and sparks
  for (let i = 0; i < 26; i++) { const y = 2300 - ((rnd(i) * 2700 + fall * (1.1 + rnd(i * 3))) % 2700), x = 230 + rnd(i * 5) * 620, l = 60 + rnd(i * 7) * 200; b.line(i % 3 ? 'rgba(10, 6, 20, .5)' : `rgba(255, 190, 110, ${0.25 + 0.6 * hot})`, 3 + rnd(i * 9) * 5, x, y, x, y + l); }
  // The body bounces from wall to wall
  const P0 = [[0, 0]], sides = [[0, 0], ...HITS.map((h, i) => [h, i % 2 ? 1 : -1]), [3, 0]]; void P0;
  let j = 0; while (j < sides.length - 2 && t > sides[j + 1][0]) j++;
  const [ta, xa] = sides[j], [tb, xb] = sides[j + 1], k = clamp((t - ta) / (tb - ta)), x = 540 + mix(xa, xb, k) * 112, rot = mix(xa, xb, k) * 0.24 + Math.sin(k * Math.PI) * 0.16 * (j % 2 ? 1 : -1);
  const y = 1150 + wob(t * 2, 4) * 40 - 500 * (1 - span(t, 0, 0.28, 'out')) + 1500 * span(t, 2.66, 3, 'in');
  const land = 2.02, pose = { mode: 'jump', hipY: -260, lean: 0, head: Math.sin(t * 9) * 0.1, swing: 8, light: { ...N, rim: hot > 0.4 ? '#ffb066' : '#8ff2ff', rx: hot > 0.4 ? 3 : 6, ry: hot > 0.4 ? 6 : -4 }, face: jolt > 0.45 ? 'strain' : t > land + 0.1 && t < 2.5 ? 'joy' : 'wow', look: { x: 0.2, y: t < 1.6 ? -0.9 : 0.9 },
    near: { x: -112 + Math.sin(t * 21) * 22, y: -510 + Math.cos(t * 17) * 34 }, far: { x: 124 + Math.sin(t * 19 + 2) * 20, y: -520 + Math.cos(t * 22) * 34 }, footNear: { x: -70 + Math.sin(t * 18) * 34, y: -70 + Math.cos(t * 18) * 24, a: 0.6 }, footFar: { x: 74 + Math.sin(t * 18 + 3) * 34, y: -60 - Math.cos(t * 18) * 24, a: -0.3 } };
  b.at(x, y, rot, () => {
    ctx.translate(0, 0);
    if (t < land) {
      hatless(ctx, t, pose, b);
      const u = span(t, 0.1, land, 'lin'), h = 300 * (1 - u ** 1.6);
      b.at(12 + Math.sin(t * 8) * 34 * (1 - u), -526 - h, Math.sin(t * 7) * 0.5 * (1 - u), () => V.beanie(b, t, { swing: Math.sin(t * 20) * 12 }));
    } else { const l = t - land; santa.draw(ctx, t, { ...pose, squash: 0.16 * Math.exp(-l * 8) * Math.cos(l * 26) }); }
  }, 1.08);
  // Cut of the walls
  for (const [id, wx, v] of [['s07-wl', -140, 0], ['s07-wr', 870, 540]]) wall(id, wx, 350, fall + v, 0.06);
  for (const [wx, dir] of [[210, 1], [870, -1]]) { b.line(INK, 12, wx, -300, wx, 2300); ctx.fillStyle = grad(ctx, wx, 0, wx - dir * 150, 0, [0, `rgba(255, 150, 70, ${0.1 + hot * 0.4})`], [1, 'rgba(255, 150, 70, 0)']); ctx.fillRect(dir > 0 ? wx - 150 : wx, -300, 150, 2600); ctx.fillStyle = grad(ctx, wx, 0, wx + dir * 90, 0, [0, 'rgba(10, 6, 26, .6)'], [1, 'rgba(10, 6, 26, 0)']); ctx.fillRect(dir > 0 ? wx : wx - 90, -300, 90, 2600); }
  // Soot and chips on every knock
  HITS.forEach((h, i) => {
    const l = t - h; if (l < 0 || l > 0.55) return; const side = i % 2 ? 1 : -1, wx = side > 0 ? 864 : 216;
    for (let n = 0; n < 9; n++) { const a = (rnd(n + i * 7) - 0.5) * 2.6, v = 180 + rnd(n * 3 + i) * 380; b.alpha(1 - l / 0.55, () => b.flat(P.oval(wx - side * Math.cos(a) * v * l, 860 + Math.sin(a) * v * l - l * 1500, 14 + rnd(n * 5) * 26), n % 2 ? '#2a2036' : '#57445e')); }
    if (l < 0.22) for (let n = 0; n < 5; n++) { const a = (n - 2) * 0.5, r0 = 50 + l * 260; b.line('#fff3cf', 8 * (1 - l / 0.22), wx - side * Math.cos(a) * r0, 860 + Math.sin(a) * r0, wx - side * Math.cos(a) * (r0 + 50), 860 + Math.sin(a) * (r0 + 50)); }
  });
  b.glow(540, 2200, 1300, '#ff8a2e', 0.7 * hot);
  ctx.restore();
  sootCloud(ctx, b, t, span(t, 2.62, 2.98, 'in'), 540, 2300, 2500);
}

/* ---------- 9..12: out of the fireplace ---------- */

// Round cartoon puffs around a point; k is the size of the whole cloud
function sootCloud(ctx, b, t, k, x, y, r, alpha = 1) {
  if (k <= 0.01 || alpha <= 0) return;
  const puffs = Array.from({ length: 24 }, (_, i) => { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 24); return [x + Math.cos(a) * d * r * 0.72 * k + wob(t * 2, i) * 12, y + Math.sin(a) * d * r * 0.62 * k + wob(t * 2, i + 9) * 12, r * (0.25 + rnd(i) * 0.13) * k]; });
  b.alpha(alpha, () => {
    for (const [px, py, q] of puffs) b.flat(P.oval(px, py, q + 6), '#0f0b18');
    for (const [px, py, q] of puffs) {
      const g = ctx.createRadialGradient(px - q * 0.32, py - q * 0.4, q * 0.1, px, py, q); g.addColorStop(0, '#665973'); g.addColorStop(0.45, '#493d55'); g.addColorStop(1, '#352b41');
      b.flat(P.oval(px, py, q), g);
    }
  });
}
let sheet;
// Santa covered with soot: only the goggles print stays clean
function sooty(ctx, t, pose, k) {
  if (k <= 0.01) return santa.draw(ctx, t, pose);
  const m = ctx.getTransform(), q = Math.hypot(m.a, m.b), W = 820, H = 940, w = Math.ceil(W * q), h = Math.ceil(H * q);
  sheet ??= document.createElement('canvas'); if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
  const c = sheet.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.setTransform(q, 0, 0, q, 400 * q, 860 * q); c.lineCap = c.lineJoin = 'round';
  santa.draw(c, t, pose);
  const v = turn(10, -268 + Math.sin(t * 2.2) * 1.6, pose.lean ?? 0), a = (pose.lean ?? 0) * 0.4 + (pose.head ?? 0), l = pose.look ?? { x: 0.3, y: 0 }, sq = pose.squash ?? 0;
  const p = new Path2D(); p.rect(-420, -880, W + 40, H + 40);
  // A clean print where the goggles sat, and the nose
  for (const [x, y, rx, ry] of [[26, -13, 47, 25], [29, 14, 15, 9]]) { const e = turn(x + l.x * 5, y + l.y * 4, a), cx = (v.x + e.x) * (1 + sq * 0.6), cy = ((pose.hipY ?? -224) + v.y + e.y) * (1 - sq); p.moveTo(cx + rx, cy); p.ellipse(cx, cy, rx, ry, 0, 0, TAU); }
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(38, 36, 54, ${0.85 * k})`; c.fill(p, 'evenodd');
  if (k > 0.1) for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(20, 15, 28, ${0.5 * Math.min(1, k * 1.6)})`; const x = -90 + rnd(i) * 190, y = -470 + rnd(i * 3) * 430; if (y < -400) continue; c.beginPath(); c.ellipse(x, y, 16 + rnd(i * 5) * 24, 9 + rnd(i * 7) * 13, rnd(i) * 3, 0, TAU); c.fill(); }
  // Moonlight around the sooty figure keeps it readable in the dark room
  ctx.save(); if (k > 0.2) { ctx.shadowColor = `rgba(160, 186, 255, ${0.85 * k})`; ctx.shadowBlur = 9 * q; } ctx.drawImage(sheet, -400, -860, w / q, h / q); ctx.restore();
}
function hearth(ctx, t, env) {
  const zoom = key(t, [[0, 1.5], [0.5, 1.38, 'out'], [2.05, 1.48], [2.95, 1]]), cam = { x: key(t, [[0, 420], [2.05, 440], [2.95, 540]]), y: key(t, [[0, 1270], [2.05, 1240], [2.95, 960]]) };
  const boom = Math.exp(-t * 7), W = room.WARM;
  ctx.save(); ctx.translate(540 + Math.sin(t * 90) * 16 * boom, 960 + Math.cos(t * 77) * 14 * boom); ctx.scale(zoom, zoom); ctx.translate(-cam.x, -cam.y);
  room.draw(ctx, t + 26, {
    view: 'side', stage: env.stage, name: env.shown, gift: false, fire: 0, lights: 0.75, cat: { eye: 0 },
    actors: (c, b) => {
      const T0 = t + 26, clear = span(t, 1.0, 1.5), shake = t > 2.3 && t < 2.72 ? Math.sin((t - 2.3) / 0.42 * Math.PI) : 0, soot = key(t, [[2.3, 1], [2.68, 0.16, 'out']]);
      const thumb = key(t, [[0.42, 0], [0.62, 1, 'back'], [1.35, 1], [1.7, 0]]), cough = hump(t, 1.92, 2.06) + hump(t, 2.14, 2.28);
      const L = { ...W, rim: '#9fb6ff' };
      // Smoke that still comes from the ashes
      for (let i = 0; i < 6; i++) { const k = (T0 * 0.3 + i / 6) % 1; b.alpha(0.4 * (1 - k) * Math.min(1, k * 5), () => b.flat(P.oval(300 + Math.sin(k * 6 + i) * 26, 1440 - k * 300, 18 + k * 44), '#57495f')); }
      b.ground(438, 1584, 190, 24, 0.5);
      const slow = (t > 1.52 && t < 1.61) || (t > 1.74 && t < 1.83);
      b.glow(440, 1270, 380, '#7f9dff', 0.3);
      const him = (k) => b.at(430, 1580, 0, () => sooty(c, T0, {
        mode: 'stand', visor: 0, light: L, face: slow ? 'chew' : cough > 0.1 ? 'strain' : t > 2.74 ? 'cool' : 'wow', look: { x: t < 2.74 ? -0.1 : 0.7, y: 0.05 }, head: shake * Math.sin(t * 46) * 0.14 + cough * 0.16, lean: shake * Math.sin(t * 46 + 1) * 0.07 + cough * 0.07, squash: cough * 0.05,
        near: { x: mix(-92, -186, thumb), y: mix(-240, -520, thumb) }, handNear: thumb > 0.3 ? 'thumb' : 'fist', angNear: thumb > 0.3 ? -0.05 : undefined,
        far: { x: 122, y: -286 }, angFar: 0.12, handFar: 'hold', farFront: true, holdFar: { under: (g) => g.at(40, 30, 0, () => parcel(g, T0, env.shown, 0.52)) },
      }, k));
      him(soot);
      // Soot from the mouth
      for (const at of [1.95, 2.17]) { const l = t - at; if (l > 0 && l < 0.8) for (let i = 0; i < 6; i++) b.alpha((1 - l / 0.8) * 0.8, () => b.flat(P.oval(490 + l * (80 + i * 26), 1136 - i * 8 - l * 40 * (i % 3), 10 + l * (30 + i * 5)), i % 2 ? '#3c3249' : '#54475f')); }
      // He shakes it off like a dog
      const l = t - 2.32; if (l > 0 && l < 0.8) for (let i = 0; i < 38; i++) { const a = rnd(i) * TAU, v = 200 + rnd(i * 3) * 420; b.alpha(1 - l / 0.8, () => b.flat(P.oval(436 + Math.cos(a) * (60 + v * l), 1300 + Math.sin(a) * (170 + v * l * 0.8) + 260 * l * l, 7 + rnd(i * 5) * 17), i % 3 ? '#2c2438' : '#54475f')); }
      // The big cloud: bursts, stays for the thumb, then thins out and rises
      const grow = span(t, -0.35, 0.3, 'out');
      sootCloud(c, b, T0, grow * (1 + clear * 0.35), 400, 1400 - clear * 190, 470, 1 - clear);
      // The thumb sticks out of the front of the cloud
      if (thumb > 0.03 && clear < 0.9) b.alpha(1 - clear / 0.9, () => {
        b.at(400, 1210 + (1 - thumb) * 260, Math.sin(t * 5) * 0.05, () => {
          const G = '#e9e5e4', g = brush(c, { ...L, rim: '#b9caff' });
          for (let i = 3; i >= 0; i--) g.solid(P.oval(0, 92 + i * 50, 62 + i * 3, 38), i % 2 ? '#c9222b' : '#e4262f', { ink: 7, shade: 1.4 });
          g.solid(P.box(-50, 34, 100, 42, 12), '#9c1424', { ink: 7, inside() { for (let x = -40; x < 48; x += 16) g.line('#6d0d1b', 5, x, 38, x, 72); } });
          g.solid(P.d('M-30 -30 C-40 -70 -34 -128 -8 -134 C18 -138 26 -110 20 -78 C18 -60 22 -44 24 -30 Z'), G, { ink: 7, shade: 1.2 });
          g.solid(P.blob([[-62, -34], [0, -56], [62, -36], [68, 8], [48, 46], [-46, 46], [-68, 8]]), G, { ink: 7, shade: 1.5 });
          for (let i = 0; i < 4; i++) g.solid(P.box(-8, -42 + i * 21, 72, 23, 11), G, { ink: 5.5, shade: 0.5 });
          for (const [x, y, r] of [[-38, 14, 13], [-14, -96, 9], [40, 28, 10]]) g.flat(P.oval(x, y, r, r * 0.7), 'rgba(44, 34, 54, .55)');
        }, 1.15);
        sootCloud(c, b, T0 + 7, 1, 400, 1530, 250);
      });
      if (t < 0.5) sootCloud(c, b, T0 + 3, 1, 440, 1240, 1150 * (1 + t), 1 - span(t, 0.12, 0.5));
    },
  });
  ctx.restore();
}

export default {
  id: 's07', dur: 12,
  cues: [
    { at: 0.05, sfx: 'step', gain: 0.4 }, { at: T.toss + 0.26, sfx: 'whoosh', gain: 0.45 }, { at: T.toss + 0.95, sfx: 'rumble', gain: 0.35, dur: 0.8 },
    { at: T.measure + 0.05, sfx: 'rustle', gain: 0.4 }, { at: T.measure + 0.45, sfx: 'rustle', gain: 0.4 }, { at: T.jump, sfx: 'whoosh', gain: 0.6 },
    { at: T.stuck, sfx: 'thud', gain: 0.8 }, { at: T.stuck + 0.02, sfx: 'squeeze', gain: 0.7, dur: 0.4 }, { at: T.twist, sfx: 'squeeze', gain: 0.95, dur: 0.95 }, { at: T.pop, sfx: 'pop', gain: 1 },
    { at: T.hatFall, sfx: 'whoosh', gain: 0.4 }, { at: 6, sfx: 'rumble', gain: 0.9, dur: 2.9 }, ...HITS.map((h, i) => ({ at: 6 + h, sfx: 'thud', gain: 0.55, pan: i % 2 ? 0.4 : -0.4 })), { at: 8.02, sfx: 'plop', gain: 0.6 },
    { at: 9, sfx: 'soot', gain: 1 }, { at: 9.5, sfx: 'snap', gain: 0.35 }, { at: 10.92, sfx: 'cough', gain: 0.5 }, { at: 11.3, sfx: 'rustle', gain: 0.6 },
  ],
  draw(ctx, t, env) {
    if (t < 6) return rooftop(ctx, t, env);
    if (t < 9) return shaft(ctx, t - 6, env);
    hearth(ctx, t - 9, env);
  },
};
