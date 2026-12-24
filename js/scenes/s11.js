// Unboxing: the camera comes to the present, the hands untie the ribbon and lift the lid.
// Then the pauses with taps: the box is open, the gift shows itself, the envelope opens.
import { brush, P, key, span, hump, mix, clamp, ease, wob, rnd, fade, label, TAU } from '../core/draw.js';
import { room, gift } from '../art/room.js';
import { grip, pinch } from '../art/hands.js';
import { hintCloud, tapHere } from '../art/hint.js';
import { envelope, paper } from '../art/envelope.js';
import { gifts } from '../art/gifts.js';
import { yourRoom } from './s10.js';
import { GIFTS, HINTS } from '../content.js';

const S = 2.15, BOX = { x: 540, y: 1730 }, LOW = 2090;
const WARM = { ...room.WARM, depth: 0.28 };
const INBOX = { gift: { x: -52, y: -300, s: 0.4 }, envelope: { x: 72, y: -288, a: 0.17, s: 0.58 } };
const since = (env) => 14 + (env.hold ?? 0);

// Blurred warm backdrop: the room, very close and darker
function backdrop(ctx, T, env, k, night = 0.34) {
  yourRoom(ctx, T, env, { dolly: k * 0.86, gift: false, y: 960 + 330 * k });
  if (k > 0) { ctx.save(); ctx.globalAlpha = k * night; ctx.fillStyle = '#140a2c'; ctx.fillRect(-60, -300, 1200, 2520); ctx.restore(); }
}

function rays(ctx, t, x, y, k, color = '#ffe08a', n = 12, len = 1500) {
  if (k <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(t * 0.12);
  const g = ctx.createRadialGradient(0, 0, 60, 0, 0, len); g.addColorStop(0, fade(color, 0.34 * k)); g.addColorStop(0.5, fade(color, 0.1 * k)); g.addColorStop(1, fade(color, 0));
  ctx.fillStyle = g;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, w = 0.1 + 0.05 * Math.sin(t * 0.8 + i * 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - w) * len, Math.sin(a - w) * len); ctx.lineTo(Math.cos(a + w) * len, Math.sin(a + w) * len); ctx.fill(); }
  ctx.restore();
}

function sparks(ctx, t, x, y, k, n = 26) {
  if (k <= 0) return;
  const b = brush(ctx);
  for (let i = 0; i < n; i++) {
    const q = (t * (0.22 + rnd(i) * 0.2) + rnd(i * 3)) % 1, px = x + (rnd(i * 7) - 0.5) * 560 * (0.4 + q), py = y - q * 900, r = (4 + rnd(i * 5) * 8) * Math.sin(q * Math.PI);
    ctx.save(); ctx.globalAlpha = k * Math.sin(q * Math.PI); b.at(px, py, t + i, () => b.flat(P.poly([[0, -r * 2], [r * 0.5, -r * 0.5], [r * 2, 0], [r * 0.5, r * 0.5], [0, r * 2], [-r * 0.5, r * 0.5], [-r * 2, 0], [-r * 0.5, -r * 0.5]]), i % 3 ? '#fff3c4' : '#8ff7ee')); ctx.restore();
  }
}

// What lies in the open box. rise 0..1 comes up; hide the gift when it has flown out
function content(ctx, t, env, { rise = 1, item = true, env: letterIn = true, wiggle = 0, jump = 0, glow = 0 } = {}) {
  const down = (1 - rise) * 190;
  if (letterIn) { const e = INBOX.envelope; ctx.save(); ctx.translate(e.x, e.y + down + Math.sin(t * 1.7 + 1) * 3 - Math.abs(Math.sin(wiggle * 9)) * 14); ctx.rotate(e.a + Math.sin(wiggle * 34) * 0.1 * clamp(wiggle * 3)); ctx.scale(e.s, e.s); envelope(ctx, t, { glow, light: WARM }); ctx.restore(); }
  if (item) { const g = INBOX.gift; ctx.save(); ctx.translate(g.x, g.y + down + Math.sin(t * 2) * 4 - jump * 40); ctx.rotate(-0.06 + Math.sin(t * 1.3) * 0.025); ctx.scale(g.s, g.s); gifts[env.gift].draw(ctx, 0); ctx.restore(); }
}

function box(ctx, t, env, { y = BOX.y, s = S, x = BOX.x, squash = 0, ...o } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (1 + squash * 0.5), s * (1 - squash));
  gift(ctx, t, { name: env.shown, light: WARM, tagSize: 1.12, ...o });
  ctx.restore();
}

export default {
  id: 's11', dur: 10,
  cues: [
    ...[0.2, 0.85, 1.5].map((at) => ({ at, sfx: 'footstep', gain: 0.5 })), { at: 2.75, sfx: 'rustle', gain: 0.8 }, { at: 3.25, sfx: 'rustle', gain: 0.6, rate: 1.2 },
    { at: 4.5, sfx: 'ribbon' }, { at: 6.3, sfx: 'lid' }, { at: 6.5, sfx: 'glow' }, { at: 7.8, sfx: 'bells', gain: 0.8 },
  ],
  draw(ctx, t, env) {
    const T = since(env) + t, b = brush(ctx, WARM);
    const k = span(t, 0, 2.2), step = Math.abs(Math.sin(t / 0.65 * Math.PI)) * hump(t, 0, 2.1) * 14;
    ctx.save(); ctx.translate(0, step);
    backdrop(ctx, T, env, k, mix(0.34, 0.5, span(t, 6.2, 7.4)));
    const shake = hump(t, 2.7, 3.6) * Math.sin(t * 38) * 9, lift = hump(t, 2.6, 3.8) * 26;
    const y = mix(room.GIFT.eyes.y, BOX.y, k) - lift, s = mix(room.GIFT.eyes.s, S, k), x = BOX.x + shake;
    const grab = key(t, [[1.9, 0], [2.6, 1, 'back'], [3.7, 1], [4.1, 0, 'inOut']]);
    // Untie: the bow shrinks after the pull
    const pull = span(t, 4.4, 5.3, 'inOut'), bow = 1 - span(t, 4.65, 5.25, 'in');
    // Lid
    const up = key(t, [[6.05, 0], [6.3, -0.03, 'out'], [7.2, 1, 'in']]);
    const open = up > 0, tilt = up * 0.18;
    const rise = span(t, 7.0, 8.3, 'back');
    const light = span(t, 6.3, 7.4);
    rays(ctx, T, 540, y - 250 * s, light);
    const side = (part) => { for (const q of [-1, 1]) if (grab > 0) { ctx.save(); ctx.translate(x + q * (330 + (1 - grab) * 420), y - 70 + (1 - grab) * 620); ctx.scale(1.12, 1.12); grip(ctx, part, { side: q, light: WARM }); ctx.restore(); } };
    side('back');
    const lidAt = { x: up * 40, y: -Math.max(0, up) * 560 - Math.min(0, up) * 60, a: tilt };
    box(ctx, T, env, { y, s, x, open, glow: 0.35 * (1 - k) + light * 0.3, lid: up < 1 && (open ? null : lidAt), bow, content: (c) => content(c, T, env, { rise }), swing: shake * 0.006 });
    side('front');
    // Pulled ribbon
    if (pull > 0 && t < 6.4) {
      const hx = mix(640, 1010, pull), hy = mix(y - 250 * s, y - 60 * s, pull) + span(t, 5.3, 6.2, 'in') * 900, out = span(t, 5.3, 6.2, 'in') * 500;
      const p = P.d(`M${540 + pull * 40 + out} ${y - 262 * s + pull * 60 + out} C${600 + out} ${y - 320 * s + pull * 190} ${hx - 170} ${hy + 130} ${hx} ${hy}`);
      if (pull > 0.25) { b.stroke(p, '#10151c', 60); b.stroke(p, '#b3121f', 46); ctx.save(); ctx.translate(-5, -7); b.stroke(p, '#e4262f', 32); ctx.restore(); }
    }
    const reach = key(t, [[3.9, 0], [4.4, 1, 'out'], [5.3, 1], [6.1, 0, 'in']]);
    if (reach > 0) { const hx = mix(640, 1010, pull), hy = mix(y - 250 * s, y - 60 * s, pull); ctx.save(); ctx.translate(mix(1250, hx, reach), mix(2300, hy, reach)); ctx.rotate(mix(0.5, -0.32 + pull * 0.2, reach)); ctx.scale(1.15, 1.15); pinch(ctx, { side: 1, light: WARM }); ctx.restore(); }
    // Hands lift the lid
    if (open && up < 1) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); gift(ctx, T, { name: '', light: WARM, lid: lidAt, bow: 0, lidOnly: true }); ctx.restore();
    }
    const hold = key(t, [[5.4, 0], [6.0, 1, 'out'], [7.2, 1], [7.3, 0, 'step']]);
    if (hold > 0) for (const q of [-1, 1]) { ctx.save(); ctx.translate(x + lidAt.x * s + q * (355 + (1 - hold) * 360), y - 228 * s + lidAt.y * s + q * tilt * 330 + (1 - hold) * 900); ctx.scale(1.12, 1.12); for (const part of ['back', 'front']) grip(ctx, part, { side: q, light: WARM, a: 0.35 }); ctx.restore(); }
    sparks(ctx, T, 540, y - 250 * s, light);
    if (light > 0) b.glow(540, y - 240 * s, 760, '#ffe6a0', 0.5 * hump(t, 6.4, 8.6));
    ctx.restore();
  },
};

const hintAt = (t, at = 10) => clamp((t - at) / 0.8);

// The open box waits for a tap on the gift. env.poke: seconds since a tap on the envelope that is too early
export const boxOpen = {
  id: 'boxOpen', dur: 11, cues: [{ at: 10, sfx: 'hint', gain: 0.8 }],
  draw(ctx, t, env) {
    const T = since(env) + 10 + t, k = hintAt(t), y = BOX.y;
    backdrop(ctx, T, env, 1, 0.5); rays(ctx, T, 540, y - 250 * S, 1);
    const hop = Math.max(0, hump((t + 0.4) % 2.6, 0, 0.55)), poke = env.poke != null && env.poke < 0.7 ? 0.7 - env.poke : 0;
    box(ctx, T, env, { open: true, lid: null, glow: 0.3, content: (c) => content(c, T, env, { jump: hop, wiggle: poke }) });
    tapHere(ctx, t, 540 + INBOX.gift.x * S, y + INBOX.gift.y * S, 190);
    sparks(ctx, T, 540, y - 250 * S, 1);
    if (k > 0) hintCloud(ctx, t, k, HINTS.inBox, { x: 560, y: 560, tx: 440, ty: 900, w: 760 });
  },
  // Where a tap belongs: near the envelope it is too early, anywhere else means the gift
  hit(p) { const at = (o) => Math.hypot(p.x - (540 + o.x * S), p.y - (BOX.y + o.y * S)); return p.x > 610 && at(INBOX.envelope) < 220 && at(INBOX.envelope) < at(INBOX.gift) ? 'tapEnvelope' : 'tapGift'; },
};

function wrap(ctx, text, max, font) {
  ctx.save(); ctx.font = font; const lines = ['']; for (const w of text.split(' ')) { const n = lines.length - 1, s = lines[n] ? `${lines[n]} ${w}` : w; if (ctx.measureText(s).width > max && lines[n]) lines.push(w); else lines[n] = s; } ctx.restore(); return lines;
}

// The gift flies out and shows its trick, then the envelope starts to glow
export const reveal = (id) => ({
  id: 'reveal', dur: 6, cues: [{ at: 0, sfx: 'whoosh', gain: 0.7 }, ...(gifts[id].cues ?? []), { at: 6.2, sfx: 'bells', gain: 0.5 }],
  draw(ctx, t, env) {
    const T = since(env) + 30 + t, b = brush(ctx, WARM), info = GIFTS.find((g) => g.id === id);
    const down = span(t, 0.1, 1.1), y = mix(BOX.y, LOW, down), k = span(t, 0, 1.1, 'inOut');
    backdrop(ctx, T, env, 1, mix(0.5, 0.66, down));
    const g = INBOX.gift, gx = mix(540 + g.x * S, 540, k), gy = mix(BOX.y + g.y * S, 700, k) - hump(t, 0, 1.1) * 190 + Math.sin(t * 1.6) * 9 * k, gs = mix(g.s * S, 1.18, span(t, 0.1, 1.2, 'back'));
    rays(ctx, T, gx, gy, 0.7 + 0.5 * k, '#ffe08a', 14, 1300);
    const lit = span(t, 5.8, 6.6), hop = lit * Math.max(0, hump(t % 2.4, 0, 0.5));
    box(ctx, T, env, { y, open: true, lid: null, glow: 0.2, content: (c) => content(c, T, env, { item: false, glow: lit * (0.55 + 0.3 * Math.sin(t * 4)), wiggle: hop * 0.3 }) });
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(Math.sin(k * Math.PI) * -0.5); ctx.scale(gs, gs); gifts[id].draw(ctx, t); ctx.restore();
    // Name and note on a ribbon-like plate
    const q = span(t, 1.0, 1.7, 'back');
    if (q > 0) {
      const lines = wrap(ctx, info.note, 800, '600 46px system-ui, sans-serif'), h = 150 + lines.length * 57;
      b.at(540, 1218, (1 - q) * 0.1, () => {
        b.flat(P.box(-452, -h / 2 + 12, 904, h, 40), 'rgba(10, 4, 30, .45)');
        b.solid(P.box(-452, -h / 2, 904, h, 40), '#fff8ea', { ink: 9, shade: 0.8, rim: 0 });
        label(ctx, info.title, 0, -h / 2 + 68, { size: 82, max: 830, font: 'Caveat, cursive', color: '#b3121f' });
        lines.forEach((l, i) => label(ctx, l, 0, -h / 2 + 144 + i * 56, { size: 46, max: 830, weight: 600, color: '#2a2440' }));
      }, q);
    }
    if (lit > 0) { const e = { x: 540 + INBOX.envelope.x * S, y: LOW + INBOX.envelope.y * S }; tapHere(ctx, t, e.x, e.y, 210 * lit, '#8ff7ee'); }
    const h = hintAt(t, 16); if (h > 0) hintCloud(ctx, t, h, HINTS.envelope, { x: 370, y: 1720, tx: 650, ty: 1560, w: 620 });
  },
});

// The envelope flies up, the seal breaks and the sheet grows until the real letter (js/post.js) covers the screen
export const openEnvelope = {
  id: 'openEnvelope', dur: 3.6,
  cues: [{ at: 0, sfx: 'whoosh', gain: 0.6 }, { at: 1.0, sfx: 'seal' }, { at: 1.5, sfx: 'envelope' }, { at: 2.3, sfx: 'paper' }],
  draw(ctx, t, env) {
    const T = since(env) + 50 + t, k = span(t, 0, 0.9);
    backdrop(ctx, T, env, 1, 0.7);
    box(ctx, T, env, { y: mix(LOW, 2500, k), open: true, lid: null, content: (c) => content(c, T, env, { item: false, env: false }) });
    if (env.reading) { rays(ctx, T, 540, 960, k, '#8ff7ee', 12, 1300); return; }
    const e = INBOX.envelope, x = mix(540 + e.x * S, 540, k), y = mix(LOW + e.y * S, 1010, k) - hump(t, 0, 0.9) * 120 + span(t, 2.6, 3.5, 'in') * 1100, s = mix(e.s * S, 2.7, span(t, 0, 1, 'back'));
    rays(ctx, T, 540, 960, k, '#8ff7ee', 12, 1300);
    ctx.save(); ctx.translate(x, y); ctx.rotate(mix(e.a, 0, k) + hump(t, 0.95, 1.25) * 0.05 * Math.sin(t * 60)); ctx.scale(s, s);
    const out = span(t, 2.1, 2.9), big = span(t, 2.6, 3.5, 'in');
    if (big <= 0) envelope(ctx, T, { crack: span(t, 1.0, 1.5, 'lin'), flap: span(t, 1.45, 2.1), glow: 0.3, light: WARM, letter: (c) => { if (out > 0) { c.save(); c.translate(0, mix(96, 20, out)); paper(c, out * 0.5, { w: 262 }); c.restore(); } } });
    else envelope(ctx, T, { crack: 1, flap: 1, light: WARM, letter: (c) => { c.save(); c.translate(0, 20); paper(c, 0.5, { w: 262 }); c.restore(); } });
    ctx.restore();
    if (big > 0) { ctx.save(); ctx.translate(540, mix(1050, 1840, big)); const w = mix(2.7, 3.75, big); ctx.scale(w, w); paper(ctx, 0.5 + big * 1.1, { w: 262, h: 300 }); ctx.restore(); }
    sparks(ctx, T, 540, 1200, 0.8 * k);
  },
};
void ease; void wob;
