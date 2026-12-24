// Santa's envelope with airmail edges and a wax seal, and the letter paper. (0, 0) is the middle, 300 x 200.
import { brush, P, INK, mix, clamp, fade, grad, label } from '../core/draw.js';

export function seal(b, x, y, r, crack = 0) {
  if (crack >= 1) return;
  const half = (k) => b.at(x + k * crack * 60, y + crack * crack * 190, k * crack * 1.4, () => {
    b.ctx.save(); b.ctx.beginPath(); b.ctx.rect(k < 0 ? -r * 2 : 0, -r * 2, r * 2, r * 4); if (crack > 0) b.ctx.clip();
    const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, q = r * (1 + (i % 3 ? 0.04 : 0.14)); pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
    b.solid(P.blob(pts), '#c4182c', { ink: 5.5, shade: 0.8, inside() { b.stroke(P.oval(0, 0, r * 0.68), '#8d0f20', 5); } });
    // A deer head stamped in the wax
    b.stroke(P.d(`M${-r * 0.2} ${-r * 0.1} l${-r * 0.2} ${-r * 0.36} m${r * 0.07} ${r * 0.16} l${-r * 0.2} ${-r * 0.05} M${r * 0.2} ${-r * 0.1} l${r * 0.2} ${-r * 0.36} m${-r * 0.07} ${r * 0.16} l${r * 0.2} ${-r * 0.05}`), '#ffd9c0', 4.5);
    b.flat(P.d(`M${-r * 0.24} ${-r * 0.12} Q0 ${-r * 0.26} ${r * 0.24} ${-r * 0.12} L${r * 0.12} ${r * 0.36} Q0 ${r * 0.48} ${-r * 0.12} ${r * 0.36} Z`), '#ffd9c0');
    b.ctx.restore();
  });
  half(-1); if (crack > 0) half(1);
}

// flap 0 closed .. 1 open; crack 0..1 the seal falls apart; letter(ctx) is drawn inside, between the back and the front
export function envelope(ctx, t, { flap = 0, crack = 0, glow = 0, letter, name = '', light } = {}) {
  const b = brush(ctx, light), w = 150, h = 100, cream = '#fff4df';
  if (glow) b.glow(0, 0, 330, '#8ff7ee', glow);
  const back = P.box(-w, -h, w * 2, h * 2, 9);
  b.solid(back, '#e2cda8', { ink: 6.5 });
  const lid = () => {
    const k = Math.cos(flap * Math.PI);
    b.solid(P.poly([[-w + 3, -h + 4], [w - 3, -h + 4], [14, -h + 122 * k], [-14, -h + 122 * k]], 8), k > 0 ? '#ffe9c4' : '#d9bf94', { ink: 6, shade: 0.6 });
  };
  if (flap > 0.5) lid();
  letter?.(ctx);
  // Front pocket
  b.solid(P.d(`M${-w} ${-h + 10} L0 26 L${w} ${-h + 10} V${h - 9} Q${w} ${h} ${w - 9} ${h} H${-w + 9} Q${-w} ${h} ${-w} ${h - 9} Z`), grad(ctx, 0, -h, 0, h, [0, '#fffaf0'], [1, cream]), {
    ink: 6.5, shade: 0.8,
    inside() { for (let i = -9; i < 10; i++) b.flat(P.poly([[i * 34, h - 20], [i * 34 + 18, h - 20], [i * 34 + 8, h + 2], [i * 34 - 10, h + 2]]), i % 2 ? '#e4262f' : '#1fb8ac'); },
  });
  b.line('#d9bf94', 4, -w + 10, h - 26, -22, 30); b.line('#d9bf94', 4, w - 10, h - 26, 22, 30);
  if (flap <= 0.5) lid();
  seal(b, 0, 16, 33, crack);
  void name; void label;
}

// Sheet that comes out: height grows from a folded strip to the full page
export function paper(ctx, k, { w = 260, h = 340, light } = {}) {
  const b = brush(ctx, light), hh = mix(90, h, clamp(k));
  b.solid(P.box(-w / 2, -hh, w, hh, 5), grad(ctx, 0, -hh, 0, 0, [0, '#fffdf4'], [1, '#f7ead0']), { ink: 5.5, shade: 0.7, inside() { for (let y = -hh + 40; y < -10; y += 24) b.line(fade('#5b6ea8', 0.4), 4, -w / 2 + 26, y, w / 2 - 26 - ((y * 7) % 60 + 60) % 60, y); for (const q of [0.33, 0.66]) b.line('rgba(160, 120, 70, .25)', 3, -w / 2, -hh * q, w / 2, -hh * q); } });
}
void INK;
