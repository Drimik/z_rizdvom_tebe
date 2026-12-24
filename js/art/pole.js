// The headquarters from outside: ice, mountains, the hangar with an arched window, a neon sign and a gate.
// World units: the ground line under the building is y = 0, the middle of the big window is x = 0. Scenes look at it through a camera.
import { brush, P, INK, TAU, mix, clamp, rnd, wob, fade, grad, camera, key, neonText as sign } from '../core/draw.js';
import { sky, aurora, NIGHT } from './sky.js';
import { puff } from './guests.js';

const TEAL = '#2fe6d6', PINK = '#ff4fa3';
export const WINDOW = { x: 0, y: -390 };
// Right end of the hangar: the sleigh comes out from behind this line
export const GATE = { x: 760, h: 372 };
const ARCH = 'M-160 -150 V-420 C-160 -640 160 -640 160 -420 V-150 Z';

export function neonText(ctx, text, x, y, size, color, p = 1) {
  sign(ctx, text, x, y, { size, color, p: Math.max(0.3, p), halo: [[size * 0.44, 0.07], [size * 0.26, 0.12], [size * 0.15, 0.25]], body: size * 0.092, core: size * 0.034 });
}

function mountains(ctx) {
  const b = brush(ctx, NIGHT);
  const peak = (x, y, w, h, c, s) => {
    b.flat(P.poly([[x - w, y], [x - w * 0.46, y - h * 0.62], [x - w * 0.3, y - h * 0.56], [x, y - h], [x + w * 0.34, y - h * 0.52], [x + w * 0.5, y - h * 0.6], [x + w, y]]), c);
    b.flat(P.poly([[x, y - h], [x + w * 0.34, y - h * 0.52], [x + w * 0.5, y - h * 0.6], [x + w, y], [x + w * 0.2, y], [x + w * 0.06, y - h * 0.5]]), s);
    b.flat(P.poly([[x, y - h], [x + w * 0.17, y - h * 0.76], [x + w * 0.06, y - h * 0.68], [x, y - h * 0.76], [x - w * 0.09, y - h * 0.66], [x - w * 0.15, y - h * 0.78]]), '#e6f0ff');
  };
  peak(120, 20, 360, 330, '#5267ba', '#40519f'); peak(900, 20, 420, 400, '#5267ba', '#40519f'); peak(-420, 20, 400, 300, '#5267ba', '#40519f'); peak(1600, 20, 460, 320, '#5267ba', '#40519f');
  peak(520, 30, 300, 210, '#6a83d2', '#5267ba'); peak(-120, 30, 300, 180, '#6a83d2', '#5267ba'); peak(1250, 30, 330, 230, '#6a83d2', '#5267ba');
}

function building(ctx) {
  const b = brush(ctx, NIGHT), snow = '#eef5ff';
  // Chimney and dish behind the roof
  b.solid(P.box(-330, -860, 74, 190, 8), '#7d3550', { ink: 8, inside() { for (let y = -840; y < -660; y += 26) b.line('#4f1d38', 5, -340, y, -250, y); } });
  b.solid(P.tufts([[-344, -858], [-330, -886], [-290, -894], [-254, -884], [-242, -858], [-290, -850]], 0.2), snow, { ink: 6 });
  b.bar('#7f8fb8', 12, 262, -640, 300, -790); b.at(306, -800, -0.5, () => { b.solid(P.d('M-74 0 C-70 62 70 62 74 0 Z'), '#c6d2e8', { ink: 7 }); b.bar('#7f8fb8', 7, 0, 4, 0, -56); b.solid(P.oval(0, -62, 11), '#e4262f', { ink: 5 }); });
  // Hangar for the sleigh on the right, open at its right end
  b.solid(P.d('M240 0 V-250 C300 -400 660 -420 760 -372 V0 Z'), grad(ctx, 0, -400, 0, 0, [0, '#3b4a8e'], [1, '#222c62']), {
    ink: 9, shade: 1.5,
    inside() {
      for (let x = 270; x < 760; x += 62) b.line('#1a2250', 6, x, -430, x, 0); for (const y of [-120, -240]) b.line('rgba(160, 190, 255, .2)', 4, 240, y, 760, y);
      for (const x of [372, 496, 620]) { b.solid(P.oval(x, -196, 38), '#ffcf7a', { ink: 9, shade: 0 }); b.line(INK, 6, x - 38, -196, x + 38, -196); b.line(INK, 6, x, -234, x, -158); }
      for (let i = 0; i < 9; i++) b.flat(P.poly([[240 + i * 62, -40], [270 + i * 62, -40], [250 + i * 62, 0], [220 + i * 62, 0]]), i % 2 ? '#ffb53a' : '#ffb53a');
    },
  });
  b.solid(P.tufts([[232, -262], [262, -330], [350, -388], [470, -412], [600, -414], [700, -404], [782, -380], [776, -352], [700, -368], [590, -376], [470, -366], [360, -340], [286, -290]], 0.12), snow, { ink: 7, shade: 1.4 });
  // Main hall
  const hall = P.d('M-360 0 V-420 C-360 -880 360 -880 360 -420 V0 Z');
  b.solid(hall, grad(ctx, 0, -760, 0, 0, [0, '#4456a2'], [1, '#273169']), {
    ink: 10, shade: 2.2,
    inside() {
      for (let y = -700; y < 0; y += 88) { b.line('#1c2558', 6, -370, y, 370, y); b.line('rgba(170, 200, 255, .18)', 3, -370, y + 6, 370, y + 6); }
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) b.line('#1c2558', 5, -360 + j * 90 + (i % 2) * 45, -700 + i * 88, -360 + j * 90 + (i % 2) * 45, -612 + i * 88);
      for (const x of [-270, 270]) { b.solid(P.box(x - 34, -330, 68, 110, 34), '#ffcf7a', { ink: 9, shade: 0 }); b.line(INK, 6, x, -330, x, -220); b.line(INK, 6, x - 34, -276, x + 34, -276); b.solid(P.tufts([[x - 44, -216], [x - 20, -230], [x + 20, -230], [x + 44, -216], [x, -208]], 0.2), snow, { ink: 5 }); }
    },
  });
  // Roof snow with icicles
  for (let i = 0; i < 17; i++) { const q = i / 16 * 2 - 1, x = q * 348, y = -420 - Math.sqrt(Math.max(0, 1 - q * q)) * 338, l = 26 + rnd(i) * 40; if (Math.abs(q) > 0.45) b.solid(P.poly([[x - 9, y], [x + 9, y], [x + 1, y + l]]), '#bfe6ff', { ink: 4.5, shade: 0 }); }
  b.solid(P.tufts([[-382, -440], [-366, -560], [-310, -670], [-220, -746], [-110, -790], [0, -802], [110, -790], [220, -746], [310, -670], [366, -560], [382, -440], [344, -452], [326, -548], [262, -640], [160, -704], [60, -722], [-60, -716], [-160, -704], [-256, -636], [-326, -540], [-346, -450]], 0.13), snow, { ink: 8, shade: 1.6 });
  // Scaffold of the sign
  for (const x of [-300, -100, 100, 300]) b.bar('#56659a', 9, x, -900, x * 0.9, -730 + Math.abs(x) * 0.13);
  b.bar('#56659a', 9, -330, -868, 330, -868);
  // Window hole is painted live; the frame is here
  for (const [c, w] of [[INK, 40], ['#5a6a96', 26], ['#9fb2de', 8]]) b.stroke(P.d(ARCH), c, w);
  // Signpost: every direction is south
  b.bar('#8d5a3c', 15, -470, 6, -470, -260);
  for (const [y, k, a] of [[-240, 1, -0.06], [-186, -1, 0.05], [-132, 1, 0.08]]) b.at(-470, y, a, () => { b.solid(P.poly([[-70 * k, -20], [66 * k, -20], [92 * k, 0], [66 * k, 20], [-70 * k, 20]], 4), '#c98f58', { ink: 5.5 }); ctx.font = '800 25px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4a2614'; ctx.fillText('ПІВДЕНЬ', 4 * k, 2, 124); });
  b.solid(P.tufts([[-486, -262], [-470, -280], [-454, -262], [-470, -254]], 0.3), snow, { ink: 5 });
  // Drifts at the walls
  b.solid(P.tufts([[-560, 40], [-520, 6], [-440, -6], [-360, -34], [-250, -24], [-150, -8], [-40, -26], [90, -14], [210, -30], [330, -10], [470, -22], [610, -4], [700, 20], [640, 50], [0, 60]], 0.12), snow, { ink: 7, shade: 1.2 });
}

// Live inside of the big window; inside(b) paints the hall behind the glass, open 0..1 opens the lower right pane
function windowLive(b, t, { inside, open = 0 }) {
  const { ctx } = b;
  ctx.save(); ctx.clip(P.d(ARCH));
  ctx.fillStyle = grad(ctx, 0, -600, 0, -150, [0, '#3d3f86'], [0.55, '#7a5a86'], [1, '#e89a5a']); ctx.fillRect(-180, -640, 360, 500);
  if (inside) inside(b);
  ctx.restore();
  for (const p of ['M0 -585 V-150', 'M-160 -390 H160']) { b.stroke(P.d(p), INK, 21); b.stroke(P.d(p), '#5a6a96', 11); }
  ctx.save(); ctx.clip(P.d(ARCH)); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill(P.poly([[-150, -150], [-60, -150], [60, -640], [-30, -640]])); ctx.restore();
  if (open > 0) { const k = 1 - open * 0.72; b.at(160, -270, 0, () => { b.flat(P.box(-150, -112, 144, 218), 'rgba(20, 16, 50, .2)'); b.solid(P.poly([[0, -112], [152 * (1 - k) + 14, -150], [152 * (1 - k) + 14, 82], [0, 108]]), 'rgba(180, 226, 255, .42)', { ink: 9, shade: 0 }); }); }
  b.solid(P.tufts([[-186, -142], [-150, -168], [-70, -160], [0, -172], [80, -160], [150, -168], [188, -142], [0, -128]], 0.16), '#eef5ff', { ink: 6, shade: 0.7 });
}

// cam: { x, y, zoom, shake } in world units.
// gate 0..1: how open it is, shed: seconds since the snow left the hangar roof, inside, open: see the window
// actors(): drawn between the hangar and the near drifts; behind(): before the hangar
export function pole(ctx, t, { stage, cam, gate = 0, shed = -1, inside, open = 0, on = 1, actors, behind, front } = {}) {
  const b = brush(ctx, NIGHT), z = cam.zoom, hz = 960 - cam.y * z - 130 * z - 30;
  sky(ctx, t, { horizon: Math.max(700, hz) }); aurora(ctx, t, { y: Math.min(620, hz - 420), h: 560, alpha: 1.35 });
  // Far mountains move slower than the hall
  const fz = Math.sqrt(z / 0.55) * 0.98;
  camera(ctx, { x: 540 + cam.x * 0.24, y: 0, zoom: fz }, t, () => { ctx.translate(0, (hz - 960) / fz); if (stage) stage.layer(ctx, 'pole-far', -900, -440, 3100, 480, mountains, 0.9); else mountains(ctx); });
  // Ice up to the horizon
  ctx.fillStyle = grad(ctx, 0, hz, 0, 2160, [0, '#8fb0ee'], [0.16, '#6f8fdc'], [0.5, '#4559ac'], [1, '#272f74']); ctx.fillRect(-200, hz, 1480, 2600);
  ctx.save(); ctx.beginPath(); ctx.rect(-200, hz, 1480, 2600); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { const x = ((rnd(i) * 1500 - cam.x * 0.4 * z) % 1500 + 1500) % 1500 - 200; ctx.fillStyle = grad(ctx, 0, hz, 0, hz + 700, [0, fade(['#2fe6a8', '#2fd0e6', '#8a5cff'][i % 3], 0.12)], [1, fade('#2fd0e6', 0)]); ctx.fillRect(x, hz, 40 + rnd(i * 3) * 90, 700); }
  ctx.restore();
  camera(ctx, cam, t, () => {
    // Cracks and hummocks around
    for (let i = 0; i < 26; i++) { const x = -1500 + i * 190 + rnd(i) * 120, y = 60 + rnd(i * 3) * 900, s = 0.6 + y / 500; b.stroke(P.line(x, y, x + 60 * s, y + 14 * s, x + 130 * s, y - 6 * s, x + 210 * s, y + 18 * s), 'rgba(230, 244, 255, .28)', 5 * s); }
    for (let i = 0; i < 13; i++) { const x = -1250 + i * 330 + rnd(i * 5) * 160, y = -8 + rnd(i * 7) * 22, h = 50 + rnd(i * 11) * 90; if (x > -620 && x < 900) continue; const w = 0.8 + rnd(i * 13) * 1.3; b.solid(P.poly([[x - 90 * w, y], [x - (60 - rnd(i) * 40) * w, y - h * (0.4 + rnd(i * 17) * 0.4)], [x - 6, y - h], [x + 40 * w, y - h * (0.35 + rnd(i * 19) * 0.4)], [x + 96 * w, y]], 8), '#9dbcf2', { ink: 0, shade: 2.4 }); }
    if (behind) behind(b);
    // Light that falls out of the gate
    if (gate > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = grad(ctx, 760, 0, 1500, 0, [0, fade('#ffcf87', 0.36 * gate)], [1, fade('#ffcf87', 0)]); ctx.fill(P.poly([[750, -14], [1560, -40], [1560, 230], [750, 30]])); ctx.restore(); b.glow(800, -170, 420, '#ffcf87', 0.55 * gate, 330); }
    if (stage) stage.layer(ctx, 'pole-hall', -580, -960, 1400, 1040, building, 2); else building(ctx);
    windowLive(b, t, { inside, open });
    b.glow(0, -380, 420, '#ffb95c', 0.3 * on); for (const x of [-270, 270]) b.glow(x, -276, 130, '#ffcf87', 0.4 * on); for (const x of [372, 496, 620]) b.glow(x, -196, 110, '#ffcf87', 0.38 * on);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = grad(ctx, 0, 20, 0, 420, [0, fade('#ffb95c', 0.42 * on)], [1, fade('#ffb95c', 0)]); ctx.fill(P.poly([[-160, 20], [160, 20], [330, 420], [-330, 420]])); ctx.restore();
    // Garland along the roofs
    const bulbs = ['#ff5a4e', '#ffd257', '#4ee08a', '#5ab8ff', '#ff7ad1'];
    for (let i = 0; i <= 14; i++) { const q = i / 14 * 2 - 1, x = q * 300, y = -440 - Math.sqrt(1 - q * q * 0.98) * 268 + (i % 2) * 14, c = bulbs[i % 5], l = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1); b.solid(P.oval(x, y, 9, 12), c, { ink: 4, shade: 0 }); b.glow(x, y, 46, c, 0.35 + 0.4 * l); }
    for (let i = 0; i < 8; i++) { const x = 300 + i * 62, y = -300 - Math.sin((i + 1.4) / 9.4 * Math.PI) * 46 + (i % 2) * 14, c = bulbs[(i + 2) % 5], l = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7); b.solid(P.oval(x, y, 9, 12), c, { ink: 4, shade: 0 }); b.glow(x, y, 46, c, 0.35 + 0.4 * l); }
    // Sign
    const flick = Math.sin(t * 1.9 + 1) > 0.96 ? 0.4 : 1;
    neonText(ctx, 'ХО-ХО', -208, -930, 104, PINK, on); neonText(ctx, 'ШТАБ', 222, -930, 104, TEAL, on * flick);
    b.glow(-208, -900, 330, PINK, 0.3 * on, 190); b.glow(222, -900, 320, TEAL, 0.28 * on, 190);
    // Chimney smoke
    for (let i = 0; i < 6; i++) { const k = (t * 0.22 + i / 6) % 1; puff(ctx, -293 + k * 130 + wob(t, i) * 14, -900 - k * 300, 30 + k * 80, 0.34 * (1 - k) * clamp(k * 6), '#cfd8f4'); }
    // Gate frame on the right end
    const lit = mix(0.4, 1, gate);
    b.solid(P.poly([[742, 22], [742, -376], [792, -398], [792, 34]], 5), '#2a3360', { ink: 8 });
    b.neon(P.line(792, 24, 792, -390, 746, -370), gate > 0.05 ? '#5dff9a' : '#ff5a4e', 8, lit);
    // Snow that slides from the hangar roof
    if (shed >= 0 && shed < 1.6) {
      const y = 900 * Math.max(0, shed - 0.16) ** 2;
      if (y < 420) for (const [x, w, d] of [[340, 130, 0], [520, 150, 40], [680, 120, -14]]) b.at(x + shed * 26, -392 + y + d * shed, shed * 0.3 * (d > 0 ? 1 : -1), () => b.solid(P.tufts([[-w * 0.6, 0], [-w * 0.4, -30], [0, -44], [w * 0.4, -30], [w * 0.6, 0], [w * 0.2, 20], [-w * 0.2, 18]], 0.22), '#f4f9ff', { ink: 7 }));
      if (shed > 0.7) for (let i = 0; i < 9; i++) puff(ctx, 270 + i * 66, 10 - (shed - 0.7) * 110 * rnd(i), 60 + (shed - 0.7) * 130, 0.75 * (1 - (shed - 0.7) / 0.9), '#f2f8ff');
    }
    if (actors) actors(b);
    // Near drifts
    b.solid(P.tufts([[-1700, 700], [-1500, 330], [-1200, 260], [-900, 290], [-640, 380], [-420, 520], [-300, 720]], 0.12), '#c3d8fb', { ink: 7, shade: 2 });
    if (front) front(b);
  });
}

// Runway lamps along the ice
export function runway(b, t, on = 1) {
  for (let i = 0; i < 9; i++) for (const y of [-6, 96]) { const x = 880 + i * 200 + (y > 0 ? 60 : 0), l = 0.4 + 0.6 * ((Math.sin(t * 5 - i * 0.9) + 1) / 2); b.solid(P.box(x - 9, y - 22, 18, 24, 5), '#39445c', { ink: 5 }); b.solid(P.oval(x, y - 24, 11, 9), '#ffd257', { ink: 4, shade: 0 }); b.glow(x, y - 24, 80, '#ffb53a', 0.7 * l * on); }
}

/* ---------- The gate from inside, full frame ---------- */

// n: number on the doors or '', hit 0..1 is the age of the number, open 0..1 parts the doors
export function gateFront(ctx, t, { n = '', hit = 1, open = 0, light = 1, outside } = {}) {
  const b = brush(ctx, NIGHT);
  if (open > 0) { ctx.save(); ctx.beginPath(); ctx.rect(540 - 480 * open, -240, 960 * open, 1900); ctx.clip(); outside(b); ctx.restore(); }
  for (const k of [-1, 1]) {
    ctx.save(); ctx.translate(k * 480 * open, 0);
    const x = k < 0 ? 40 : 540;
    ctx.beginPath(); ctx.rect(x, -260, 500, 1900); ctx.clip();
    b.solid(P.box(x, -260, 500, 1880), grad(ctx, 0, -240, 0, 1600, [0, '#2b376f'], [0.6, '#46569a'], [1, '#2c376e']), { ink: 10, shade: 0, inside() {
      for (let y = -200; y < 1600; y += 230) { b.solid(P.box(x + 30, y, 440, 190, 18), '#3b4a8a', { ink: 6, shade: 1.6 }); for (const q of [54, 446]) for (const w of [24, 166]) b.flat(P.oval(x + q, y + w, 7), '#222b5c'); }
      for (let i = -2; i < 9; i++) b.flat(P.poly([[x + i * 80, 1620], [x + 40 + i * 80, 1620], [x + 80 + i * 80, 1500], [x + 40 + i * 80, 1500]]), '#ffb53a');
      b.flat(P.box(x, 1492, 500, 9), INK);
    } });
    // Round lock in the middle: the number is split by the doors
    ctx.fillStyle = '#141b40'; ctx.beginPath(); ctx.arc(540, 720, 300, 0, TAU); ctx.fill(); b.stroke(P.oval(540, 720, 300), INK, 14); b.stroke(P.oval(540, 720, 276), '#5b6cad', 10);
    if (n) { const s = 1 + (1 - clamp(hit * 5)) * 0.35, p = light * clamp(1.15 - hit * 0.3); b.glow(540, 720, 520, PINK, 0.4 * p); b.at(540, 735, 0, () => neonText(ctx, String(n), 0, 0, 400, PINK, p), s); }
    b.neon(P.d(`M540 444 A276 276 0 0 ${k < 0 ? 0 : 1} 540 996`), n ? PINK : '#5dff9a', 9, light);
    b.line(INK, 12, 540, -260, 540, 1620);
    ctx.restore();
  }
  // Walls and beam around the doors
  for (const k of [-1, 1]) b.solid(P.box(k < 0 ? -140 : 1010, -300, 210, 2000), '#1c2550', { ink: 10, inside() { for (let y = -260; y < 1700; y += 120) { const x = k < 0 ? -60 : 1010; b.line('#3b4a86', 8, x, y, x + 130, y + 120); b.line('#3b4a86', 8, x + 130, y, x, y + 120); } } });
  for (const x of [84, 996]) b.neon(P.line(x, -240, x, 1600), open > 0.02 ? '#5dff9a' : TEAL, 7, 1);
  ctx.fillStyle = grad(ctx, 0, 1620, 0, 2160, [0, '#36437f'], [1, '#0f1538']); ctx.fillRect(-60, 1620, 1200, 700); b.line(INK, 10, -60, 1620, 1140, 1620);
  for (const x of [330, 750]) { b.neon(P.line(540 + (x - 540) * 0.72, 1626, 540 + (x - 540) * 2.2, 2300), TEAL, 9, 0.9); }
  if (open > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = grad(ctx, 0, 1620, 0, 2160, [0, fade('#8fe6ff', 0.5 * open)], [1, fade('#8fe6ff', 0)]); ctx.fill(P.poly([[540 - 480 * open, 1620], [540 + 480 * open, 1620], [540 + 760 * open, 2300], [540 - 760 * open, 2300]])); ctx.restore(); }
}
void key; void wob;
