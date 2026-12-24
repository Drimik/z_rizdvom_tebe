// Packing: quick cuts on the beat of the music. Robot arm, elf drone, Santa gets ready, the present flies into the sack.
import { brush, P, INK, mix, clamp, key, span, hump, camera, grad, wob, rnd, fade } from '../core/draw.js';
import { hq, HQ_LIGHT, SCREEN_R } from '../art/hq.js';
import { santa } from '../art/santa.js';
import { sleigh } from '../art/sleigh.js';
import { gift } from '../art/room.js';
import { burst, glint, whip, puff, shoe, comb, giftBuild, robotArm, drone, headAt } from '../art/guests.js';

const BEAT = 60 / 104, L = HQ_LIGHT;
const SLAM = BEAT * 0.5, WRAP = BEAT * 1.25, RIBBON = BEAT * 2.75, BOW = BEAT * 4, TAG = 2.9, THUMB = 4.5, CATCH = 5.55, STOMP = 6.6, MIRROR = 7.3, VISOR = 8.65, WIDE = 9.7;
const RAIL = 600, G = { x: 330, y: 1600, s: 1.15 };

function hall(ctx, t, env, power = 0.6) { hq(ctx, t, { stage: env.stage, name: env.shown, order: 1, place: SCREEN_R, count: 0.35 + t * 0.03, power }); }

function bench(b, t) {
  const { ctx } = b;
  for (const x of [20, 640, 1060]) b.solid(P.box(x - 26, 1660, 52, 480, 6), '#39477f', { ink: 7 });
  b.solid(P.box(-90, 1596, 1300, 74, 30), '#28325f', { ink: 8, shade: 0.8, inside() { const o = (t * 60) % 74; for (let x = -160; x < 1220; x += 74) b.solid(P.oval(x + o, 1634, 21), '#8496b4', { ink: 5 }); } });
  b.line('#5b6cad', 5, -80, 1600, 1180, 1600);
  b.solid(P.box(-90, 1676, 1300, 40, 4), '#ffffff', { ink: 6, shade: 0.6, inside() { for (let x = -120; x < 1240; x += 58) b.flat(P.poly([[x, 1676], [x + 28, 1676], [x + 8, 1716], [x - 20, 1716]]), '#e4262f'); } });
  void ctx;
}

function packing(ctx, t, env) {
  const wrap = span(t, WRAP - 0.1, WRAP + 0.42, 'inOut'), ribbon = span(t, RIBBON - 0.2, RIBBON, 'in'), bow = key(t, [[BOW - 0.12, 0], [BOW + 0.4, 1, 'elastic']]);
  const boxY = key(t, [[0, 940], [SLAM, G.y, 'in']]), hop = hump(t, BOW - 0.02, BOW + 0.3) * 60;
  const sq = Math.max(0, 0.24 * hump(t, SLAM, SLAM + 0.2)) - 0.06 * hump(t, SLAM + 0.18, SLAM + 0.36) + 0.09 * hump(t, RIBBON - 0.02, RIBBON + 0.22) - 0.1 * hump(t, BOW - 0.02, BOW + 0.24) + 0.1 * hump(t, BOW + 0.28, BOW + 0.45);
  const top = boxY - 262 * G.s;
  const cu = t >= TAG && t < THUMB, th = t >= THUMB;
  const cam = cu ? { x: key(t, [[TAG, 222], [THUMB, 204]]), y: key(t, [[TAG, 1440], [THUMB, 1452]]), zoom: key(t, [[TAG, 2.75], [TAG + 0.3, 3.3, 'out'], [THUMB, 3.5, 'lin']]), rot: key(t, [[TAG, -0.05], [THUMB, 0.02]]) }
    : th ? { x: 372, y: key(t, [[THUMB, 1230], [CATCH, 1200]]), zoom: key(t, [[THUMB, 1.5], [4.95, 1.66, 'back'], [CATCH, 1.7]]) }
      : { x: key(t, [[0, 352], [2.4, 340]]), y: key(t, [[0, 1240], [0.3, 1300, 'out'], [TAG, 1360]]), zoom: key(t, [[0, 1.42], [TAG, 1.6]]), shake: 9 * hump(t, SLAM - 0.04, SLAM + 0.2) };
  let arm = { x: 520, side: 1 };
  if (t < TAG) {
    const wx = key(t, [[SLAM, G.x], [WRAP - 0.1, G.x - 220, 'inOut'], [WRAP + 0.42, G.x + 215, 'inOut'], [RIBBON - 0.2, G.x, 'inOut'], [BOW + 0.1, G.x], [TAG, G.x + 190, 'inOut']]);
    const wy = t < SLAM ? top - 112 : key(t, [[SLAM, G.y - 262 * G.s - 112], [WRAP - 0.1, 1150], [WRAP + 0.42, 1160], [RIBBON - 0.2, 1080, 'inOut'], [RIBBON, 1206, 'in'], [BOW - 0.12, 1186], [BOW + 0.14, 1060, 'back'], [TAG, 1090]]);
    arm = { ...arm, x: key(t, [[0, 470], [WRAP, 400], [WRAP + 0.4, 640], [RIBBON, 480], [TAG, 700]]), tx: wx, ty: wy, grip: key(t, [[SLAM, 0.35], [SLAM + 0.1, 0, 'out'], [WRAP - 0.15, 0], [WRAP, 0.9], [WRAP + 0.42, 0.9], [WRAP + 0.55, 0.2], [RIBBON - 0.2, 1], [BOW - 0.1, 1], [BOW, 0, 'out']]), eye: { x: 0, y: 0.8 } };
  } else {
    const k = key(t, [[THUMB, 0], [THUMB + 0.2, -0.2, 'inOut'], [THUMB + 0.42, 1, 'back']]);
    arm = { ...arm, x: 620, tx: mix(470, 372, clamp(k)), ty: mix(1130, 1090, k), a: mix(1.4, 0, clamp(k)), grip: 0.6, thumb: k > 0.35 ? clamp(0.5 + (k - 0.35)) : 0, joy: t > 5.08 ? 1 : 0, eye: { x: -0.4, y: 0.3 } };
  }
  camera(ctx, cam, t, () => {
    const b = brush(ctx, L);
    hall(ctx, t, env);
    if (cu) { ctx.fillStyle = 'rgba(14, 18, 56, .42)'; ctx.fillRect(-60, -260, 1200, 2500); for (let i = 0; i < 16; i++) puff(ctx, rnd(i * 3) * 560 - 60, 1100 + rnd(i * 5) * 520, 10 + rnd(i) * 26, 0.4 + 0.15 * Math.sin(t * 2 + i), ['#ffcf87', '#2fe6d6', '#ff4fa3'][i % 3]); }
    if (!cu) robotArm(ctx, t, { rail: RAIL, len: 310, light: L, ...arm });
    bench(b, t);
    b.at(G.x, boxY - hop, 0, () => {
      if (t < BOW + 0.42) giftBuild(ctx, t, { wrap, ribbon, bow, light: L });
      else gift(ctx, t, { light: L, name: t >= TAG - 0.02 ? env.shown : '', swing: cu ? 0.55 * Math.exp(-(t - TAG) * 2.1) * Math.cos((t - TAG) * 9) + (t > 3.9 ? 0.04 * Math.sin((t - 3.9) * 7) * Math.exp(-(t - 3.9) * 2) : 0) : 0 });
    }, G.s * (1 + sq * 0.6), G.s * (1 - sq));
    // Claws stay in front of the box while they hold or tie it
    burst(ctx, (t - SLAM) / 0.4, G.x, G.y - 10, { r: 260, n: 12, w: 12, color: '#ffe2ac' });
    for (let i = 0; i < 8; i++) if (t > SLAM && t < 1) puff(ctx, G.x + (i - 3.5) * 62 * (1 + (t - SLAM) * 1.6), G.y - 6 - rnd(i) * 40 * (t - SLAM), 46 + (t - SLAM) * 90, 0.55 * (1 - (t - SLAM) / 0.7), '#cbd6f6');
    burst(ctx, (t - BOW) / 0.45, G.x, G.y - 300, { r: 230, n: 12, w: 11, color: '#ffd257' });
    // Scraps of paper
    for (let i = 0; i < 12; i++) { const s = t - WRAP - i * 0.035; if (s > 0 && s < 1) b.at(G.x - 180 + i * 34 + s * (rnd(i) - 0.5) * 260, 1300 - Math.sin(s * 3) * 130 * rnd(i * 3) + s * s * 420, s * 9 + i, () => b.flat(P.poly([[-12, -7], [11, -9], [8, 9], [-9, 7]]), i % 2 ? '#fff1d8' : '#f0a497')); }
    // Drone brings the tag
    if (t > 2.2 && t < TAG) { const k = span(t, 2.2, TAG, 'out'); b.at(mix(980, G.x - 60, k), mix(900, 1220, k), key(t, [[2.2, -0.35], [TAG, 0.05]]), () => drone(ctx, t, { light: L, look: { x: -1, y: 1 }, hold: () => b.at(0, 12, Math.sin(t * 9) * 0.3, () => { b.line('#ffd257', 5, 0, -14, 0, 8); b.solid(P.box(-80, 6, 160, 72, 10), '#ffffff', { ink: 6 }); }) }), 0.95); }
    if (th) b.at(585 + wob(t, 3) * 10, 1190 + Math.sin(t * 4) * 12, Math.sin((t - THUMB) * 12) * 0.12, () => drone(ctx, t, { light: L, face: 'happy', look: { x: -0.6, y: 0 } }), 0.82);
    if (th) { burst(ctx, (t - THUMB - 0.38) / 0.45, 400, 1010, { r: 190, n: 11, color: '#ffd257', w: 11 }); }
  });
  if (cu) glint(ctx, (t - 3.35) / 0.6, 800, 560, 90);
  whip(ctx, (1 - span(t, 0, 0.22, 'out')) + hump(t, THUMB - 0.06, THUMB + 0.12) * 0.5, { seed: 7 });
}

function catching(ctx, t, env) {
  const c = 6.02, s = t - c, x0 = 500, y0 = 1815, S = 1.18, got = s >= 0;
  const hit = got ? Math.exp(-s * 8) * Math.sin(s * 24) : 0, raise = span(t, CATCH, c, 'back');
  const palm = { x: 156 + hit * 14, y: mix(-300, -500, raise) + hit * 22 };
  const q = { hipY: -224 + hit * 12, lean: mix(0, -0.06, raise), head: mix(0.02, -0.12, raise) + hit * 0.05, face: got ? (s > 0.22 ? 'cool' : 'grin') : 'calm', look: { x: got ? 0.8 : 0.4, y: got ? -0.7 : -1 }, footNear: { x: -40, y: 0 }, footFar: { x: 44, y: -6 }, near: { x: -104, y: -262 }, far: palm, handFar: got ? 'point' : 'open', angFar: -1.35, light: L };
  camera(ctx, { x: key(t, [[CATCH, 470], [STOMP, 520]]), y: 1250, zoom: key(t, [[CATCH, 1.7], [STOMP, 1.86]]), shake: 5 * hump(t, c - 0.02, c + 0.16) }, t, () => {
    const b = brush(ctx, L);
    hall(ctx, t, env);
    ctx.save(); ctx.translate(610, 1640); ctx.scale(0.94, 0.94); sleigh.draw(ctx, t, { power: 0.2, beamOn: false, light: L }); ctx.restore();
    ctx.save(); ctx.translate(x0, y0); ctx.scale(S, S); santa.draw(ctx, t, q); ctx.restore();
    // The sneaker lands on a finger and spins there
    const tip = { x: x0 + (palm.x + 22) * S, y: y0 + (palm.y - 66) * S };
    if (!got) { const k = clamp((t - CATCH) / (c - CATCH)); for (let i = 3; i >= 0; i--) { const q2 = clamp(k - i * 0.05), x = mix(120, tip.x, q2), y = mix(1040, tip.y - 40, q2) - Math.sin(q2 * Math.PI) * 120; ctx.save(); ctx.globalAlpha = i ? 0.16 : 1; b.at(x, y, q2 * 9 - 9, () => shoe(b), 1.1); ctx.restore(); } }
    else { const sp = Math.cos(s * 15); b.at(tip.x, tip.y - 44 - Math.abs(hit) * 20, Math.sin(s * 11) * 0.1, () => shoe(b), 1.1 * (Math.abs(sp) < 0.12 ? 0.12 : sp), 1.1); burst(ctx, s / 0.4, tip.x, tip.y - 40, { r: 150, n: 10, color: '#ffffff' }); }
  });
}

function stomp(ctx, t, env) {
  const hit = 6.93, s = t - hit, k = clamp((t - STOMP) / (hit - STOMP));
  const y = s < 0 ? key(t, [[STOMP, -70], [STOMP + 0.16, -104, 'out'], [hit, 0, 'in']]) : 0;
  camera(ctx, { x: 505, y: 1690, zoom: 3, shake: 9 * hump(t, hit - 0.01, hit + 0.2), rot: -0.03 }, t, () => {
    const b = brush(ctx, L);
    hall(ctx, t, env, 0.6);
    ctx.save(); ctx.translate(480, 1790); ctx.scale(1.18, 1.18); b.ground(0, 0, 170, 26, 0.6);
    if (s > 0) b.glow(0, -6, 330 * mix(1, 0.8, s), '#2fe6d6', 0.95 * Math.exp(-s * 2.2) + 0.25, 90);
    santa.draw(ctx, t, { hipY: -224 + (s > 0 ? Math.sin(s * 22) * Math.exp(-s * 8) * 14 : 0), squash: s > 0 ? 0.1 * hump(s, 0, 0.16) : 0, footNear: { x: -34 + (1 - k) * 34, y, a: s < 0 ? mix(-0.5, 0.05, k) : 0 }, footFar: { x: 62, y: -8 }, light: L });
    ctx.restore();
    burst(ctx, s / 0.42, 470, 1788, { r: 230, n: 14, color: '#9ffcf2', w: 10 });
    for (let i = 0; i < 8; i++) if (s > 0 && s < 0.6) puff(ctx, 470 + (i - 3.5) * 46 * (1 + s * 2.4), 1786 - s * 60 * rnd(i), 30 + s * 60, 0.5 * (1 - s / 0.6), '#bfeef6');
  });
}

// The side of the sleigh works as a mirror
function mirror(ctx, t) {
  const b = brush(ctx, L), s = t - MIRROR, st = (s - 0.12) / 0.33, n = Math.floor(st), f = clamp(st - n), on = st >= 0 && st < 3;
  ctx.fillStyle = grad(ctx, 0, -240, 0, 2160, [0, '#eef4fa'], [0.4, '#aebccd'], [0.43, '#8d9cb4'], [1, '#56637c']); ctx.fillRect(-200, -260, 1480, 2440);
  const zoom = key(t, [[MIRROR, 1], [VISOR, 1.09, 'lin']]);
  camera(ctx, { x: 540, y: 900, zoom }, t, () => {
    ctx.save(); ctx.beginPath(); ctx.rect(-200, -400, 1480, 1830); ctx.clip();
    // Hall in the steel: soft lamps, screen, ring of light
    for (const [x, y, r, c, a] of [[190, 260, 420, '#ffcf87', 0.5], [900, 200, 420, '#ffcf87', 0.42], [860, 760, 330, '#2fe6d6', 0.3], [260, 1300, 460, '#6d7fe0', 0.35]]) puff(ctx, x, y, r, a, c);
    const done = s > 1.12, hx = mix(-52, -58, f), hy = on ? mix(-448, -346, f) : done ? -300 : -470, tug = on ? Math.sin(f * Math.PI) : 0;
    ctx.save(); ctx.globalAlpha = 0.95; ctx.translate(560, 2090); ctx.scale(2.55, 2.55);
    santa.draw(ctx, t, { flip: true, hipY: -224, lean: -0.03, head: tug * 0.1 + (done ? -0.12 * span(s, 1.1, 1.25, 'back') : 0), swing: tug * 5, face: done ? 'sly' : 'calm', look: { x: 0.2, y: done ? 0 : 0.5 }, near: { x: done ? mix(-30, -96, span(s, 1.12, 1.3)) : hx, y: hy }, handNear: 'fist', angNear: done ? 0.4 : 0.1, elbowNear: 1, far: { x: 120, y: -230 }, holdNear: { under: (c) => { c.at(8, 4, 0.12, () => comb(c), 0.86); } }, light: { ...L, depth: 0.3 } });
    ctx.restore();
    if (on) for (let i = 0; i < 5; i++) b.stroke(P.line(470 - i * 26, 1160 + f * 170 + i * 6, 462 - i * 26, 1210 + f * 190 + i * 6), `rgba(255,255,255,${0.7 * (1 - f)})`, 6);
    // Brushed steel over the reflection and slow flare
    for (let i = 0; i < 70; i++) { const y = -240 + i * 24 + rnd(i) * 14; b.line(fade('#ffffff', 0.06 + rnd(i * 3) * 0.16), 2 + rnd(i * 7) * 3, -200 + rnd(i * 5) * 500, y, 600 + rnd(i * 11) * 700, y); }
    ctx.fillStyle = grad(ctx, 0, -200, 0, 1400, [0, 'rgba(225, 236, 248, .5)'], [0.25, 'rgba(225, 236, 248, .02)'], [0.85, 'rgba(120, 140, 176, .04)'], [1, 'rgba(90, 106, 140, .4)']); ctx.fillRect(-200, -400, 1480, 1830);
    const q = -500 + s * 1300; ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill(P.poly([[q, -300], [q + 170, -300], [q - 330, 1430], [q - 500, 1430]]));
    ctx.restore();
    // Edge of the panel, neon strip, number plate: this is the sleigh
    b.line(INK, 14, -200, 1432, 1280, 1432); b.line('#ffffff', 5, -200, 1444, 1280, 1444); b.neon(P.line(-200, 1500, 1280, 1500), '#2fe6d6', 15, 1);
    b.at(620, 1690, 0, () => { b.solid(P.box(-320, -84, 640, 168, 26), '#ffffff', { ink: 12, shade: 0.8, inside() { b.flat(P.box(-320, -84, 86, 84), '#1f6fd6'); b.flat(P.box(-320, 0, 86, 84), '#ffd400'); } }); ctx.font = '800 112px "Arial Narrow", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText('HO HO HO', 44, 6, 500); });
    for (const x of [120, 960]) for (const y of [120, 1330]) { b.solid(P.oval(x, y, 17), '#8d9cb4', { ink: 6 }); b.line(INK, 5, x - 8, y - 8, x + 8, y + 8); }
    glint(ctx, (s - 1.08) / 0.27, 500, 1230, 130);
  });
}

function shades(ctx, t, env) {
  const hit = 9.08, s = t - hit, v = key(t, [[hit, 0], [hit + 0.11, 1, 'in']]);
  const reach = key(t, [[VISOR, 0], [hit - 0.1, 1, 'inOut'], [hit + 0.06, 1], [hit + 0.3, 0, 'inOut']]), jerk = s > 0 ? Math.exp(-s * 9) * Math.sin(s * 28) : 0;
  const q = { hipY: -224, lean: 0.02, head: key(t, [[VISOR, 0.04], [hit - 0.05, 0.1], [hit + 0.1, -0.09, 'out'], [WIDE, -0.05]]) + jerk * 0.06, face: s > 0.02 ? 'cool' : 'sly', look: { x: 0, y: s < 0 ? -0.6 : 0 }, visor: v, swing: jerk * 7, near: { x: mix(-60, -24, reach), y: mix(-250, -566, reach) + (s > 0 ? 24 * hump(s, 0, 0.16) : 0) }, handNear: 'point', angNear: -0.25 + hump(t, hit - 0.12, hit + 0.12) * 0.5, elbowNear: 1, far: { x: 110, y: -230 }, light: L };
  camera(ctx, { x: 440, y: key(t, [[VISOR, 1230], [WIDE, 1215]]), zoom: key(t, [[VISOR, 2.35], [hit, 2.45], [hit + 0.1, 2.85, 'out'], [WIDE, 2.95]]), shake: 5 * hump(t, hit + 0.08, hit + 0.24), rot: key(t, [[VISOR, 0.03], [hit + 0.12, -0.03]]) }, t, () => {
    const b = brush(ctx, L); hall(ctx, t, env);
    ctx.save(); ctx.translate(420, 1815); ctx.scale(1.18, 1.18); santa.draw(ctx, t, q); ctx.restore();
    const h = headAt(t, q); glint(ctx, (s - 0.12) / 0.45, 420 + (h.x + 62) * 1.18, 1815 + (h.y - 24) * 1.18, 58); burst(ctx, (s - 0.09) / 0.36, 420 + (h.x + 26) * 1.18, 1815 + (h.y - 10) * 1.18, { r: 150, n: 14, color: '#ffffff', w: 6 });
  });
}

// SEAT of the sleigh in the hall
export const PARK = { x: 560, y: 1640, s: 0.94 };
function wide(ctx, t, env) {
  const THROW = 10.02, LAND = 10.55, UP = 10.95, SIT = 11.35;
  const cam = { x: key(t, [[WIDE, 560], [10.0, 560], [LAND, 470], [UP, 500], [SIT, 545, 'inOut'], [12, 505, 'inOut']]), y: key(t, [[WIDE, 1230], [LAND, 1300], [SIT, 1330], [12, 1260, 'inOut']]), zoom: key(t, [[WIDE, 1.12], [LAND, 1.25], [SIT, 1.4], [12, 2.1, 'inOut']]), shake: 5 * hump(t, LAND, LAND + 0.2) + 6 * hump(t, SIT, SIT + 0.2) };
  cam.x = clamp(cam.x, -58 + 540 / cam.zoom, 1138 - 540 / cam.zoom);
  camera(ctx, cam, t, () => {
    const b = brush(ctx, L);
    hall(ctx, t, env, 0.6);
    const g = clamp((t - THROW) / (LAND - THROW)), from = { x: 800, y: 1120 }, to = { x: PARK.x - 330 * PARK.s, y: PARK.y - 345 * PARK.s }, air = t >= THROW && t < LAND + 0.12;
    const a = { x: key(t, [[WIDE, 760], [WIDE + 0.2, 850, 'inOut'], [THROW, 760, 'in'], [10.4, 800, 'out'], [11.6, 1400, 'inOut']]), y: key(t, [[WIDE, 1050], [WIDE + 0.2, 1080, 'inOut'], [THROW, 960, 'in'], [10.4, 1000], [11.6, 900, 'inOut']]), a: key(t, [[WIDE, 1.5], [WIDE + 0.2, 1.1, 'inOut'], [THROW, 2.7, 'in'], [10.5, 1.9]]) };
    robotArm(ctx, t, { rail: RAIL, len: 290, light: L, x: key(t, [[10.6, 880], [11.6, 1420, 'inOut']]), tx: a.x, ty: a.y, a: a.a, grip: t < THROW ? 0.35 : 0, side: 1, eye: { x: -1, y: 0.5 }, joy: t > LAND ? 1 : 0 });
    if (t < THROW) b.at(a.x + Math.cos(a.a) * 96, a.y + Math.sin(a.a) * 96, a.a - Math.PI / 2, () => { ctx.translate(0, 142); gift(ctx, t, { light: L, name: env.shown }); }, 0.56);
    // Sleigh dips when the present and Santa land
    const dip = 14 * hump(t, LAND, LAND + 0.3) + 26 * Math.exp(-Math.max(0, t - SIT) * 7) * (t > SIT ? Math.cos((t - SIT) * 20) : 0);
    const seated = t >= SIT - 0.03, S = 1.18, seat = { x: PARK.x + sleigh.SEAT.x * PARK.s, y: PARK.y + sleigh.SEAT.y * PARK.s };
    const rider = (c) => santa.draw(c, t, { mode: 'sit', noLegs: true, visor: 1, face: 'cool', hipY: -96 + dip * 0.7, squash: 0.12 * hump(t, SIT - 0.03, SIT + 0.2), head: 0.05 - 0.12 * hump(t, 11.5, 11.8), near: { x: mix(40, 146, span(t, SIT, SIT + 0.35)), y: mix(-280, -186, span(t, SIT, SIT + 0.35)) }, far: { x: mix(100, 158, span(t, SIT, SIT + 0.35)), y: mix(-300, -196, span(t, SIT, SIT + 0.35)) }, light: L });
    if (air) { const x = mix(from.x, to.x, g), y = mix(from.y, to.y, g) - Math.sin(g * Math.PI) * 330 + 80 * (1 - g) * 0, r = -g * 6.28; b.at(x, y + (t > LAND ? (t - LAND) * 500 : 0), r, () => { ctx.translate(0, 130); gift(ctx, t, { light: L, name: env.shown }); }, mix(0.56, 0.36, g)); }
    ctx.save(); ctx.translate(PARK.x, PARK.y + dip); ctx.scale(PARK.s, PARK.s); b.ground(0, 6, 560, 60, 0.6); sleigh.draw(ctx, t, { power: 0.3, beamOn: false, light: L, rider: seated ? rider : null }); ctx.restore();
    burst(ctx, (t - LAND) / 0.45, to.x, to.y, { r: 170, n: 11, color: '#ffd257', w: 10 });
    if (!seated) {
      const j = clamp((t - UP) / (SIT - UP)), x = mix(570, seat.x, j), y = mix(1815, seat.y + 100, j) - Math.sin(j * Math.PI) * 250, sc = mix(S, PARK.s, j), crouch = key(t, [[10.68, 0], [10.86, 1, 'inOut'], [UP, -0.5, 'in']]), duck = hump(t, 10.12, 10.5);
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); if (j <= 0) b.ground(4, 0, 170, 24, 0.6);
      santa.draw(ctx, t, j > 0 ? { mode: 'jump', visor: 1, light: L, squash: -0.1 * (1 - j), hipY: -230, lean: mix(0.05, -0.2, j), footNear: { x: mix(-30, 110, j), y: mix(-20, -120, j), a: -0.3 }, footFar: { x: mix(40, 160, j), y: mix(-20, -140, j), a: -0.4 }, near: { x: -130, y: -500 }, far: { x: 150, y: -520 } }
        : { visor: 1, light: L, face: duck > 0.1 ? 'grin' : 'cool', hipY: -224 + 66 * duck + 60 * Math.max(0, crouch), lean: duck * 0.12 + Math.max(0, crouch) * 0.16, head: -0.1 * duck, squash: crouch < 0 ? 0.12 * crouch : 0, near: { x: mix(-96, -130, Math.max(0, crouch)), y: mix(-236, -210, crouch > 0 ? crouch : 0) }, far: { x: mix(110, 96, Math.max(0, crouch)), y: -240 }, footNear: { x: -40, y: 0 }, footFar: { x: 44, y: -6 } });
      ctx.restore();
    }
  });
  whip(ctx, hump(t, WIDE - 0.1, WIDE + 0.16) * 0.7, { seed: 3 });
}

export default {
  id: 's02', dur: 12,
  cues: [
    { at: 0, sfx: 'servo', gain: 0.8, pan: -0.2 }, { at: SLAM, sfx: 'thud', gain: 0.7, pan: -0.1 }, { at: WRAP - 0.1, sfx: 'rustle', gain: 0.95 }, { at: RIBBON - 0.25, sfx: 'ribbon', gain: 0.8 }, { at: BOW, sfx: 'pop', gain: 0.6 },
    { at: 2.45, sfx: 'whoosh', gain: 0.45, pan: 0.4 }, { at: TAG + 0.02, sfx: 'snap', gain: 0.6 }, { at: THUMB, sfx: 'servo', gain: 0.8 }, { at: THUMB + 0.38, sfx: 'ding', gain: 0.45 },
    { at: CATCH, sfx: 'whoosh', gain: 0.7, pan: -0.3 }, { at: 6.02, sfx: 'pop', gain: 0.6, pan: 0.2 }, { at: 6.93, sfx: 'thud', gain: 0.8 },
    { at: 7.42, sfx: 'rustle', gain: 0.4 }, { at: 8.4, sfx: 'wink', gain: 0.6 }, { at: 9.17, sfx: 'snap', gain: 1 },
    { at: 9.72, sfx: 'servo', gain: 0.7, pan: 0.4 }, { at: 10.0, sfx: 'whoosh', gain: 0.9 }, { at: 10.55, sfx: 'thud', gain: 0.6, pan: -0.4 }, { at: 10.95, sfx: 'whoosh', gain: 0.6 }, { at: 11.35, sfx: 'thud', gain: 0.75 },
  ],
  draw(ctx, t, env) {
    if (t < CATCH) packing(ctx, t, env); else if (t < STOMP) catching(ctx, t, env); else if (t < MIRROR) stomp(ctx, t, env); else if (t < VISOR) mirror(ctx, t); else if (t < WIDE) shades(ctx, t, env); else wide(ctx, t, env);
  },
};
