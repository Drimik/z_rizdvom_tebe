// Night sky of the cartoon: aurora, big moon, clouds, snowy hills and lights far below.
// All pieces are drawn in the frame 1080 wide, y from -240 to 2160.
import { brush, P, TAU, mix, rnd, wob, fade, grad, stars } from '../core/draw.js';

export const NIGHT = { x: -9, y: -12, shade: '#0d1240', depth: 0.4, rim: '#8ff2ff', rx: 6, ry: -4 };

export function sky(ctx, t, { top = '#070d2c', mid = '#1c2a6b', low = '#5b4a9e', glow = '#e58a7c', horizon = 1500, starsOn = true } = {}) {
  ctx.fillStyle = grad(ctx, 0, -240, 0, horizon + 260, [0, top], [0.5, mid], [0.82, low], [1, glow]);
  ctx.fillRect(-200, -400, 1480, 2800);
  if (starsOn) stars(ctx, t, { n: 110, bottom: horizon * 0.8 });
}

// Slow curtains of light. Painted on a small canvas and stretched: soft edges and little work for a phone
let veil;
export function aurora(ctx, t, { y = 420, h = 520, alpha = 1, colors = ['#2fe6a8', '#2fd0e6', '#8a5cff'] } = {}) {
  const Q = 0.2, top = y - h - 170, H = h + 600;
  veil ??= document.createElement('canvas');
  veil.width = 240; veil.height = Math.ceil(H * Q);
  const c = veil.getContext('2d');
  c.setTransform(Q, 0, 0, Q, 60 * Q, -top * Q);
  c.globalCompositeOperation = 'lighter';
  colors.forEach((color, n) => {
    const step = 20, yy = (x) => y + n * 70 + Math.sin(x * 0.0045 + t * 0.25 + n * 1.7) * 110 + Math.sin(x * 0.011 - t * 0.18 + n) * 44;
    for (let x = -60; x < 1140; x += step) {
      const a = (0.13 + 0.09 * Math.sin(x * 0.02 + t * 0.7 + n * 2) + 0.05 * Math.sin(x * 0.051 - t * 0.9)) * alpha;
      if (a <= 0) continue;
      const b = yy(x), g = c.createLinearGradient(0, b - h, 0, b + 60);
      g.addColorStop(0, fade(color, 0)); g.addColorStop(0.7, fade(color, a)); g.addColorStop(0.92, fade(color, a * 1.8)); g.addColorStop(1, fade(color, 0));
      c.fillStyle = g; c.fillRect(x, b - h, step, h + 60);
    }
  });
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(veil, -60, top, 1200, veil.height / Q);
  ctx.restore();
}

export function moon(ctx, t, { x = 760, y = 420, r = 190 } = {}) {
  const b = brush(ctx);
  b.glow(x, y, r * 3.2, '#ffe9b8', 0.42);
  b.glow(x, y, r * 1.6, '#fff4d8', 0.5);
  b.solid(P.oval(x, y, r), '#fff3cf', {
    ink: 0, shade: 0,
    inside() {
      for (const [q, w, s] of [[-0.35, -0.3, 0.26], [0.32, 0.1, 0.34], [-0.1, 0.46, 0.2], [0.44, -0.46, 0.15], [-0.6, 0.24, 0.13]]) b.flat(P.oval(x + q * r, y + w * r, s * r, s * r * 0.9), 'rgba(226, 190, 140, .42)');
      ctx.fillStyle = grad(ctx, x - r, y - r, x + r, y + r, [0, 'rgba(255,255,255,.5)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(120, 90, 160, .35)']); ctx.fillRect(x - r, y - r, r * 2, r * 2);
    },
  });
}

// One fluffy cloud, about 420 wide around (0, 0)
export function cloud(ctx, { seed = 1, light = '#dfe4ff', shade = '#7f86cc', rim = '#ffffff' } = {}) {
  const n = 7, pts = [];
  for (let i = 0; i <= n; i++) { const q = i / n * 2 - 1; pts.push([q * 210, -Math.sqrt(1 - q * q) * (70 + rnd(seed + i * 3) * 44)]); }
  const b = brush(ctx, { depth: 0 });
  const p = P.tufts([...pts, [150, 34], [40, 44], [-70, 42], [-170, 30]], 0.32);
  b.solid(p, grad(ctx, 0, -120, 0, 50, [0, light], [1, shade]), {
    ink: 0, shade: 0,
    inside() { ctx.save(); ctx.translate(8, 20); ctx.strokeStyle = fade(shade, 0.35); ctx.lineWidth = 22; ctx.stroke(p); ctx.restore(); ctx.save(); ctx.translate(0, 6); ctx.strokeStyle = fade(rim, 0.55); ctx.lineWidth = 9; ctx.stroke(p); ctx.restore(); },
  });
}

// Sea of clouds: rows that slide with their own speed. speed in frame units per second for the nearest row
export function cloudSea(ctx, t, { y = 1500, rows = 3, speed = 420, light = '#cfd6ff', shade = '#4a4c9c', stage } = {}) {
  for (let r = 0; r < rows; r++) {
    const k = (r + 1) / rows, s = mix(0.9, 2.1, k), step = 300 * s, off = (t * speed * k * k) % (step * 6), yy = y + r * 150 * (1 + k * 0.4);
    const L = r === rows - 1 ? '#ffffff' : light;
    for (let i = -1; i < 11; i++) {
      const id = i % 6, x = i * step - off; if (x < -300 * s || x > 1080 + 300 * s) continue;
      ctx.save(); ctx.translate(x, yy + rnd(id * 7 + r) * 60 + wob(t * 0.5, id + r) * 6); ctx.scale(s, s);
      if (stage) stage.layer(ctx, `cloud-${id}-${r}`, -250, -150, 500, 220, (c) => cloud(c, { seed: id * 5 + r, light: L, shade })); else cloud(ctx, { seed: id * 5 + r, light: L, shade });
      ctx.restore();
    }
    ctx.fillStyle = grad(ctx, 0, yy + 30, 0, yy + 330, [0, fade(shade, 0)], [0.4, fade(shade, 0.9)], [1, shade]);
    if (r < rows) ctx.fillRect(-100, yy + 30, 1280, 2400 - yy);
  }
}

// Lights of a town far below, seen through the gaps in the clouds
export function townLights(ctx, t, { y = 1500, h = 500, drift = 0, seed = 3 } = {}) {
  const b = brush(ctx);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 130; i++) {
    const q = rnd(i * 3 + seed), x = ((rnd(i + seed) * 1400 - drift * (0.4 + q)) % 1400 + 1400) % 1400 - 160, yy = y + q * h;
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * (1 + rnd(i * 9)) + i * 2);
    b.flat(P.oval(x, yy, 2.5 + q * 4, 2 + q * 2.6), i % 5 ? '#ffc46b' : '#ff8f70');
  }
  ctx.restore();
  for (let i = 0; i < 9; i++) b.glow(((rnd(i * 5) * 1300 - drift) % 1300 + 1300) % 1300 - 100, y + rnd(i) * h, 140, '#ffb053', 0.2);
}

export function hills(ctx, t, { y = 1500, color = '#a9c4f2', shade = '#3c4d94', seed = 1, amp = 80, trees = true, drift = 0 } = {}) {
  const at = (x) => y + Math.sin((x + drift) * 0.0042 + seed) * amp + Math.sin((x + drift) * 0.0101 + seed * 2.3) * amp * 0.35;
  if (trees) for (let i = 0; i < 34; i++) {
    const wx = i * 46 + rnd(i + seed * 9) * 40, x = ((wx - drift) % 1564 + 1564) % 1564 - 200, yy = at(x) + 6, s = 0.6 + rnd(i * 3 + seed) * 0.9;
    if (rnd(i * 7 + seed) < 0.35) continue;
    ctx.fillStyle = shade;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x - (30 - k * 7) * s, yy - k * 24 * s); ctx.lineTo(x, yy - (52 + k * 25) * s); ctx.lineTo(x + (30 - k * 7) * s, yy - k * 24 * s); ctx.fill(); }
    ctx.fillStyle = fade(color, 0.85);
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x - 11 * s, yy - (36 + k * 25) * s); ctx.lineTo(x, yy - (53 + k * 25) * s); ctx.lineTo(x + 11 * s, yy - (36 + k * 25) * s); ctx.fill(); }
  }
  ctx.beginPath(); ctx.moveTo(-200, 2400); for (let x = -200; x <= 1280; x += 40) ctx.lineTo(x, at(x)); ctx.lineTo(1280, 2400); ctx.closePath();
  ctx.fillStyle = grad(ctx, 0, y - amp, 0, y + 420, [0, color], [1, shade]); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 6; ctx.beginPath(); for (let x = -200; x <= 1280; x += 40) ctx.lineTo(x, at(x) + 3); ctx.stroke();
}

// Streaks of air for speed
export function wind(ctx, t, { n = 14, speed = 1900, alpha = 0.35, y0 = -100, y1 = 1700, angle = 0 } = {}) {
  ctx.save(); ctx.translate(540, 960); ctx.rotate(angle); ctx.translate(-540, -960); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const l = 90 + rnd(i * 3) * 260, x = 1500 - ((rnd(i) * 2200 + t * speed * (0.6 + rnd(i * 7) * 0.7)) % 2200), y = mix(y0, y1, rnd(i * 11));
    ctx.strokeStyle = `rgba(230, 244, 255, ${alpha * (0.3 + rnd(i * 5) * 0.7)})`; ctx.lineWidth = 2 + rnd(i * 13) * 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y); ctx.stroke();
  }
  ctx.restore();
}
void TAU;
