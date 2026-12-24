// Santa's headquarters at the North Pole: a hangar with a window to the aurora, a neon sign, an order screen,
// shelves with presents and a glowing platform for the sleigh. Frame 1080 wide, the floor line is y = 1400,
// feet of the actors stand at about y = 1660.
import { brush, P, INK, TAU, mix, clamp, rnd, wob, dark, lite, fade, grad, label, neonText } from '../core/draw.js';
import { sky, aurora } from './sky.js';

const TEAL = '#2fe6d6', PINK = '#ff4fa3', HAND = 'Caveat, cursive';
export const HQ_LIGHT = { x: -9, y: -12, shade: '#10123c', depth: 0.38, rim: '#7ff3ff', rx: 6, ry: -2 };
export const SCREEN = { x: 266, y: 975, w: 440, h: 330 };
// The same screen on the right wall: Santa on the left faces it
export const SCREEN_R = { x: 776, y: 985, w: 500, h: 376, arm: 'right' };

function still(ctx) {
  const b = brush(ctx, HQ_LIGHT);
  const base = 1400;
  // Wall with a round-topped hole for the window
  const wall = new Path2D(); wall.rect(-60, -260, 1200, base + 260); wall.addPath(P.d('M300 640 V210 C300 -110 780 -110 780 210 V640 Z'));
  ctx.fillStyle = grad(ctx, 0, -240, 0, base, [0, '#141b3f'], [0.55, '#26336b'], [1, '#34407c']); ctx.fill(wall, 'evenodd');
  ctx.save(); ctx.clip(wall, 'evenodd');
  for (let y = -200; y < base; y += 200) { b.line('#0f1535', 6, -60, y, 1140, y); b.line('rgba(160, 190, 255, .16)', 3, -60, y + 6, 1140, y + 6); }
  for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const x = 30 + i * 180 + (j % 2) * 90, y = -200 + j * 200; b.line('#0f1535', 5, x, y, x, y + 200); for (const [q, w] of [[16, 18], [-16, 18]]) b.flat(P.oval(x + q, y + w, 4), 'rgba(160, 190, 255, .3)'); }
  ctx.restore();
  // Window frame
  for (const [c, w] of [[INK, 42], ['#5a6a96', 28], ['#8ea2d0', 8]]) b.stroke(P.d('M300 640 V210 C300 -110 780 -110 780 210 V640 Z'), c, w);
  for (const p of ['M540 -28 V640', 'M300 330 H780']) { b.stroke(P.d(p), INK, 22); b.stroke(P.d(p), '#5a6a96', 11); }
  b.solid(P.tufts([[290, 632], [350, 606], [440, 620], [540, 600], [650, 622], [730, 604], [792, 634], [540, 652]], 0.16), '#eef5ff', { ink: 0, shade: 0.7, rim: 0 });
  // Roof trusses
  for (const x of [120, 960]) b.solid(P.poly([[x - 44, -260], [x + 44, -260], [x + 30, base], [x - 30, base]]), '#1c2550', { ink: 7, inside() { for (let y = -220; y < base; y += 120) { b.line('#3b4a86', 7, x - 40, y, x + 40, y + 120); b.line('#3b4a86', 7, x + 40, y, x - 40, y + 120); } } });
  // Shelves with presents on the right
  for (const y of [860, 1050, 1240]) {
    b.solid(P.box(772, y, 330, 22, 5), '#7583ad', { ink: 6 });
    let x = 792; for (let i = 0; x < 1080; i++) {
      const w = 58 + rnd(i + y) * 48, h = 56 + rnd(i * 3 + y) * 72, c = ['#e4262f', '#2c9a78', '#f2b13c', '#7a5cff', '#3b8cff', '#ffffff'][Math.floor(rnd(i * 7 + y) * 6)], r = c === '#ffffff' ? '#e4262f' : '#ffffff';
      b.solid(P.box(x, y - h, w, h, 5), c, { ink: 5.5, inside() { b.flat(P.box(x + w / 2 - 7, y - h, 14, h), r); } });
      b.solid(P.blob([[x + w / 2, y - h], [x + w / 2 - 14, y - h - 22], [x + w / 2 - 32, y - h - 14], [x + w / 2 - 20, y - h]]), r, { ink: 4 }); b.solid(P.blob([[x + w / 2, y - h], [x + w / 2 + 14, y - h - 22], [x + w / 2 + 32, y - h - 14], [x + w / 2 + 20, y - h]]), r, { ink: 4 });
      x += w + 12;
    }
  }
  // Floor
  ctx.fillStyle = grad(ctx, 0, base, 0, 2170, [0, '#2b3772'], [0.5, '#1a2350'], [1, '#0c1130']); ctx.fillRect(-60, base, 1200, 900);
  b.line(INK, 10, -60, base, 1140, base); b.line('#6d7fc0', 4, -60, base + 7, 1140, base + 7);
  for (let i = -8; i <= 8; i++) b.line('rgba(120, 150, 230, .2)', 4, 540 + i * 120, base + 8, 540 + i * 420, 2300);
  for (const y of [1470, 1580, 1750, 2000]) b.line('rgba(120, 150, 230, .2)', 4, -60, y, 1140, y);
  // Platform
  b.solid(P.oval(540, 1720, 620, 150), '#3a477f', { ink: 9, shade: 0 }); b.solid(P.oval(540, 1700, 600, 138), grad(ctx, 0, 1560, 0, 1840, [0, '#5b6aa6'], [1, '#2f3b70']), { ink: 7, shade: 0, inside() { for (let i = -6; i < 7; i++) b.line('rgba(15, 21, 53, .35)', 7, 540 + i * 96, 1540, 540 + i * 110, 1860); } });
}

function neonSign(b, t, on) {
  const { ctx } = b;
  // One word blinks from time to time, slowly
  const flick = Math.sin(t * 1.9) > 0.96 ? 0.35 : 1;
  neonText(ctx, 'ХО-ХО', 392, 706, { size: 76, color: PINK, p: on });
  neonText(ctx, 'ШТАБ', 702, 706, { size: 76, color: TEAL, p: on * flick });
  b.glow(392, 706, 260, PINK, 0.22 * on, 130); b.glow(702, 706, 230, TEAL, 0.2 * on * flick, 120);
}

// Order screen on an arm. order 0..1: the order slides in; name fits any width
export function orderScreen(ctx, t, { x = SCREEN.x, y = SCREEN.y, w = SCREEN.w, h = SCREEN.h, title = 'Нове замовлення', name = '', order = 1, on = 1, count = 0, arm = 'top' } = {}) {
  const b = brush(ctx, HQ_LIGHT);
  if (arm === 'right') for (const dy of [-70, 70]) b.bar('#48578c', 18, x + w / 2 - 20, y + dy, 1120, y + dy * 1.5);
  else b.bar('#48578c', 20, x, y - h / 2, x, y - h / 2 - 90);
  b.glow(x, y, w * 0.95, TEAL, 0.24 * on);
  b.solid(P.box(x - w / 2 - 16, y - h / 2 - 16, w + 32, h + 32, 26), '#1f2850', { ink: 8 });
  const scr = P.box(x - w / 2, y - h / 2, w, h, 14);
  b.solid(scr, grad(ctx, 0, y - h / 2, 0, y + h / 2, [0, '#0d3a58'], [1, '#0a1f42']), {
    ink: 5, shade: 0, rim: 0,
    inside() {
      for (let i = 0; i < 12; i++) b.line('rgba(80, 220, 240, .1)', 2, x - w / 2, y - h / 2 + i * 30, x + w / 2, y - h / 2 + i * 30);
      if (order < 1) { label(ctx, 'Чекаємо замовлень…', x, y - 10, { size: 34, max: w - 50, color: fade('#8ff2ff', 1 - order), weight: 600 }); const k = (t * 0.6) % 1; for (let i = 0; i < 3; i++) b.flat(P.oval(x - 30 + i * 30, y + 40, 6), fade('#8ff2ff', (1 - order) * (0.3 + 0.7 * (Math.floor(k * 3) === i ? 1 : 0)))); }
      if (order > 0) {
        const s = clamp(order), dy = (1 - s) * 260;
        b.flat(P.box(x - w / 2 + 18, y - h / 2 + 18 + dy, w - 36, h - 36, 14), fade('#e8fbff', 0.96));
        b.flat(P.box(x - w / 2 + 18, y - h / 2 + 18 + dy, w - 36, 66, 14), '#e4262f');
        label(ctx, title, x + 16, y - h / 2 + 52 + dy, { size: 34, max: w - 130, color: '#ffffff' });
        b.at(x - w / 2 + 52, y - h / 2 + 50 + dy, Math.sin(t * 9) * 0.2 * (order < 1 ? 1 : 0.3), () => { b.flat(P.d('M-14 10 C-10 4 -12 -14 0 -16 C12 -14 10 4 14 10 Z'), '#ffd257'); b.flat(P.oval(0, 13, 4.5), '#ffd257'); });
        label(ctx, name, x, y + 26 + dy, { size: 116, max: w - 80, color: '#16224a', font: HAND, min: 24 });
        b.flat(P.box(x - w / 2 + 40, y + h / 2 - 66 + dy, w - 80, 14, 7), 'rgba(22, 34, 74, .16)'); b.flat(P.box(x - w / 2 + 40, y + h / 2 - 66 + dy, (w - 80) * clamp(0.12 + count), 14, 7), '#2c9a78');
      }
      ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(P.poly([[x - w / 2, y - h / 2], [x - w * 0.1, y - h / 2], [x - w * 0.34, y + h / 2], [x - w / 2, y + h / 2]]));
    },
  });
}

export function hq(ctx, t, { stage, on = 1, power = 1, gate = 0, name = '', order = 1, screen = true, place, count = 0 } = {}) {
  const b = brush(ctx, HQ_LIGHT);
  // View behind the glass
  ctx.save(); ctx.beginPath(); ctx.rect(270, -70, 540, 760); ctx.clip();
  sky(ctx, t, { horizon: 640 }); aurora(ctx, t, { y: 430, h: 460, alpha: 1.5 });
  b.flat(P.poly([[180, 700], [380, 420], [470, 520], [620, 380], [820, 700]]), '#31448f'); b.flat(P.poly([[380, 420], [352, 460], [384, 474], [404, 456], [430, 474]]), '#eaf3ff'); b.flat(P.poly([[620, 380], [574, 424], [606, 444], [630, 424], [660, 446], [668, 432]]), '#eaf3ff');
  for (let i = 0; i < 34; i++) { const k = (rnd(i) + t * (0.06 + rnd(i * 3) * 0.07)) % 1; b.flat(P.oval(300 + rnd(i * 7) * 480 + Math.sin(t + i) * 12, -60 + k * 700, 3 + rnd(i * 5) * 3), 'rgba(255,255,255,.85)'); }
  ctx.restore();
  if (stage) stage.layer(ctx, 'hq-still', -60, -260, 1200, 2440, still); else still(ctx);
  ctx.fillStyle = '#0c1130'; ctx.fillRect(-60, 2166, 1200, 900);
  neonSign(b, t, on);
  if (screen) orderScreen(ctx, t, { ...place, name, order, on, count });
  // Warm lamps and garland
  const wire = new Path2D(); for (let i = 0; i <= 30; i++) wire.lineTo(-40 + i * 40, 150 + Math.abs(Math.sin(i / 30 * Math.PI * 3)) * -70 + 40); 
  for (const x of [168, 912]) { ctx.save(); ctx.translate(0, -390); b.line(INK, 9, x, 0, x, 806); b.solid(P.d(`M${x - 44} 842 C${x - 40} 800 ${x + 40} 800 ${x + 44} 842 Z`), '#e4262f', { ink: 6 }); b.flat(P.oval(x, 846, 26, 9), '#fff0bd'); b.glow(x, 880, 330, '#ffb95c', 0.32 * on); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = grad(ctx, 0, 846, 0, 1400, [0, fade('#ffcf87', 0.2 * on)], [1, fade('#ffcf87', 0)]); ctx.fill(P.poly([[x - 36, 846], [x + 36, 846], [x + 220, 1400], [x - 220, 1400]])); ctx.restore(); ctx.restore(); }
  // Ring of light on the platform and its reflections
  b.neon(P.oval(540, 1700, 566, 126), TEAL, 7, power);
  b.glow(540, 1720, 640, TEAL, 0.2 * power, 210);
  b.glow(508, 1500, 300, PINK, 0.12 * on, 150); 
  void gate; void wire;
}
void mix; void wob; void lite; void TAU;
