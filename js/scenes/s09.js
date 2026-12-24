// The escape: tiptoe back, up the chimney, the beanie stays, a hand comes back for it, the sleigh crosses the moon.
import { brush, P, INK, camera, key, span, hump, mix, clamp, rnd, grad } from '../core/draw.js';
import { room } from '../art/room.js';
import { santa } from '../art/santa.js';
import { sleigh } from '../art/sleigh.js';
import { NIGHT } from '../art/sky.js';
import { planted } from '../art/feet.js';
import { soot } from './s08.js';

const FLOOR = 1580;
const RUN = [[0.6, 'near', 1120], [0.9, 'far', 1030], [1.35, 'near', 850], [1.5, 'far', 800], [1.8, 'near', 690], [2.1, 'far', 580], [2.4, 'near', 470], [2.7, 'far', 370], [2.95, 'near', 330]].map(([at, foot, x]) => ({ at, foot, x, swing: 0.27, lift: at === 1.35 ? 190 : at === 1.5 ? 170 : 70 }));

function beanie(b) {
  b.solid(P.tufts([[-62, -96], [-46, -112], [-28, -108], [-22, -90], [-34, -76], [-54, -78]], 0.34), '#f6f3ec', { ink: 5.5 });
  b.solid(P.d('M-58 -14 C-66 -56 -58 -84 -28 -88 C14 -94 62 -74 66 -14 Z'), '#e4262f', { shade: 1.2, inside() { for (const x of [-34, -8, 18, 42]) b.stroke(P.line(x * 1.1, -16, x * 1.2, -48, x * 0.6, -84), '#9c1424', 4.5); } });
  b.solid(P.box(-66, -32, 138, 34, 15), '#f6f3ec', { inside() { for (let x = -54; x < 74; x += 13) b.line('#c5cbe0', 4.5, x, -28, x + 1, -4); } });
}

// Opening of the fireplace and the floor in front of it
function mouth(x) { const p = new Path2D(); p.addPath(P.d('M-138 4 V-290 C-138 -390 138 -390 138 -290 V4 Z'), new DOMMatrix().translate(x, 1500)); p.rect(x - 138, 1496, 420, 150); return p; }

// The arm that comes down from the chimney, the hand at (0, 0)
function arm(b, x, y, top) {
  const p = P.line(x + 10, top, x + 34, (top + y) / 2, x, y - 40);
  b.stroke(p, INK, 84); b.stroke(p, '#9c1424', 72);
  const n = Math.ceil((y - top) / 42);
  for (let i = 0; i <= n; i++) { const k = i / n, q = 1 - k, px = q * q * (x + 10) + 2 * q * k * (x + 34) + k * k * x, py = q * q * top + 2 * q * k * (top + y) / 2 + k * k * (y - 40); b.solid(P.oval(px, py, 39, 25), '#e4262f', { ink: 4, inkColor: '#9c1424', shade: 0.8 }); }
  b.solid(P.box(x - 27, y - 52, 54, 26, 8), '#9c1424', { ink: 5.5 });
  b.solid(P.blob([[x - 26, y - 30], [x - 34, y - 4], [x - 24, y + 22], [x, y + 30], [x + 24, y + 22], [x + 32, y - 4], [x + 24, y - 30]]), '#f6f3ec', { ink: 5.5 });
  for (const q of [-11, 0, 11]) b.line('#c5cbe0', 4.5, x + q, y + 8, x + q, y + 20);
}

export default {
  id: 's09', dur: 10,
  cues: [
    ...RUN.map((s) => ({ at: s.at, sfx: 'step', gain: 0.4, rate: 1.1 })), { at: 3.75, sfx: 'zip' }, { at: 3.85, sfx: 'soot', gain: 0.6 }, { at: 3.9, music: null, fade: 0.8 },
    { at: 4.72, sfx: 'thud', gain: 0.35, rate: 1.4 }, { at: 6.05, sfx: 'rustle', gain: 0.5 }, { at: 6.5, sfx: 'zip', gain: 0.6, rate: 1.25 }, { at: 7.3, sfx: 'farEngine', dur: 2.7, gain: 0.9 }, { at: 8.3, sfx: 'bells', gain: 0.45 },
  ],
  draw(ctx, t, env) {
    const W = room.WARM;
    const f = planted(t, { near: 1262, far: 1215 }, RUN, { tip: 14 });
    const body = key(t, [[0, 1234], [0.3, 1240, 'out'], [2.9, 352, 'lin'], [3.1, 330, 'out']]);
    const over = hump(t, 1.02, 1.55), crouch = key(t, [[2.95, 0], [3.4, 1, 'inOut'], [3.66, 1.25, 'out'], [3.78, 0, 'in']]), fly = span(t, 3.72, 3.98, 'in');
    const cam = { x: key(t, [[0, 1110], [0.4, 1080], [2.9, 560, 'inOut'], [6.7, 540], [7.7, 830, 'inOut'], [10, 850, 'lin']]), y: key(t, [[0, 1080], [3.0, 1090], [4.3, 1240], [6.6, 1240], [7.7, 850, 'inOut']]), zoom: key(t, [[0, 1.12], [3.0, 1.2], [4.3, 1.5], [6.6, 1.5], [7.8, 1.95, 'inOut'], [10, 2.15, 'lin']]), shake: hump(t, 3.75, 4.1) * 9 };
    // Night outside: he crosses the moon
    const outside = (c) => {
      const b = brush(c, NIGHT), w = 330, h = 480;
      c.fillStyle = grad(c, 0, -h, 0, 0, [0, '#0e1a44'], [1, '#4a5fa8']); c.fillRect(-w / 2, -h, w, h);
      for (let i = 0; i < 30; i++) b.flat(P.oval((rnd(i) - 0.5) * w, -h + rnd(i * 5) * h * 0.7, 1.2 + rnd(i * 3) * 1.8), 'rgba(255,255,255,.85)');
      b.glow(52, -330, 210, '#fff1c9', 0.6); b.solid(P.oval(52, -330, 76), '#fff4d6', { ink: 0, shade: 0, rim: 0, inside() { for (const [x, y, r] of [[30, -350, 17], [74, -318, 22], [48, -292, 12]]) b.flat(P.oval(x, y, r), 'rgba(226, 190, 140, .45)'); } });
      b.flat(P.d(`M${-w} 0 V-110 C${-w * 0.3} -190 ${w * 0.1} -80 ${w} -150 V0 Z`), '#8fb1e0');
      for (const [x, y, s] of [[-96, -100, 1], [30, -86, 0.8], [112, -112, 0.7]]) b.at(x, y, 0, () => { b.flat(P.box(-34, -44, 68, 46), '#4a3352'); b.flat(P.poly([[-46, -42], [0, -86], [46, -42]]), '#eaf4ff'); b.flat(P.box(-14, -32, 26, 24, 3), '#ffcf6b'); b.glow(0, -20, 60, '#ffb347', 0.5); }, s);
      b.flat(P.d(`M${-w} 0 V-46 C${-w * 0.2} -80 ${w * 0.3} -30 ${w} -60 V0 Z`), '#dcebff');
      const k = (t - 7.4) / 2.5;
      if (k > 0 && k < 1.1) { c.save(); c.translate(-250 + k * 560, -190 - k * 210 + Math.sin(k * 9) * 5); c.rotate(-0.3); c.scale(0.145, 0.145); sleigh.draw(c, t, { power: 1, deer: 2, light: NIGHT, rider: (q) => santa.draw(q, t, { mode: 'sit', noLegs: true, visor: 1, face: 'grin', near: { x: 96, y: -170 }, far: { x: 170, y: -470 }, handFar: 'open', light: NIGHT }) }); c.restore(); }
    };
    camera(ctx, cam, t, () => room.draw(ctx, t + 26, {
      view: 'side', stage: env.stage, name: env.shown, fire: 0, cat: { happy: 1 }, table: { cookies: 1, milk: 1, crumbs: 1 }, outside, duck: {},
      actors(c, b) {
        const hx = room.SIDE.fireplace;
        b.glow(hx, 1440, 260, '#ff6a2e', 0.35);
        const landed = key(t, [[3.95, 0], [4.72, 1, 'bounce']]), pick = span(t, 5.95, 6.12), up = span(t, 6.35, 6.65, 'in');
        const cap = { x: mix(hx - 20, hx + 62, landed) - up * 120, y: mix(1180, 1592, landed) - pick * 26 - up * 520, a: mix(-0.7, 0.16, landed) + Math.sin(landed * 6) * 0.3 * (1 - landed) };
        if (t < 4.0) {
          const rel = (p) => ({ x: (p.x - body) * -1, y: p.y, a: p.a }), s = Math.sin(t * 10.5);
          const back = t > 3.0 && t < 3.6;
          b.alpha(1 - fly, () => b.ground(body, FLOOR + 4, 150, 22, 0.5));
          c.save();
          if (fly > 0) { c.clip(mouth(hx)); c.translate(hx, 1500 - fly * 1100); c.scale(0.8, 0.86); } else c.translate(body, FLOOR - over * 120 - 16 * clamp(crouch));
          santa.draw(c, t, {
            mode: 'tiptoe', flip: !back, light: W, face: back ? 'joy' : t < 0.5 ? 'wow' : 'sly', look: { x: 0.8, y: 0 }, lean: back ? 0 : 0.26, hipY: -200 + clamp(crouch) * 44, squash: crouch * 0.16 - fly * 0.5 - over * 0.05, head: -0.05,
            footNear: over > 0 ? { x: -30, y: -30, a: 0.5 } : rel(f.near), footFar: over > 0 ? { x: 70, y: -40, a: -0.1 } : rel(f.far),
            near: fly > 0 ? { x: -50, y: -560 } : back ? { x: -20, y: -300 } : { x: 44 + s * 16, y: -322 }, far: fly > 0 ? { x: 80, y: -570 } : back ? { x: 86, y: -470 } : { x: 132 - s * 16, y: -334 }, handNear: fly > 0 ? 'open' : 'pinch', handFar: fly > 0 || back ? 'open' : 'pinch', angNear: fly > 0 ? -1.5 : 0.9, angFar: fly > 0 ? -1.5 : back ? -2.3 : 0.9, farFront: true,
          });
          c.restore();
        }
        if (t > 3.7 && t < 5.6) soot(b, t - 3.72, hx, 1420, 0.95, 34);
        if (t > 3.95 && up < 1) b.at(cap.x, cap.y, cap.a, () => beanie(b));
        // The hand: looks around first, then grabs
        const reach = key(t, [[5.2, 0], [5.6, 0.72, 'out'], [5.75, 0.72], [5.98, 1, 'inOut'], [6.35, 1], [6.65, 0, 'in']]);
        if (reach > 0) { const grope = hump(t, 5.45, 5.9) * Math.sin(t * 22) * 26; c.save(); c.clip(mouth(hx)); arm(b, mix(hx, hx + 56, reach) + grope, mix(1160, 1512, reach), 1060); c.restore(); if (t > 5.98 && up < 1) b.at(cap.x, cap.y, cap.a, () => { b.solid(P.box(-24, -100, 20, 34, 9), '#f6f3ec', { ink: 5 }); b.solid(P.box(0, -102, 20, 34, 9), '#f6f3ec', { ink: 5 }); }); }
      },
    }));
    // Sleepy blue falls over the picture before "your eyes"
    const night = span(t, 9.3, 10, 'in'); if (night > 0) { ctx.fillStyle = `rgba(12, 8, 24, ${night})`; ctx.fillRect(-60, -300, 1200, 2520); }
  },
};
