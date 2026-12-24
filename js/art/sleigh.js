// Santa's steel sleigh: a faceted wedge on neon runners, pulled by hologram reindeer.
// (0, 0) is the floor under the middle, it drives right, about 960 units long and 300 high without the rider.
// draw(ctx, t, { power 0..1, tilt, rider(ctx), deer: how many, sack, light })
import { brush, P, INK, TAU, mix, clamp, dark, lite, fade, grad, wob, rnd, joint } from '../core/draw.js';

const STEEL = '#aebccd', TEAL = '#2fe6d6', HOLO = '#5ff4ff', RED = '#e4262f';

export function sleighDeer(b, t, { phase = 0, lead = false, alpha = 1 } = {}) {
  const { ctx } = b;
  const run = (t * 1.5 + phase) % 1, bob = Math.sin(run * TAU) * 12;
  ctx.save();
  ctx.globalAlpha *= alpha * (rnd(Math.floor(t * 14) + phase * 9) > 0.93 ? 0.55 : 1);
  ctx.translate(0, bob); ctx.rotate(Math.sin(run * TAU + 0.8) * 0.05);
  const body = P.poly([[-96, -152], [-74, -190], [36, -184], [72, -206], [106, -270], [150, -270], [176, -246], [152, -230], [122, -232], [94, -160], [62, -122], [-58, -120]]);
  ctx.fillStyle = grad(ctx, 0, -280, 0, -110, [0, fade(HOLO, 0.34)], [1, fade('#3a7bff', 0.12)]); ctx.fill(body);
  const legs = [[-70, -130, 0.05], [-58, -128, 0.2], [58, -132, 0.52], [66, -140, 0.67]].map(([x, y, q]) => {
    const a = ((run + q) % 1) * TAU, foot = { x: x + Math.cos(a) * 62, y: y + 112 - Math.max(0, Math.sin(a)) * 52 };
    const k = joint({ x, y }, foot, 62, x < 0 ? -1 : 1);
    return P.line(x, y, k.x, k.y, foot.x, foot.y);
  });
  const wires = [P.d('M-96 -152 L-20 -187 L-10 -121 L-58 -120 L-74 -190 M-20 -187 L62 -122 L36 -184 L94 -160 L72 -206 L122 -232 L106 -270 L152 -230 M150 -270 L122 -232 M-96 -152 L-112 -176')];
  const antler = P.d('M112 -272 C104 -306 84 -318 66 -352 M100 -300 L122 -334 M86 -322 L58 -326 M132 -272 C132 -304 122 -326 126 -360 M130 -308 L152 -336');
  ctx.globalCompositeOperation = 'lighter';
  for (const [p, w] of [[body, 5], [antler, 6], ...legs.map((l) => [l, 7])]) { b.stroke(p, fade(HOLO, 0.16), w * 3.6); b.stroke(p, fade(HOLO, 0.95), w * 0.8); }
  for (const p of wires) b.stroke(p, fade(HOLO, 0.42), 2.4);
  b.flat(P.oval(140, -252, 5, 6), '#ffffff');
  if (lead) { b.glow(178, -246, 60, '#ff4a3d', 0.9); b.flat(P.oval(177, -247, 11, 11), '#ff6a5a'); }
  ctx.restore();
}

function sack(b, t) {
  const { ctx } = b;
  const s = wob(t, 4) * 3;
  // Boxes that stick out of the sack
  b.at(-330, -330, -0.16, () => { b.solid(P.box(-46, -60, 92, 80, 6), '#35a96b', { ink: 6 }); b.solid(P.box(-9, -60, 18, 80), '#ffd257', { ink: 4 }); b.solid(P.box(-52, -72, 104, 24, 5), '#2c9460', { ink: 6 }); });
  b.at(-404, -318, 0.22, () => { b.solid(P.box(-36, -50, 72, 70, 6), '#7a5cff', { ink: 6 }); b.line('#ffffff', 8, 0, -46, 0, 16); });
  b.at(-262, -322, 0.26, () => { b.stroke(P.d('M0 20 V-70 C0 -100 44 -100 42 -66'), INK, 26); b.stroke(P.d('M0 20 V-70 C0 -100 44 -100 42 -66'), '#ffffff', 14); ctx.setLineDash([12, 16]); ctx.lineCap = 'butt'; b.stroke(P.d('M0 20 V-70 C0 -100 44 -100 42 -66'), RED, 14); ctx.setLineDash([]); ctx.lineCap = 'round'; });
  b.solid(P.d(`M-446 -220 C-476 -290 ${-452 + s} -330 -414 -334 C-380 -350 -300 -350 -262 -330 C${-206 + s} -318 -190 -268 -206 -220 Z`), RED, {
    shade: 2,
    inside() {
      for (const [x, y, u, v] of [[-420, -320, -432, -250], [-372, -330, -374, -240], [-310, -332, -300, -250], [-256, -318, -238, -250]]) b.stroke(P.line(x, y, (x + u) / 2 + 10, (y + v) / 2, u, v), '#8f1322', 5);
      b.stroke(P.line(-440, -276, -330, -254, -212, -280), fade('#ffffff', 0.22), 12);
    },
  });
  b.solid(P.tufts([[-430, -338], [-392, -354], [-340, -358], [-290, -354], [-250, -336], [-268, -316], [-320, -326], [-380, -326], [-420, -314]], 0.22), '#f6f3ec', { ink: 5 });
}

function flames(b, t, power) {
  if (power <= 0.01) return;
  const { ctx } = b;
  for (const y of [-196, -132]) {
    const l = (130 + 60 * Math.sin(t * 31 + y) + 34 * Math.sin(t * 53)) * power;
    b.glow(-520, y, 210 * power, TEAL, 0.5 * power);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [k, w, c] of [[1.5, 26, fade('#2a7bff', 0.5)], [1.1, 20, fade(TEAL, 0.75)], [0.6, 11, 'rgba(255,255,255,.95)']]) {
      const e = -486 - l * k;
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-486, y - w); ctx.quadraticCurveTo(-520 - l * 0.4, y - w * 1.2, e, y + Math.sin(t * 40) * 4); ctx.quadraticCurveTo(-520 - l * 0.4, y + w * 1.2, -486, y + w); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

function runner(b, power, far) {
  const path = P.d('M-440 -18 L392 -18 C474 -18 520 -58 512 -116 C506 -150 462 -148 462 -116');
  const { ctx } = b;
  ctx.save();
  if (far) ctx.translate(34, -20);
  for (const [x, u] of [[-352, -390], [-262, -236], [250, 226], [330, 366]]) b.bar(far ? '#465066' : '#6d7a92', 14, x, -108, u, -26);
  b.stroke(path, INK, 32); b.stroke(path, far ? '#38435a' : '#55627c', 20);
  b.stroke(P.d('M-440 -24 L392 -24 C470 -24 512 -60 505 -116'), fade('#ffffff', far ? 0.12 : 0.4), 4);
  b.neon(P.d('M-436 -11 L394 -11 C480 -11 529 -56 520 -116'), TEAL, far ? 5 : 8, mix(0.35, 1, power));
  ctx.restore();
}

function bodywork(b, t, power) {
  const { ctx } = b;
  const hull = P.poly([[-436, -92], [-484, -236], [-184, -250], [-150, -214], [112, -214], [152, -262], [496, -152], [470, -92]], 7);
  b.solid(hull, grad(ctx, 0, -262, 0, -92, [0, '#e4edf6'], [0.42, STEEL], [0.46, '#7f8ea6'], [1, '#56637c']), {
    ink: 8, shade: 0, rim: 1,
    inside() {
      // Sharp facets
      b.flat(P.poly([[152, -262], [496, -152], [150, -176]]), '#f1f7fc');
      b.flat(P.poly([[496, -152], [150, -176], [470, -92]]), '#8d9cb4');
      b.flat(P.poly([[-484, -236], [-184, -250], [-150, -214], [-160, -180], [-478, -196]]), '#d3dfea');
      b.flat(P.poly([[-478, -196], [-160, -180], [150, -176], [470, -92], [-436, -92]]), 'rgba(50, 62, 92, .28)');
      // Brushed steel
      for (let i = 0; i < 34; i++) { const y = -258 + i * 5; b.line(fade('#ffffff', 0.05 + rnd(i) * 0.1), 2, -470 + rnd(i * 3) * 300, y, 60 + rnd(i * 5) * 380, y); }
      // Running reflection of the sky
      const s = ((t * 0.22) % 1) * 1500 - 740;
      ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.fill(P.poly([[s, -280], [s + 70, -280], [s - 20, -80], [s - 90, -80]]));
    },
  });
  // Panel gaps
  for (const l of [[-160, -180, -182, -94], [150, -176, 166, -94], [-160, -180, 150, -176]]) b.line(INK, 4.5, ...l);
  b.stroke(P.line(-478, -196, -160, -180), INK, 4.5);
  b.line(fade('#ffffff', 0.8), 3, 160, -256, 482, -154);
  // Angular arches
  for (const x of [-302, 296]) {
    b.solid(P.poly([[x - 92, -88], [x - 58, -146], [x + 54, -146], [x + 92, -88]], 6), '#1f2636', { ink: 7, shade: 0 });
    b.line('#46536d', 5, x - 50, -138, x + 46, -138);
  }
  // Door: handle light and side stripe of light
  b.neon(P.line(-148, -196, 138, -192), TEAL, 5, mix(0.5, 1, power));
  b.solid(P.box(-118, -164, 56, 13, 5), '#39445c', { ink: 4, shade: 0 });
  // Number plate with the flag stripe
  b.at(20, -134, 0, () => {
    b.solid(P.box(-92, -23, 184, 46, 8), '#ffffff', { ink: 5, shade: 0.4, inside() { b.flat(P.box(-92, -23, 24, 24), '#1f6fd6'); b.flat(P.box(-92, 0, 24, 24), '#ffd400'); } });
    ctx.save(); ctx.font = '800 31px "Arial Narrow", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText('HO HO HO', 13, 2, 146); ctx.restore();
  });
  // Star crack from "the unbreakable glass" show, covered by a plaster
  // Tail light and nozzles
  for (const y of [-196, -132]) b.solid(P.poly([[-492, y - 25], [-452, y - 18], [-452, y + 18], [-492, y + 25]], 4), '#3a4560', { ink: 6 });
  b.neon(P.line(-470, -228, -452, -170), '#ff3b4d', 7, 1);
  // Wreath on the nose
  b.at(404, -146, 0, () => {
    const ring = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 40 : 34; ring.push([Math.cos(a) * r, Math.sin(a) * r]); }
    b.solid(P.tufts(ring, 0.3), '#2c9a58', { ink: 5.5 }); b.solid(P.oval(0, 0, 14), '#39445c', { ink: 5, shade: 0 });
    for (const [x, y] of [[-22, -14], [20, -18], [24, 12], [-18, 20]]) b.solid(P.oval(x, y, 6), RED, { ink: 3, shade: 0 });
    b.at(0, 30, 0, () => { b.solid(P.blob([[0, 0], [-26, -16], [-32, 8], [-24, 18]]), RED, { ink: 4.5 }); b.solid(P.blob([[0, 0], [26, -16], [32, 8], [24, 18]]), RED, { ink: 4.5 }); b.solid(P.oval(0, 2, 8), '#ff5a4e', { ink: 4 }); });
  });
}

function glass(b, t) {
  const { ctx } = b;
  const pane = P.poly([[150, -254], [34, -474], [10, -470], [84, -232]], 5);
  ctx.save(); ctx.globalAlpha *= 0.42; b.flat(pane, '#8fe6ff'); ctx.restore();
  ctx.save(); ctx.clip(pane); ctx.fillStyle = 'rgba(255,255,255,.5)'; const s = ((t * 0.3) % 2) * 260 - 140; ctx.fill(P.poly([[s, -500], [s + 26, -500], [s + 90, -210], [s + 54, -210]])); ctx.restore();
  // Star crack in "unbreakable" glass and a plaster on it
  b.stroke(P.d('M78 -352 l-16 -22 M78 -352 l22 -8 M78 -352 l-20 12 M78 -352 l12 22 M78 -352 l4 -26'), 'rgba(255,255,255,.95)', 3);
  b.bar('#5d6a83', 12, 152, -258, 30, -480);
  b.stroke(pane, INK, 5);
}

// Front beam, drawn over everything in front of the sleigh
export function beam(b, power, length = 700) {
  const { ctx } = b;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = grad(ctx, 480, 0, 480 + length, 0, [0, fade('#e8fbff', 0.42 * power)], [1, fade('#9fe9ff', 0)]);
  ctx.fill(P.poly([[478, -156], [480 + length, -300], [480 + length, 120], [470, -118]]));
  ctx.restore();
  b.neon(P.line(388, -186, 494, -152, 482, -120), '#eafcff', 9, mix(0.2, 1, power));
  b.glow(490, -146, 150 * power, '#d9f8ff', 0.7 * power);
}

export const sleigh = {
  SEAT: { x: -62, y: -122 },
  draw(ctx, t, { power = 1, tilt = 0, rider, deer = 0, withSack = true, beamOn = true, light } = {}) {
    const b = brush(ctx, light);
    ctx.save();
    ctx.rotate(tilt);
    flames(b, t, clamp((power - 0.35) / 0.65));
    runner(b, power, true);
    // Inside of the cabin
    b.solid(P.poly([[-196, -250], [-170, -392], [-104, -400], [-70, -250], [146, -258], [120, -180], [-190, -180]], 14), '#2a3147', { ink: 7 });
    b.stroke(P.line(-154, -376, -118, -380, -92, -262), '#465270', 8);
    if (rider) { ctx.save(); ctx.translate(sleigh.SEAT.x, sleigh.SEAT.y); rider(ctx); ctx.restore(); }
    // Steering yoke
    b.bar('#39445c', 12, 128, -236, 92, -300); b.bar(TEAL, 8, 74, -318, 106, -284);
    if (withSack) sack(b, t);
    glass(b, t);
    runner(b, power, false);
    bodywork(b, t, power);
    if (beamOn) beam(b, power);
    if (deer) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      b.stroke(P.d(`M470 -150 C540 -120 600 -170 ${700 + (deer - 1) * 300} -186`), fade(HOLO, 0.8), 4);
      ctx.restore();
      for (let i = 0; i < deer; i++) { ctx.save(); ctx.translate(720 + i * 300, -10); sleighDeer(b, t, { phase: i * 0.37, lead: i === deer - 1 }); ctx.restore(); }
    }
    ctx.restore();
  },
};
void clamp; void dark; void lite;
