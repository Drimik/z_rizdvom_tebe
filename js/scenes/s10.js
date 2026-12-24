// "Your eyes": you wake up, push the door and walk to the present with your name.
import { brush, P, INK, camera, key, span, hump, mix, clamp, wob, rnd, fade, grad } from '../core/draw.js';
import { room, wallpaper } from '../art/room.js';
import { handBack } from '../art/hands.js';
import { hintCloud, tapHere } from '../art/hint.js';
import { HINTS } from '../content.js';

const DOOR = { x: 270, y: 360, w: 540, h: 1290 };
const HALL = { x: 9, y: -6, shade: '#0c0a2a', depth: 0.45, rim: '#ffc27a', rx: 4, ry: 0 };

function hall(ctx) {
  const b = brush(ctx, HALL), base = 1650;
  ctx.save();
  const hole = new Path2D(); hole.rect(-700, -900, 2480, 4200); hole.rect(DOOR.x, DOOR.y, DOOR.w, DOOR.h); ctx.clip(hole, 'evenodd');
  wallpaper(b, -700, 1780, -900, base, '#262a5c');
  ctx.fillStyle = grad(ctx, 0, base, 0, 2600, [0, '#3a2a3c'], [1, '#17122a']); ctx.fillRect(-700, base, 2480, 1700);
  for (let i = -12; i <= 12; i++) b.line('#1c1428', 6, 540 + i * 100, base, 540 + i * 420, 3300);
  for (const y of [1720, 1830, 2000, 2250]) b.line('#1c1428', 6, -700, y, 1780, y);
  b.solid(P.poly([[300, base + 10], [780, base + 10], [1150, 3000], [-70, 3000]]), '#6b2440', { ink: 8, rim: 0, inside() { b.line('#e0a860', 12, 330, base, 20, 3000); b.line('#e0a860', 12, 750, base, 1060, 3000); } });
  // Pictures and a little table with a lamp that is off
  for (const [x, y, w, h, c] of [[60, 640, 150, 190, '#d9c08a'], [880, 560, 160, 200, '#8fb8d0'], [900, 840, 120, 150, '#d59ab0']]) { b.solid(P.box(x, y, w, h, 6), '#7a5238', { ink: 7 }); b.solid(P.box(x + 16, y + 16, w - 32, h - 32, 3), dimmed(c), { ink: 4.5, shade: 0.7, rim: 0 }); b.flat(P.d(`M${x + 24} ${y + h - 22} L${x + w * 0.45} ${y + h * 0.5} L${x + w - 24} ${y + h - 22} Z`), 'rgba(30, 24, 70, .5)'); }
  for (const x of [30, 176]) b.bar('#4a3040', 14, x, 1450, x, 1690);
  b.solid(P.box(0, 1420, 210, 34, 8), '#6b4650', { ink: 7 });
  b.solid(P.poly([[70, 1300], [142, 1300], [176, 1390], [36, 1390]], 8), '#b98a78', { ink: 7 }); b.bar('#4a3040', 9, 106, 1394, 106, 1418);
  ctx.restore();
  // Door frame
  for (const [w, c] of [[70, INK], [54, '#a88672'], [16, '#caa78e']]) b.stroke(P.d(`M${DOOR.x - 24} ${base + 6} V${DOOR.y - 24} H${DOOR.x + DOOR.w + 24} V${base + 6}`), c, w);
}
const dimmed = (c) => c;

// Door turned by the angle a around its left edge, away from us
function door(b, a, t) {
  const { ctx } = b;
  const at = (u, v) => { const z = u * DOOR.w * Math.sin(a), s = 1 / (1 + z / 1100); return [DOOR.x + u * DOOR.w * Math.cos(a) * s + z * 0.12, DOOR.y + DOOR.h / 2 + (v - 0.5) * DOOR.h * s]; };
  const quad = (u0, v0, u1, v1) => P.poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
  b.solid(quad(0, 0, 1, 1), grad(ctx, DOOR.x, 0, DOOR.x + DOOR.w, 0, [0, '#7d5a78'], [1, '#5d4268']), { ink: 8, rim: 0 });
  for (const [v0, v1] of [[0.07, 0.42], [0.5, 0.93]]) for (const [u0, u1] of [[0.12, 0.46], [0.54, 0.88]]) { b.solid(quad(u0, v0, u1, v1), '#54395f', { ink: 6, shade: 0.8, rim: 0 }); b.solid(quad(u0 + 0.05, v0 + 0.025, u1 - 0.05, v1 - 0.025), '#6b4c74', { ink: 4.5, shade: 0.8, rim: 0 }); }
  const [kx, ky] = at(0.92, 0.52), c = Math.cos(a);
  b.solid(P.oval(kx, ky, 25 * Math.max(0.35, c), 25), '#ffd257', { ink: 6 });
  // Wreath
  const [wx, wy] = at(0.5, 0.26);
  b.at(wx, wy, Math.sin(t * 1.4) * 0.02 + hump(t, 4.9, 6) * 0.12, () => {
    const ring = []; for (let i = 0; i < 22; i++) { const q = i / 22 * 6.283, r = i % 2 ? 112 : 98; ring.push([Math.cos(q) * r, Math.sin(q) * r]); }
    b.solid(P.tufts(ring, 0.3), '#1f7a50', { ink: 6.5, inside() { for (let i = 0; i < 46; i++) { const q = rnd(i) * 6.28, r = 62 + rnd(i * 3) * 44; b.line(i % 2 ? '#2f9d63' : '#125a40', 6, Math.cos(q) * r, Math.sin(q) * r, Math.cos(q + 0.16) * (r + 12), Math.sin(q + 0.16) * (r + 12)); } } });
    b.solid(P.oval(0, 0, 50), '#54395f', { ink: 6.5, shade: 0, rim: 0 });
    for (let i = 0; i < 7; i++) { const q = i / 7 * 6.28; b.solid(P.oval(Math.cos(q) * 78, Math.sin(q) * 78, 11), i % 2 ? '#ffd257' : '#e4262f', { ink: 4.5 }); }
    b.at(0, 92, 0, () => { for (const k of [-1, 1]) b.solid(P.d(`M0 0 C${k * 16} -34 ${k * 66} -40 ${k * 66} -10 C${k * 66} 18 ${k * 22} 14 0 0 Z`), '#e4262f', { ink: 6 }); b.solid(P.box(-13, -15, 26, 26, 8), '#ff4a44', { ink: 5 }); });
  }, Math.max(0.25, c), 1);
}

export function eyelids(ctx, open) {
  if (open >= 1) return;
  const b = brush(ctx, { depth: 0 });
  for (const s of [-1, 1]) {
    const y = 960 + s * mix(-10, 1420, open), bend = s * mix(60, 420, clamp(open * 2));
    const p = P.d(`M-100 ${960 + s * 2400} V${y - bend} Q540 ${y + bend} 1180 ${y - bend} V${960 + s * 2400} Z`);
    for (const [w, a] of [[150, 0.14], [96, 0.2], [48, 0.3]]) b.stroke(p, `rgba(10, 6, 22, ${a})`, w);
    b.flat(p, '#0c0818');
    b.stroke(P.d(`M-100 ${y - bend} Q540 ${y + bend} 1180 ${y - bend}`), '#2a1830', 12);
    if (s < 0) for (let i = 0; i < 17; i++) { const k = (i + 0.5) / 17, x = -100 + 1280 * k, yy = (y - bend) * ((1 - k) ** 2 + k * k) + (y + bend) * 2 * k * (1 - k); b.stroke(P.line(x, yy - 6, x + (k - 0.5) * 60, yy + 34, x + (k - 0.5) * 150, yy + 62), '#0c0818', 11); }
  }
}

// The room with the present; the same picture for the end of the walk, the pause and the unboxing
export function yourRoom(ctx, T, env, { dolly = 0, gift = true, cat, y = 960, zoom = 1, shake = 0, swing = 0, glow = 0 } = {}) {
  camera(ctx, { x: 540 + wob(T * 0.7, 2) * 5, y: y + wob(T * 0.9, 5) * 5, zoom, shake }, T, () => room.draw(ctx, T, { view: 'eyes', stage: env.stage, name: env.shown, dolly, gift, cat, giftSwing: swing, glow }));
}

const STEPS = [2.6, 3.25, 3.9, 4.5, 6.9, 7.6, 8.3, 9.0, 9.7, 10.4, 11.1];

export default {
  id: 's10', dur: 14,
  cues: [
    { at: 0, music: null, fade: 1.2 }, { at: 1.5, sfx: 'bells', gain: 0.6 }, { at: 1.6, music: 'box', fade: 1.6 },
    ...STEPS.map((at, i) => ({ at, sfx: 'footstep', gain: 0.55, pan: i % 2 ? 0.15 : -0.15 })),
    { at: 4.95, sfx: 'door', gain: 0.9 }, { at: 12.1, sfx: 'bells', gain: 0.8 },
  ],
  draw(ctx, t, env) {
    const walk = (a, z, per) => { const k = clamp((t - a) / (z - a)); return k <= 0 || k >= 1 ? 0 : Math.abs(Math.sin((t - a) / per * Math.PI)) * Math.sin(k * Math.PI) ** 0.4; };
    const bob = walk(2.3, 4.8, 0.65) * 16 + walk(6.5, 11.4, 0.7) * 20, sway = Math.sin(t * 4.5) * (walk(2.3, 4.8, 0.65) + walk(6.5, 11.4, 0.7)) * 8;
    const z = key(t, [[0, 0.8], [2.2, 0.82], [4.7, 1.16, 'inOut'], [6.3, 1.22], [8.1, 3.6, 'in']]);
    const a = key(t, [[4.8, 0], [5.2, 0.12, 'out'], [6.7, 1.36, 'inOut']]);
    const dolly = key(t, [[4.6, -0.6], [6.4, -0.56], [11.6, 0.03, 'inOut'], [12.6, 0, 'inOut']]);
    const b = brush(ctx, HALL);
    const inHall = z < 3.2;
    if (a > 0 || !inHall) {
      ctx.save(); ctx.translate(sway, bob);
      if (inHall) { ctx.beginPath(); const s = z; ctx.rect(540 + (DOOR.x - 540) * s, 1000 + (DOOR.y - 1000) * s, DOOR.w * s, DOOR.h * s); ctx.clip(); }
      yourRoom(ctx, t, env, { dolly, zoom: key(t, [[4.6, 0.84], [9.5, 1, 'inOut']]), glow: hump(t, 11.6, 13.6) * 0.5, swing: hump(t, 12, 13.2) * 0.07 * Math.sin(t * 9) });
      ctx.restore();
    }
    if (inHall) {
      ctx.save(); ctx.translate(540 + sway, 1000 + bob); ctx.scale(z, z); ctx.translate(-540, -1000);
      env.stage.layer(ctx, 's10-hall', -260, -520, 1600, 3040, hall, 0.8);
      if (a < 1.3) door(b, a, t);
      // Warm light leaks around the door and falls on the floor
      const leak = mix(0.55 + 0.1 * wob(t * 3), 1, clamp(a));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (a < 0.05) for (const p of [P.line(DOOR.x + DOOR.w + 2, DOOR.y, DOOR.x + DOOR.w + 2, DOOR.y + DOOR.h), P.line(DOOR.x, DOOR.y + DOOR.h + 2, DOOR.x + DOOR.w, DOOR.y + DOOR.h + 2), P.line(DOOR.x, DOOR.y - 2, DOOR.x + DOOR.w, DOOR.y - 2)]) for (const [w, q] of [[60, 0.1], [26, 0.2], [8, 0.8]]) b.stroke(p, `rgba(255, 196, 110, ${q * leak})`, w);
      ctx.fillStyle = grad(ctx, 0, 1650, 0, 2300, [0, `rgba(255, 180, 90, ${0.36 * leak})`], [1, 'rgba(255, 180, 90, 0)']);
      const wide = 60 + a * 260; ctx.fill(P.poly([[DOOR.x, 1652], [DOOR.x + DOOR.w, 1652], [DOOR.x + DOOR.w + wide, 2350], [DOOR.x - wide, 2350]]));
      ctx.restore();
      ctx.restore();
      // Hand on the door
      const reach = key(t, [[3.9, 0], [4.75, 1, 'out'], [6.0, 1], [6.8, 0, 'in']]);
      if (reach > 0) {
        const push = clamp(a / 1.3), hx = mix(790, 560, push), hy = mix(1010, 1030, push);
        ctx.save(); ctx.translate(mix(1150, hx, reach) + sway * 1.5, mix(2350, hy, reach) + bob * 1.4); ctx.rotate(mix(0.5, -0.16 - push * 0.25, reach)); const s = mix(1.5, 1.16 - push * 0.2, reach); ctx.scale(s, s);
        ctx.translate(0, 130); handBack(ctx, { side: 1, sleeve: 1600, spread: mix(0.05, 0.2, reach), light: { x: 8, y: -10, shade: '#1a1040', depth: 0.42, rim: '#ffc27a', rx: -6, ry: -1 } });
        ctx.restore();
      }
    }
    eyelids(ctx, key(t, [[0.35, 0], [0.85, 0.16, 'out'], [1.1, 0.13], [1.3, 0, 'in'], [1.45, 0], [2.2, 1, 'inOut']]));
  },
};

// The pause at the present: waits for a tap, after 10 seconds the cloud climbs out
export const giftWait = {
  id: 'giftWait', dur: 11,
  cues: [{ at: 10, sfx: 'hint', gain: 0.9 }],
  draw(ctx, t, env) {
    const T = 14 + t, k = clamp((t - 10) / 0.8);
    const nudge = Math.max(0, hump((t + 1.5) % 4, 0, 0.7));
    yourRoom(ctx, T, env, { glow: 0.15 + 0.12 * Math.sin(t * 2), swing: nudge * 0.09 * Math.sin(t * 26), cat: k > 0 ? { eye: clamp((t - 10.6) * 3) * 0.62, look: -0.8 } : {} });
    if (k > 0) { tapHere(ctx, t, 560, 1520, 260); hintCloud(ctx, t, k, HINTS.gift, { x: 556, y: 930, tx: 548, ty: 1240 }); }
  },
};
void fade; void span;
