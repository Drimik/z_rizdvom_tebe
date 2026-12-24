// Flight: autopilot, a goose that cannot believe its eyes, a cookie, and a buzz in the pocket.
import { brush, P, INK, mix, clamp, key, span, hump, camera, snow, wob, rnd, fade, label } from '../core/draw.js';
import { santa } from '../art/santa.js';
import { sleigh } from '../art/sleigh.js';
import { sky, aurora, moon, cloudSea, townLights, wind, NIGHT } from '../art/sky.js';
import { goose, cookie, burst, glint, spline } from '../art/guests.js';
import { veil } from './s03.js';

const AUTO = 1.95, REST = 2.5, COMES = 3.6, HONK = 5.55, OFFER = 6.35, BITE = 7.2, COOL = 8.55, NOD = 9.25, BUZZ = 10.35;
const TILT = -0.09;

// Pose of the pilot; near and far hands in his own units
function pilot(t) {
  const press = hump(t, AUTO - 0.3, AUTO + 0.25), rest = span(t, REST - 0.35, REST + 0.15, 'back'), offer = key(t, [[OFFER - 0.15, 0], [OFFER + 0.3, 1, 'back'], [BITE + 0.35, 1], [BITE + 0.75, 0, 'inOut']]), up = span(t, BUZZ + 0.5, BUZZ + 0.72, 'inOut'), dig = span(t, BUZZ + 0.55, BUZZ + 1.0, 'inOut');
  const swing = Math.sin((t - REST) * 4.6), nod = t > NOD && t < NOD + 0.95 ? Math.sin((t - NOD) / 0.415 * Math.PI * 2) : 0, shock = hump(t, BUZZ, BUZZ + 0.25);
  const wheelN = { x: 146, y: -186 }, wheelF = { x: 158, y: -196 };
  const near = { x: mix(mix(wheelN.x, -134, rest), -52, dig), y: mix(mix(wheelN.y, -384, rest), -152, dig) };
  const far = { x: mix(mix(wheelF.x - press * 34, 104, rest), 166, offer), y: mix(mix(wheelF.y - press * 40, -404, rest), -442, offer) };
  const watching = t > HONK && t < BITE + 0.9;
  return {
    mode: 'sit', light: NIGHT, hipY: -112 - shock * 14, lean: mix(-0.08, -0.17, rest) + 0.1 * offer + 0.12 * dig,
    head: mix(0.04, -0.06, rest) + nod * 0.08 + (watching ? -0.04 : 0) + dig * 0.2 - shock * 0.08,
    face: t > BUZZ ? 'calm' : watching ? (t > OFFER ? 'grin' : 'calm') : 'cool', visor: 1 - up, look: { x: mix(0.2, -0.9, dig), y: mix(0, 1.1, dig) },
    near, handNear: 'fist', angNear: mix(mix(0.1, -0.25, clamp(rest)), 1.5, dig), elbowNear: rest > 0.35 && dig < 0.5 ? -1 : 1,
    far, handFar: offer > 0.5 ? 'pinch' : press > 0.4 ? 'point' : rest > 0.5 ? 'open' : 'fist', angFar: offer > 0.3 ? -0.4 : rest > 0.5 ? -2.9 : 0.1, elbowFar: 1, farFront: offer > 0.3,
    holdFar: offer > 0.4 && t < BITE + 0.02 ? { over: (b) => b.at(50, 0, 0, () => cookie(b), 1) } : undefined,
    footNear: { x: 60, y: -40 }, footFar: { x: mix(120, 132, rest) + swing * 5 * rest, y: mix(-10, -152, rest) - swing * 6 * rest, a: mix(0, -0.75, rest) + swing * 0.2 * rest }, noLegs: false,
  };
}

function guest(t) {
  // Glides in from behind, hangs over the nose of the sleigh
  const p = spline(t, [[COMES, -1050, -760], [COMES + 0.5, -420, -800], [COMES + 1.1, 230, -640], [COMES + 1.5, 330, -545], [OFFER, 322, -552], [BITE - 0.3, 268, -500], [BITE + 0.1, 262, -492], [BITE + 0.8, 330, -552], [10.5, 338, -560], [11.1, 520, -640], [12, 1500, -900]]);
  const lunge = hump(t, BITE - 0.22, BITE + 0.16), g = { x: p.x - lunge * 14, y: p.y + wob(t * 1.4, 4) * 13 + lunge * 16 };
  // Looks at the deer, at us, at the deer again, at Santa
  const turnTo = key(t, [[4.75, 1], [4.87, 0, 'inOut'], [5.12, 0], [5.24, 1, 'inOut'], [5.36, 1], [5.48, -1, 'inOut'], [BITE + 0.55, -1], [BITE + 0.7, 0, 'inOut'], [COOL + 0.05, 0], [COOL + 0.2, 1, 'inOut'], [NOD + 1, 1]]);
  const chew = t > BITE && t < BITE + 0.95;
  return { ...g, o: {
    light: NIGHT, turnTo, beak: Math.max(key(t, [[HONK - 0.08, 0], [HONK, 1, 'out'], [HONK + 0.3, 0.9], [HONK + 0.42, 0]]), lunge, chew ? 0.35 * Math.abs(Math.sin(t * 17)) : 0),
    eye: t < 4.7 ? 'normal' : t < OFFER + 0.2 ? 'wide' : t < BITE ? 'wide' : t < COOL - 0.25 ? 'joy' : 'half', pupil: { x: turnTo < -0.5 ? 0.8 : turnTo > 0.5 ? 0.8 : 0, y: t > OFFER && t < BITE ? 0.8 : 0.1 },
    neck: 0.9 * hump(t, HONK - 0.12, HONK + 0.45) + 0.5 * hump(t, 5.2, 5.5), bend: key(t, [[OFFER, 0], [BITE - 0.3, 0.6, 'inOut'], [BITE, 1, 'in'], [BITE + 0.5, 0.1, 'inOut'], [BITE + 0.8, 0]]), glide: key(t, [[OFFER, 0], [OFFER + 0.3, 1, 'inOut'], [BITE + 0.5, 1], [BITE + 0.8, 0, 'inOut']]), puffed: span(t, COOL + 0.1, COOL + 0.6, 'back'),
    glasses: key(t, [[COOL, 0], [COOL + 0.05, 0.05], [COOL + 0.34, 1, 'bounce']]), wing: key(t, [[COOL - 0.4, 0], [COOL - 0.1, 1, 'inOut'], [COOL + 0.36, 1], [COOL + 0.62, 0, 'inOut']]), hx: key(t, [[COOL - 0.2, 40], [COOL + 0.05, 96], [COOL + 0.36, 104]]), hy: key(t, [[COOL - 0.2, 20], [COOL + 0.05, -150], [COOL + 0.36, -176]]),
  }, nod: t > NOD && t < NOD + 0.95 ? Math.sin((t - NOD) / 0.415 * Math.PI * 2) : 0, chew };
}

export default {
  id: 's04', dur: 12,
  cues: [
    { at: 0.05, sfx: 'whoosh', gain: 0.6 }, { at: 0.2, sfx: 'wind', gain: 0.45 }, { at: AUTO, sfx: 'autopilot', gain: 0.8 }, { at: COMES + 0.2, sfx: 'flyby', gain: 0.45, pan: -0.4 }, { at: HONK, sfx: 'honk', gain: 1, pan: 0.35 },
    { at: OFFER, sfx: 'pop', gain: 0.35 }, { at: BITE, sfx: 'crunch', gain: 0.7, pan: 0.3 }, { at: COOL + 0.16, sfx: 'snap', gain: 0.7, pan: 0.3 }, { at: NOD + 0.05, sfx: 'wink', gain: 0.4 }, { at: BUZZ, sfx: 'hint', gain: 0.6, pan: -0.2 }, { at: BUZZ + 0.75, sfx: 'pocket', gain: 0.5, pan: -0.2 },
  ],
  draw(ctx, t, env) {
    const b = brush(ctx, NIGHT);
    // The plan is: wide, cabin with the glass, two friends, the pocket
    const cam = {
      x: key(t, [[0, 540], [1.1, 540], [1.75, 432, 'inOut'], [3.3, 440], [4.3, 545, 'inOut'], [HONK - 0.1, 550], [HONK, 560, 'out'], [9.0, 550], [BUZZ - 0.1, 540], [11.1, 398, 'inOut'], [12, 384]]),
      y: key(t, [[0, 960], [1.1, 940], [1.75, 925, 'inOut'], [3.3, 915], [4.3, 865, 'inOut'], [9.0, 850], [BUZZ - 0.1, 860], [11.1, 985, 'inOut'], [12, 1030]]),
      zoom: key(t, [[0, 0.94], [1.1, 1.06], [1.75, 2.15, 'inOut'], [2.4, 2.2], [3.3, 1.95], [4.3, 1.5, 'inOut'], [HONK - 0.1, 1.55], [HONK + 0.05, 1.68, 'out'], [OFFER, 1.6], [BUZZ - 0.1, 1.66], [11.1, 2.3, 'inOut'], [12, 2.75, 'lin']]),
      rot: key(t, [[0, 0.03], [1.5, 0], [4, -0.02], [BUZZ, 0.02], [12, 0]]), shake: 5 * hump(t, HONK, HONK + 0.3),
    };
    const far = (k) => ({ x: 540 + (cam.x - 540) * k, y: 960 + (cam.y - 960) * k, zoom: Math.max(1, 1 + (cam.zoom - 1) * k), rot: cam.rot * 0.6 });
    camera(ctx, far(0.12), t, () => { sky(ctx, t, { horizon: 1560 }); aurora(ctx, t, { y: 330, alpha: 1 }); moon(ctx, t, { x: 730, y: 620, r: 300 }); });
    camera(ctx, far(0.2), t, () => { townLights(ctx, t, { y: 1560, h: 330, drift: t * 60 }); cloudSea(ctx, t, { y: 1430, stage: env.stage, rows: 3 }); });
    const q = pilot(t), g = guest(t);
    camera(ctx, cam, t, () => {
      const enter = key(t, [[0, -260], [1.0, 0, 'out']]);
      ctx.save(); ctx.translate(430 + enter + wob(t * 0.8, 6) * 8, 1190 + wob(t, 1) * 14 - enter * 0.1); ctx.rotate(TILT + wob(t, 3) * 0.012); ctx.scale(0.72, 0.72);
      sleigh.draw(ctx, t, { power: 1, deer: 2, light: NIGHT, rider: (c) => {
        santa.draw(c, t, q);
      } });
      // Word on the windshield, written along the glass
      const on = clamp(key(t, [[AUTO, 0], [AUTO + 0.12, 1]]) - span(t, 9.6, 10.1)), blink = t < AUTO + 1 ? 0.6 + 0.4 * Math.cos((t - AUTO) * Math.PI * 4) : 0.85;
      if (on > 0) {
        b.at(82, -356, 1.085, () => { ctx.save(); ctx.transform(1, 0, -0.18, 1, 0, 0); b.alpha(on * blink, () => { b.glow(0, 0, 130, '#2fe6d6', 0.5); label(ctx, 'АВТОПІЛОТ', 0, 2, { size: 37, max: 196, color: '#eafffb', weight: 900 }); }); ctx.restore(); });
        // The same word as a hologram over the hood while the camera is close
        const big = key(t, [[AUTO + 0.05, 0], [AUTO + 0.3, 1, 'back'], [3.3, 1], [3.6, 0]]);
        if (big > 0) b.at(196, -540, -TILT, () => b.alpha(clamp(big), () => { b.solid(P.box(-172, -42, 344, 84, 20), 'rgba(10, 44, 74, .82)', { ink: 0, shade: 0, rim: 0 }); b.neon(P.box(-172, -42, 344, 84, 20), '#2fe6d6', 5, 1); label(ctx, 'АВТОПІЛОТ', 18, 3, { size: 46, max: 270, color: '#eafffb', weight: 800 }); b.stroke(P.oval(-142, 0, 13), '#2fe6d6', 5); const a = t * 3; b.line('#ffffff', 5, -142, 0, -142 + Math.cos(a) * 10, Math.sin(a) * 10); b.glow(0, 0, 230, '#2fe6d6', 0.3, 90); }), big, big);
      }
      // The goose
      if (t > COMES) {
        b.at(g.x, g.y, -TILT * 0.4 + g.nod * 0.05 + 0.03 * wob(t, 9), () => goose(ctx, t, g.o), 1.02);
        const cx = g.x - 30, cy = g.y - 130; if (t > BITE && t < BITE + 1) for (let i = 0; i < 12; i++) { const s = (t - BITE - (i % 4) * 0.12); if (s > 0 && s < 0.6) b.flat(P.oval(cx + (rnd(i) - 0.7) * 260 * s, cy - rnd(i * 3) * 160 * s + 620 * s * s, 5 * (1 - s)), '#d9964a'); }
        glint(ctx, (t - COOL - 0.42) / 0.45, g.x + 150, g.y - 190, 46); burst(ctx, (t - HONK) / 0.4, g.x + 40, g.y - 160, { r: 150, n: 9, color: '#ffffff', w: 8, turnBy: 0.3 });
        // «ґа?»
        const say = key(t, [[HONK - 0.02, 0], [HONK + 0.16, 1, 'back'], [HONK + 0.72, 1], [HONK + 0.86, 0, 'in']]);
        if (say > 0) b.at(g.x - 70, g.y - 268, -TILT - 0.08, () => { b.solid(P.d('M-104 -58 C-104 -96 104 -96 104 -58 V18 C104 48 60 52 44 52 L64 96 L4 53 C-60 54 -104 48 -104 18 Z'), '#ffffff', { ink: 7, shade: 0.7, rim: 0 }); label(ctx, 'ґа?', 0, -16, { size: 104, font: 'Caveat, cursive', color: INK }); }, Math.max(0.01, say));
      }
      // Buzz: the pocket jumps and draws little waves
      const bz = t - BUZZ; if (bz > 0 && bz < 1.6) {
        const live = Math.sin(bz * 9) > -0.3 ? 1 : 0.2, px = -62 - 52, py = -122 - 132;
        b.glow(px, py, 90, '#8fe6ff', 0.75 * live);
        for (const k of [-1, 1]) for (let i = 0; i < 2; i++) { const r = 34 + i * 20 + Math.sin(t * 60) * 3; b.stroke(P.d(`M${px + k * r} ${py - 18 - i * 6} q${k * 13} ${18 + i * 6} 0 ${36 + i * 12}`), fade('#ffffff', live), 7); }
      }
      ctx.restore();
    });
    wind(ctx, t, { angle: TILT, alpha: 0.35 }); snow(ctx, t, { n: 24, depth: 0.9, wind: -900, speed: 0.8, alpha: 0.6 });
    veil(ctx, t, 1 - span(t, 0.02, 0.9, 'inOut'));
  },
};
