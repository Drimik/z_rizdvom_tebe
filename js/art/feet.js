// Footsteps that never slide: every step is a landing { at, foot: 'near' | 'far', x }, on the beat of the music.
import { mix, clamp } from '../core/draw.js';

// start: { near, far } positions at t = 0. Returns both feet in world x with lift and tilt, and x of the body.
export function planted(t, start, steps, { swing = 0.46, lift = 78, tip = 14 } = {}) {
  const f = { near: { x: start.near, y: -tip, a: 0.3 }, far: { x: start.far, y: -tip, a: 0.3 } };
  for (const s of steps) {
    const w = s.swing ?? swing, k = clamp((t - (s.at - w)) / w);
    if (k <= 0) continue;
    const foot = f[s.foot], from = foot.x, e = k * k * (3 - 2 * k);
    foot.x = mix(from, s.x, e); foot.y = -tip - Math.sin(e * Math.PI) * (s.lift ?? lift); foot.a = 0.3 + Math.sin(e * Math.PI) * 0.35;
    if (k < 1) foot.moving = true; else { foot.y = -tip; foot.a = 0.3; }
  }
  return f;
}
