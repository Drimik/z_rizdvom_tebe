// Santa sneaks through the room: a creaking board, a rubber duck, the cat with one eye open, and the cookies.
// The steps land on the pizzicato notes: a beat is 0.6 s, the music rests at 6.0-7.2 and 13.2-14.4.
import { brush, P, INK, camera, key, span, hump, mix, clamp, wob, rnd } from '../core/draw.js';
import { room, gift, cookie } from '../art/room.js';
import { santa } from '../art/santa.js';
import { planted } from '../art/feet.js';

const B = 0.6, FLOOR = 1580;
const GO = [[3, 'near', 555], [4, 'far', 670], [5, 'near', 785], [8, 'far', 880], [10, 'near', 932], [13, 'near', 1050], [14, 'far', 1118], [15, 'near', 1172], [24, 'far', 1270], [25, 'near', 1362], [26, 'far', 1482], [27, 'near', 1436]].map(([n, foot, x]) => ({ at: n * B, foot, x }));
const BACK = [[32, 'near', 1440], [33, 'far', 1340], [34, 'near', 1262], [35, 'far', 1215]].map(([n, foot, x]) => ({ at: n * B, foot, x }));
const TURN = 18.7;

export function soot(b, t, x, y, k, n = 26) {
  for (let i = 0; i < n; i++) { const q = clamp((t - rnd(i) * 0.4) / (0.7 + rnd(i * 3))); if (q <= 0 || q >= 1) continue; const a = rnd(i * 7) * 6.28; b.alpha((1 - q) * k, () => b.flat(P.oval(x + Math.cos(a) * (60 + 190 * q), y + Math.sin(a) * (60 + 110 * q) + q * q * 150, 8 + rnd(i * 5) * 20 * (0.5 + q)), i % 2 ? '#2a2233' : '#3d3348')); }
}

const fish = (b) => b.at(34, -4, 0.2, () => { b.solid(P.d('M-26 0 C-14 -20 14 -20 26 0 C14 20 -14 20 -26 0 Z'), '#ffb03a', { ink: 5 }); b.solid(P.poly([[22, 0], [44, -15], [40, 0], [44, 15]], 3), '#ff8d2e', { ink: 5 }); b.flat(P.oval(-13, -4, 3.5), INK); });

export default {
  id: 's08', dur: 26,
  cues: [
    { at: 0, music: 'sneak', fade: 0.15 }, { at: 0.35, sfx: 'rustle', gain: 0.6 }, { at: 0.95, sfx: 'shh', gain: 0.5 },
    ...GO.filter((s) => ![5, 10].includes(Math.round(s.at / B))).concat(BACK).map((s) => ({ at: s.at, sfx: 'step', gain: 0.4 })),
    { at: 3.0, sfx: 'creak' }, { at: 6.0, sfx: 'duck' }, { at: 7.3, sfx: 'duck', gain: 0.4, rate: 0.72 },
    { at: 9.5, sfx: 'meow', gain: 0.75 }, { at: 10.7, sfx: 'pocket', gain: 0.6 }, { at: 11.45, sfx: 'whoosh', gain: 0.3, rate: 1.5 }, { at: 11.95, sfx: 'crunch', gain: 0.6 }, { at: 12.4, sfx: 'purr', dur: 3 },
    { at: 17.0, sfx: 'putdown' }, { at: 17.7, sfx: 'rustle', gain: 0.5 }, { at: 21.4, sfx: 'paper', gain: 0.4 }, { at: 22.2, sfx: 'crunch', gain: 1 }, { at: 23.7, sfx: 'crunch', gain: 0.35 }, { at: 24.2, sfx: 'crunch', gain: 0.35 }, { at: 25.0, sfx: 'pocket', gain: 0.6 },
  ],
  draw(ctx, t, env) {
    const W = room.WARM, left = t >= TURN, dir = left ? -1 : 1;
    const f = planted(t, { near: 400, far: 462 }, [...GO, ...BACK]);
    const body = key(t, [[0, 431], ...[...GO, ...BACK].reduce((acc, s) => { const st = acc.st; st[s.foot] = s.x; acc.list.push([s.at - 0.42, acc.last], [s.at + 0.06, (st.near + st.far) / 2 + (s.at > TURN ? -4 : 4), 'inOut']); acc.last = (st.near + st.far) / 2 + (s.at > TURN ? -4 : 4); return acc; }, { list: [], st: { near: 400, far: 462 }, last: 431 }).list]);

    // Moments
    const creak = hump(t, 3.0, 3.35), freezeA = t > 3.0 && t < 4.3, duckHit = t > 5.93 && t < 7.35, squash = duckHit ? key(t, [[5.93, 0], [6.02, 1, 'out'], [6.9, 0.92], [7.32, 0, 'inOut']]) : 0;
    const catEye = key(t, [[9.0, 0], [9.35, 0.45, 'out'], [9.6, 0.45], [9.8, 1, 'out'], [11.7, 1], [12.1, 0]]), fed = t > 12.0 && t < 19.6;
    const give = key(t, [[10.6, 0], [11.15, 0.55, 'inOut'], [11.35, 0.35, 'inOut'], [11.5, 1, 'out'], [12.2, 1], [12.8, 0.9], [13.4, 1], [14.2, 0, 'inOut']]);
    const bend = key(t, [[16.0, 0], [16.9, 1, 'inOut'], [17.9, 1], [18.4, 0, 'inOut']]), placed = t >= 17.0;
    const grabC = key(t, [[20.95, 0], [21.45, 1, 'inOut'], [21.6, 1], [22.15, 0, 'inOut']]), bite = t > 22.15, loud = t > 22.2 && t < 23.6;

    let face = 'sly', look = { x: 0.7, y: 0.1 }, head = -0.1;
    if (t < 1.2) { face = t > 0.8 ? 'shh' : 'calm'; look = { x: t > 0.8 ? 0.2 : 0, y: 0 }; head = Math.sin(t * 34) * 0.12 * hump(t, 0.15, 0.75); }
    if (freezeA) { face = 'oops'; look = { x: key(t, [[3.0, 0.2], [3.5, 1]]), y: key(t, [[3.0, 1], [3.5, 0.1]]) }; }
    if (duckHit) { face = t < 6.6 ? 'wow' : 'oops'; look = { x: key(t, [[6.0, 0.1], [6.5, 1]]), y: key(t, [[6.0, 1], [6.5, 0.2]]) }; }
    if (t > 9.05 && t < 14.6) { face = t < 10.5 ? 'oops' : t < 12.1 ? 'shh' : 'grin'; look = { x: 0.8, y: 0.6 }; head = 0.04 + (t > 13.3 ? hump(t, 13.4, 14.1) * 0.2 : 0); }
    if (t > 16 && t < 18.4) { face = t > 17.6 ? 'joy' : 'calm'; look = { x: 0.7, y: 0.9 }; head = 0.12; }
    if (t >= 18.4 && t < TURN) face = 'grin';
    if (left) { face = t < 20.8 ? 'cool' : t < 22.15 ? 'grin' : loud ? (t < 22.45 ? 'chew' : 'oops') : 'chew'; look = { x: loud ? -0.8 : 0.7, y: loud ? 0.1 : 0.5 }; head = -0.03; }

    // Camera: follows him, looks closely at the jokes
    const follow = clamp(body + (left ? -120 : 130), 560, 1820);
    const wide = { x: follow, y: 1080, zoom: 1.12 };
    const shots = [[5.98, 7.25, { x: 985, y: 1385, zoom: 2 }], [9.3, 10.6, { x: 1440, y: 1240, zoom: 1.9 }], [10.6, 13.2, { x: 1330, y: 1200, zoom: 1.42 }], [16.6, 18.4, { x: 1590, y: 1360, zoom: 1.6 }], [22.2, 24.6, { x: 1190, y: 1110, zoom: 1.85 }]];
    let cam = wide;
    for (const [a, z, v] of shots) { const k = span(t, a - 0.12, a + 0.18, 'out') * (1 - span(t, z, z + 0.5)); if (k > 0) cam = { x: mix(cam.x, v.x, k), y: mix(cam.y, v.y, k), zoom: mix(cam.zoom, v.zoom, k) }; }
    // The scene before ends on a calm wide view, start from it
    if (t < 1.1) { const k = span(t, 0, 1.1); cam = { x: mix(540, cam.x, k), y: mix(960, cam.y, k), zoom: mix(1, cam.zoom, k) }; }
    cam.shake = hump(t, 6.0, 6.25) * 7 + creak * 4 + hump(t, 22.2, 22.4) * 6;

    camera(ctx, cam, t, () => room.draw(ctx, t, {
      view: 'side', stage: env.stage, name: env.shown, gift: placed, giftSwing: hump(t, 17.0, 17.9) * 0.12 * Math.sin(t * 16), fire: 0, lights: 1,
      duck: { squash }, cat: { eye: catEye, look: -0.9, happy: fed ? 1 : 0, tail: fed ? 1.6 : 1 }, table: { cookies: t > 25.2 ? 1 : t > 21.5 ? 3 : 4, milk: 1, crumbs: bite ? 1 : 0 },
      actors(c, b) {
        // Embers in the fireplace keep a little warmth
        b.glow(room.SIDE.fireplace, 1440, 260, '#ff6a2e', 0.4 + 0.1 * wob(t * 3));
        if (creak > 0 || freezeA) for (let i = 0; i < 3; i++) b.alpha(1 - clamp((t - 3) / 0.7), () => b.line('#ffe6b0', 6, 760 + i * 30, 1606 + i * 4, 752 + i * 34, 1634 + i * 6));
        const swing = dir * (body - (f.near.x + f.far.x) / 2);
        const rel = (p) => ({ x: (p.x - body) * dir, y: p.y, a: p.a });
        const beat = Math.sin(t / B * Math.PI) ** 2, still = freezeA || duckHit || (t > 9.1 && t < 14.4) || t > 21.2 ? 0 : 1;
        const lean = mix(0.2, 0.62, bend) + (duckHit ? -0.12 : 0) - (freezeA ? 0.08 : 0), hipY = -200 + bend * 34 - beat * 10 * still;
        const stiff = freezeA || (duckHit && t < 6.7) ? Math.sin(t * 40) * 1.6 : 0;
        const carry = { x: mix(176, 250, bend) + (duckHit ? 6 : 0), y: mix(-262, -72, bend) - beat * 8 * still - (duckHit ? 18 : 0) };
        const pose = {
          mode: 'tiptoe', face, look, head, lean, hipY, swing, hipX: stiff, visor: 0, light: W, flip: left, footNear: rel(f.near), footFar: rel(f.far), squash: duckHit ? hump(t, 5.98, 6.3) * -0.07 : 0,
          far: carry, angFar: 0, handFar: 'fist', farFront: true, near: { x: 44, y: carry.y + 6 }, handNear: 'fist', angNear: 0.1,
          holdFar: { under: (q) => { q.ctx.save(); q.ctx.translate(-78, 16); q.ctx.rotate(-0.03 + (duckHit ? 0.05 : 0)); q.ctx.scale(0.68, 0.68); gift(q.ctx, t, { name: env.shown, light: W, tagSize: 1.1, swing: Math.sin(t / B * Math.PI) * 0.05 }); q.ctx.restore(); } },
        };
        if (t > 0.75 && t < 1.5) { const k = hump(t, 0.75, 1.55); pose.near = { x: mix(44, 92, k), y: mix(carry.y, -452, k) }; pose.handNear = 'point'; pose.angNear = -1.35; }
        if (give > 0.01) { pose.near = { x: mix(40, 150, give), y: mix(-240, -318, give) }; pose.handNear = t > 13.1 ? 'thumb' : t > 11.47 ? 'open' : 'pinch'; pose.angNear = t > 13.1 ? -0.1 : mix(0.6, 0.12, give); if (t < 11.47) pose.holdNear = { over: fish }; }
        if (placed) {
          pose.holdFar = undefined; pose.handFar = 'open';
          if (!left) { const fix = hump(t, 17.3, 18.1); pose.far = { x: 226 - fix * 40, y: -120 - fix * 30 + (1 - bend) * -120 }; pose.angFar = 0.6; pose.near = { x: mix(60, 120, bend), y: -190 }; pose.handNear = 'open'; }
          if (t > 18.1 && !left) { pose.far = { x: 130, y: -330 + Math.sin(t * 26) * 14 }; pose.near = { x: 96, y: -318 - Math.sin(t * 26) * 14 }; pose.angFar = 2.6; pose.angNear = -0.4; }
          if (left) {
            const s = Math.sin(t / B * Math.PI);
            pose.near = { x: 40 + s * 10, y: -318 }; pose.far = { x: 128 - s * 10, y: -330 }; pose.handNear = pose.handFar = 'pinch'; pose.angNear = pose.angFar = 0.9; pose.lean = 0.16;
            if (t > 20.9) { pose.lean = 0.08 + grabC * 0.16; pose.near = { x: mix(60, 104, grabC), y: mix(-290, -282, grabC) }; pose.angNear = 0; pose.far = { x: 112, y: -236 }; pose.handFar = 'fist'; pose.angFar = undefined; }
            if (bite) { const nib = hump(t, 23.6, 23.9) + hump(t, 24.1, 24.4); pose.near = { x: 60 - nib * 6, y: -366 - nib * 12 }; pose.angNear = -0.9; }
            if (t > 24.8) { const k = hump(t, 24.8, 25.6); pose.far = { x: mix(112, 176, k), y: mix(-236, -286, k) }; pose.handFar = 'open'; pose.head = -0.05; }
            if (t > 21.45 && t < 24.8) pose.holdNear = { over: (q) => q.at(46, -8, bite ? 0.6 : 0, () => cookie(q, 0, 0, 1.15, bite ? 1 : 0)) };
          }
        }
        b.ground(body, FLOOR + 4, 150, 22, 0.5);
        c.save(); c.translate(body, FLOOR); santa.draw(c, t, pose); c.restore();
        // The treat flies to the cat
        if (t > 11.47 && t < 11.95) { const k = (t - 11.47) / 0.48; b.at(mix(body + 200, 1512, k), mix(1262, 1300, k) - Math.sin(k * Math.PI) * 90, k * 7, () => { b.ctx.translate(-34, 4); fish(b); }); }
        // Rings of the quack
        if (duckHit) for (const q of [0, 0.7]) { const k = clamp((t - (q ? 7.3 : 6.0)) / 0.5); if (k > 0 && k < 1) b.alpha(1 - k, () => { for (const a of [-0.7, -0.3, 0.1]) b.line('#fff3c4', 7, 1030 + Math.cos(a) * (30 + k * 60), 1530 + Math.sin(a) * (30 + k * 60), 1030 + Math.cos(a) * (62 + k * 80), 1530 + Math.sin(a) * (62 + k * 80)); }); }
        if (t < 1.6) { soot(b, t + 0.12, 440, 1180, 1, 44); soot(b, t - 0.3, 440, 1080, 0.8, 18); }
        // Crumbs
        if (bite) for (let i = 0; i < 9; i++) { const q = (t - 22.2 - (i % 3) * 0.75) * 1.5; if (q > 0 && q < 1) b.flat(P.oval(1130 - (rnd(i) - 0.5) * 60, 1180 + q * q * 380, 5), '#c98647'); }
      },
    }));
  },
};
