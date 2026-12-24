// The viewer's own hands in a Christmas sweater. (0, 0) is the wrist, fingers look up (y < 0), about 190 wide and 260 high.
// side: 1 right hand, -1 left hand.
import { brush, P, INK, mix, dark, fade, grad } from '../core/draw.js';

const SKIN = '#f2bd97', LINE = '#c98362', WOOL = '#1f7f6d', WOOL_DARK = '#125248';

function finger(b, x, y, a, l, w, nail = true) {
  b.at(x, y, a, () => {
    b.solid(P.box(-w / 2, -l, w, l + 26, w / 2), SKIN, { ink: 7 });
    if (nail) { b.solid(P.box(-w * 0.29, -l + 7, w * 0.58, w * 0.72, w * 0.27), '#ffdcc8', { ink: 3.5, shade: 0, inkColor: LINE }); b.line('#ffffff', 3.5, -w * 0.12, -l + 13, w * 0.1, -l + 13); }
    if (l > 70) { b.line(LINE, 4, -w * 0.24, -l * 0.5, w * 0.24, -l * 0.5); }
  });
}

function cuff(b, length = 900) {
  const { ctx } = b;
  // Knitted sleeve goes down out of the frame
  const sleeve = P.poly([[-84, 40], [84, 40], [150, length], [-150, length]]);
  b.solid(sleeve, grad(ctx, -140, 0, 140, 0, [0, '#2a9a84'], [0.5, WOOL], [1, WOOL_DARK]), {
    ink: 9, shade: 1.6,
    inside() {
      const knit = new Path2D(); for (let y = 70; y < length; y += 22) { knit.moveTo(-150, y); for (let x = -150; x < 160; x += 24) { knit.lineTo(x + 12, y + 9); knit.lineTo(x + 24, y); } } b.stroke(knit, 'rgba(6, 50, 46, .4)', 4);
      // Pattern: a row of snowflakes between two stripes
      for (const y of [168, 330]) { ctx.fillStyle = '#e4262f'; ctx.fillRect(-170, y - 62, 340, 13); ctx.fillRect(-170, y + 50, 340, 13); for (let i = -2; i <= 2; i++) for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI, x = i * 62; b.line('#fff6e6', 8, x - Math.cos(a) * 21, y - Math.sin(a) * 21, x + Math.cos(a) * 21, y + Math.sin(a) * 21); } }
    },
  });
  b.solid(P.box(-92, 6, 184, 62, 22), '#e4262f', { ink: 9, inside() { for (let x = -80; x < 90; x += 19) b.line('#9c1424', 6, x, 12, x, 64); } });
}

// Back of the hand. curl 0..1 bends the fingers away from us
export function handBack(ctx, { side = 1, curl = 0, spread = 0.12, light, sleeve = 900 } = {}) {
  const b = brush(ctx, light);
  ctx.save(); ctx.scale(side, 1);
  cuff(b, sleeve);
  const L = [96, 124, 132, 112].map((l) => l * mix(1, 0.42, curl));
  // Thumb on the inner side
  finger(b, -66, -58, -0.75 - spread, 92, 47);
  [[56, 1.4], [20, 0.42], [-17, -0.42], [-51, -1.25]].forEach(([x, k], i) => finger(b, x, -118 + Math.abs(k) * 9, k * spread, L[i], 41, curl < 0.6));
  b.solid(P.d('M-74 20 C-88 -40 -84 -120 -62 -144 C-30 -166 44 -164 70 -136 C88 -104 84 -30 72 20 Z'), SKIN, { ink: 7 });
  // Hides the outline between the palm and the fingers
  for (const x of [50, 18, -16, -48]) { ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(x, -140, 15, 15, 0, 0, 7); ctx.fill(); b.line(LINE, 4, x - 9, -120, x + 9, -121); }
  b.stroke(P.line(-28, -84, -20, -56, -24, -24), fade(LINE, 0.55), 4); b.stroke(P.line(12, -88, 16, -56, 8, -28), fade(LINE, 0.55), 4);
  ctx.restore();
}

// Holding a box by its side: draw 'back' before the box and 'front' (the thumb) after it. (0, 0) is the edge of the box.
export function grip(ctx, part, { side = 1, light, a = 0.5 } = {}) {
  const b = brush(ctx, light);
  ctx.save(); ctx.scale(side, 1);
  if (part === 'back') {
    b.at(74, 78, -a, () => { cuff(b, 1000); b.solid(P.d('M-70 24 C-92 -30 -96 -100 -78 -152 C-52 -178 22 -168 50 -138 C80 -104 84 -30 72 24 Z'), SKIN, { ink: 7 }); });
    for (const [y, l] of [[-96, 58], [-56, 66], [-14, 64], [26, 54]]) b.at(20, y, -Math.PI / 2 - 0.08, () => b.solid(P.box(-20, -l, 40, l + 30, 20), SKIN, { ink: 7 }));
  } else {
    b.at(38, 34, -1.05, () => { b.solid(P.box(-25, -118, 50, 150, 25), SKIN, { ink: 7 }); b.solid(P.box(-14, -110, 28, 34, 12), '#ffdcc8', { ink: 3.5, shade: 0, inkColor: LINE }); b.line(LINE, 4, -11, -56, 11, -56); });
    b.at(62, 58, -a, () => { ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(-14, -26, 36, 42, 0, 0, 7); ctx.fill(); });
  }
  ctx.restore();
}

// Two fingers that pull something: the tip of the pinch is (0, 0)
export function pinch(ctx, { side = 1, light, a = 0 } = {}) {
  const b = brush(ctx, light);
  ctx.save(); ctx.scale(side, 1); ctx.rotate(a); ctx.translate(74, 206);
  cuff(b, 1100);
  finger(b, 48, -104, 0.2, 56, 40, false); finger(b, 20, -118, 0.02, 66, 41, false);
  finger(b, -36, -96, -0.32, 118, 42);
  b.solid(P.d('M-74 20 C-88 -40 -80 -108 -58 -128 C-26 -146 44 -146 68 -122 C86 -96 84 -30 72 20 Z'), SKIN, { ink: 7 });
  b.at(-58, -48, -0.12, () => { b.solid(P.box(-24, -148, 48, 180, 24), SKIN, { ink: 7 }); b.solid(P.box(-13, -140, 26, 32, 11), '#ffdcc8', { ink: 3.5, shade: 0, inkColor: LINE }); });
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(-42, -40, 25, 40, -0.1, 0, 7); ctx.fill();
  ctx.restore();
}
void INK; void dark;
