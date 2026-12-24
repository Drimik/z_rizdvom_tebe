// Brushes for the whole cartoon. Everything is drawn by code, frame by frame.
// Coordinates: y goes down, characters stand on (0, 0) and face right.
export const TAU = Math.PI * 2;
export const INK = '#10151c';

/* ---------- Numbers ---------- */

export const mix = (a, b, k) => a + (b - a) * k;
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// Slow living wobble, -1..1
export const wob = (t, seed = 0) => (Math.sin(t * 1.3 + seed * 5.1) + Math.sin(t * 2.17 + seed * 9.7) * 0.6 + Math.sin(t * 0.71 + seed * 3.3) * 0.8) / 2.4;

const EASE = {
  lin: (k) => k,
  in: (k) => k * k * k,
  out: (k) => 1 - (1 - k) ** 3,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  bounce: (k) => {
    const n = 7.5625, d = 2.75;
    if (k < 1 / d) return n * k * k;
    if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
    if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
    return n * (k -= 2.625 / d) * k + 0.984375;
  },
  elastic: (k) => (k === 0 || k === 1 ? k : 2 ** (-10 * k) * Math.sin((k * 10 - 0.75) * TAU / 3) + 1),
  step: (k) => (k < 1 ? 0 : 1),
};

function between(a, b, k) {
  if (typeof a === 'number') return a + (b - a) * k;
  const out = Array.isArray(a) ? [] : {};
  for (const n in a) out[n] = typeof a[n] === 'number' ? a[n] + (b[n] - a[n]) * k : (k < 1 ? a[n] : b[n]);
  return out;
}

// Value at the moment t from the list [[time, value, easing of the way to it], ...]. Values: numbers, {x, y}, arrays.
export function key(t, frames) {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [at, v, e = 'inOut'] = frames[i];
    if (t < at) {
      const [from, u] = frames[i - 1];
      return between(u, v, EASE[e]((t - from) / (at - from)));
    }
  }
  return frames[frames.length - 1][1];
}
// 0..1 inside [a, b]
export const span = (t, a, b, e = 'inOut') => EASE[e](clamp((t - a) / (b - a)));
// One hump 0-1-0 inside [a, b]
export const hump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI));

export function turn(x, y, a) {
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}

// Middle joint of two equal segments
export function joint(a, b, len, side) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const out = Math.sqrt(Math.max(0, len * len - dist * dist / 4)) * side;
  return { x: (a.x + b.x) / 2 - dy / dist * out, y: (a.y + b.y) / 2 + dx / dist * out };
}

// Rounding of a bent arm or leg that never runs past its ends, however sharp the angle is
export function bendRadius(a, m, c, want) {
  const u = Math.hypot(a.x - m.x, a.y - m.y) || 1, v = Math.hypot(c.x - m.x, c.y - m.y) || 1;
  const cos = clamp(((a.x - m.x) * (c.x - m.x) + (a.y - m.y) * (c.y - m.y)) / (u * v), -1, 1);
  return Math.min(want, Math.min(u, v) * 0.8 * Math.sqrt((1 - cos) / (1 + cos + 1e-6)));
}

/* ---------- Colour ---------- */

const parsed = new Map();
function rgb(hex) {
  let c = parsed.get(hex);
  if (!c) {
    const h = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&').slice(0) : hex;
    c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    parsed.set(hex, c);
  }
  return c;
}
const mixed = new Map();
export function blend(a, b, k) {
  const id = a + b + k.toFixed(2);
  let v = mixed.get(id);
  if (!v) {
    const p = rgb(a), q = rgb(b);
    v = '#' + p.map((x, i) => Math.round(x + (q[i] - x) * k).toString(16).padStart(2, '0')).join('');
    if (mixed.size > 4000) mixed.clear();
    mixed.set(id, v);
  }
  return v;
}
export const dark = (c, k = 0.35) => blend(c, '#120f33', k);
export const lite = (c, k = 0.35) => blend(c, '#fff6e0', k);
export const fade = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r}, ${g}, ${b}, ${clamp(a).toFixed(3)})`; };

/* ---------- Outlines ---------- */

export const P = {
  oval(x, y, rx, ry = rx, a = 0) { const p = new Path2D(); p.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, TAU); return p; },
  box(x, y, w, h, r = 0) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; },
  d(s) { return new Path2D(s); },
  poly(pts, r = 0) {
    const p = new Path2D(), n = pts.length;
    if (!r) { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }
    const [lx, ly] = pts[n - 1], [fx, fy] = pts[0];
    p.moveTo((lx + fx) / 2, (ly + fy) / 2);
    for (let i = 0; i < n; i++) { const [x, y] = pts[i], [nx, ny] = pts[(i + 1) % n]; p.arcTo(x, y, nx, ny, r); }
    p.closePath();
    return p;
  },
  // Smooth closed line through the middles of the points
  blob(pts) {
    const p = new Path2D(), n = pts.length;
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % n];
      if (!i) p.moveTo((x + pts[n - 1][0]) / 2, (y + pts[n - 1][1]) / 2);
      p.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    });
    p.closePath();
    return p;
  },
  // Closed line of round tufts through the points: fur, beard, snow
  tufts(pts, puff = 0.25) {
    const p = new Path2D(), n = pts.length;
    p.moveTo(pts[0][0], pts[0][1]);
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % n], dx = nx - x, dy = ny - y;
      p.quadraticCurveTo((x + nx) / 2 + dy * puff, (y + ny) / 2 - dx * puff, nx, ny);
    });
    p.closePath();
    return p;
  },
  // Open line: 2 points, or a quadratic curve through a control point
  line(...v) {
    const p = new Path2D();
    p.moveTo(v[0], v[1]);
    if (v.length === 6) p.quadraticCurveTo(v[2], v[3], v[4], v[5]);
    else if (v.length === 8) p.bezierCurveTo(v[2], v[3], v[4], v[5], v[6], v[7]);
    else for (let i = 2; i < v.length; i += 2) p.lineTo(v[i], v[i + 1]);
    return p;
  },
};

/* ---------- Brush ---------- */

// light: { x, y } points where the light comes from; shade is the colour of the shadow side with its strength,
// rim is the colour of the back light that comes from the direction { rx, ry }.
export const LIGHT = { x: -12, y: -11, shade: '#17123f', depth: 0.34, rim: null, rx: 7, ry: -2 };

// Light spots are stamped from one small picture per colour: far cheaper than a new gradient for every bulb
const spots = new Map();
function spot(color) {
  let c = spots.get(color);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, fade(color, 1)); g.addColorStop(0.35, fade(color, 0.45)); g.addColorStop(1, fade(color, 0));
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    spots.set(color, c);
  }
  return c;
}

export function brush(ctx, light) {
  const L = { ...LIGHT, ...light };

  // Part of the shape that the shifted shape does not cover: a crescent of shadow or light
  function crescent(path, dx, dy, color) {
    const p = new Path2D();
    p.rect(-6000, -6000, 12000, 12000);
    p.addPath(path);
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = color;
    ctx.fill(p, 'evenodd');
    ctx.restore();
  }

  const b = {
    ctx, L,
    // Filled shape with a shadow side, a rim of light and an ink outline
    solid(path, fill, { ink = 6, shade = 1, rim = shade ? 1 : 0, inside, inkColor = INK } = {}) {
      if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
      const s = shade && L.depth, r = rim && L.rim;
      if (s || r || inside) {
        ctx.save();
        ctx.clip(path);
        if (inside) inside();
        if (s) crescent(path, L.x * shade, L.y * shade, fade(L.shade, L.depth));
        if (r) crescent(path, -L.rx * rim, -L.ry * rim, L.rim);
        ctx.restore();
      }
      if (ink) { ctx.strokeStyle = inkColor; ctx.lineWidth = ink; ctx.stroke(path); }
    },
    flat(path, fill) { ctx.fillStyle = fill; ctx.fill(path); },
    line(color, width, ...v) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(P.line(...v)); },
    stroke(path, color, width) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(path); },
    // Outlined bar or tube along a line
    bar(color, width, ...v) {
      const p = P.line(...v);
      b.stroke(p, INK, width + 12);
      b.stroke(p, dark(color, 0.35), width);
      ctx.save(); ctx.translate(L.x * width * 0.012, L.y * width * 0.012); b.stroke(p, color, width * 0.62); ctx.restore();
    },
    // Arm or leg: two segments with a soft joint and a lit side
    limb(a, m, c, width, color) {
      const p = new Path2D();
      p.moveTo(a.x, a.y);
      const r = bendRadius(a, m, c, width * 0.7);
      p.arcTo(m.x, m.y, c.x, c.y, r);
      p.lineTo(c.x, c.y);
      b.stroke(p, INK, width + 12);
      b.stroke(p, dark(color, 0.36), width);
      const o = width * 0.013;
      ctx.save(); ctx.translate(L.x * o, L.y * o); b.stroke(p, color, width * 0.68); ctx.restore();
      if (L.rim) { ctx.save(); ctx.translate(L.rx * width * 0.055, L.ry * width * 0.055); b.stroke(p, L.rim, Math.max(3, width * 0.09)); ctx.restore(); }
    },
    // Additive light spot
    glow(x, y, r, color, a = 0.5, ry = r) {
      if (a <= 0 || r <= 0) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= Math.min(1, a);
      ctx.drawImage(spot(color), x - r, y - ry, r * 2, ry * 2);
      ctx.restore();
    },
    // Neon tube: coloured halo, bright body, white core
    neon(path, color, width = 8, power = 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [w, a] of [[6, 0.07], [4, 0.1], [2.5, 0.18]]) b.stroke(path, fade(color, a * power), width * w);
      ctx.restore();
      b.stroke(path, blend('#26364a', color, clamp(power)), width);
      b.stroke(path, blend(color, '#ffffff', 0.75 * clamp(power)), width * 0.4);
    },
    at(x, y, a, fn, sx = 1, sy = sx) { ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); if (sx !== 1 || sy !== 1) ctx.scale(sx, sy); fn(); ctx.restore(); },
    alpha(a, fn) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(a); fn(); ctx.restore(); },
    // Soft contact shadow on the floor
    ground(x, y, rx, ry = rx * 0.16, a = 0.4) {
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, `rgba(6, 6, 26, ${a})`); g.addColorStop(0.6, `rgba(6, 6, 26, ${a * 0.6})`); g.addColorStop(1, 'rgba(6, 6, 26, 0)');
      ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
    },
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  return b;
}

/* ---------- Scenery helpers ---------- */

export function grad(ctx, x0, y0, x1, y1, ...stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([k, c]) => g.addColorStop(k, c));
  return g;
}

// Measuring text is slow, so the width of every text is kept. Forget the widths when a web font arrives.
const widths = new Map();
export const forgetWidths = () => { widths.clear(); forgetSigns(); };
function widthOf(ctx, text, weight, font) {
  const id = `${weight}|${font}|${text}`;
  let w = widths.get(id);
  if (w === undefined) { ctx.font = `${weight} 100px ${font}`; w = ctx.measureText(text).width / 100; if (widths.size > 500) widths.clear(); widths.set(id, w); }
  return w;
}

// Text that shrinks to the given width
export function label(ctx, text, x, y, { size = 60, max = 1e9, font = 'system-ui, sans-serif', weight = 700, color = '#fff', align = 'center', base = 'middle', min = 12 } = {}) {
  ctx.save();
  const w = widthOf(ctx, text, weight, font) * size;
  const s = Math.round(w > max ? Math.max(min, size * max / w) : size);
  ctx.font = `${weight} ${s}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = base; ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
  return { size: s, width: Math.min(w, max) };
}

// Neon letters. Wide soft strokes around letters are the slowest thing to draw, so every inscription is painted once
// and then stamped with its brightness p. halo: [[width, alpha], ...], body and core: [width, colour] of the tube.
const signs = new Map();
function forgetSigns() { for (const s of signs.values()) s.c.width = 0; signs.clear(); }
export function neonText(ctx, text, x, y, { size, color, font = '"Arial Black", system-ui, sans-serif', weight = 900, halo = [[34, 0.07], [20, 0.12], [11, 0.25]], body = 7, core = 2.6, fill = null, p = 1 } = {}) {
  const id = [text, Math.round(size), color, font, body, fill].join('|');
  let s = signs.get(id);
  if (!s) {
    const Q = 1.5, pad = halo[0][0] + size * 0.45, w = widthOf(ctx, text, weight, font) * size + pad * 2, h = size * 1.5 + pad * 2, c = document.createElement('canvas');
    c.width = Math.ceil(w * Q); c.height = Math.ceil(h * Q);
    const k = c.getContext('2d'); k.scale(Q, Q); k.font = `${weight} ${size}px ${font}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round';
    k.globalCompositeOperation = 'lighter';
    for (const [lw, a] of halo) { k.strokeStyle = fade(color, a); k.lineWidth = lw; k.strokeText(text, w / 2, h / 2); }
    k.globalCompositeOperation = 'source-over';
    if (body) { k.strokeStyle = color; k.lineWidth = body; k.strokeText(text, w / 2, h / 2); }
    if (core) { k.strokeStyle = 'rgba(255, 255, 255, .92)'; k.lineWidth = core; k.strokeText(text, w / 2, h / 2); }
    if (fill) { k.fillStyle = fill; k.fillText(text, w / 2, h / 2); }
    s = { c, w, h };
    if (signs.size > 12) forgetSigns();
    signs.set(id, s);
  }
  ctx.save(); ctx.globalAlpha *= clamp(p); ctx.drawImage(s.c, x - s.w / 2, y - s.h / 2, s.w, s.h); ctx.restore();
}

// View through a camera that looks at (x, y)
export function camera(ctx, { x = 540, y = 960, zoom = 1, rot = 0, shake = 0 } = {}, t, fn) {
  ctx.save();
  ctx.translate(540 + Math.sin(t * 61) * shake, 960 + Math.cos(t * 47) * shake);
  if (rot) ctx.rotate(rot);
  ctx.scale(zoom, zoom);
  ctx.translate(-x, -y);
  fn();
  ctx.restore();
}

// Falling snow over the whole tall frame; depth 0 far .. 1 close to the camera
export function snow(ctx, t, { n = 60, depth = 0.4, wind = 20, speed = 1, seed = 1, alpha = 0.9, color = '#ffffff' } = {}) {
  ctx.save();
  const H = 2520, W = 1240;
  for (let i = 0; i < n; i++) {
    const a = rnd(i + seed * 97), q = rnd(i * 3 + seed * 31), z = 0.6 + rnd(i * 7 + seed) * 0.8;
    const r = mix(2.2, 11, depth) * z, v = mix(60, 300, depth) * z * speed;
    let y = (a * H + t * v) % H; if (y < 0) y += H;
    let x = (q * W + t * wind * (1 + depth * 2) * z + Math.sin(t * (0.6 + a) + i) * mix(12, 40, depth)) % W; if (x < 0) x += W;
    ctx.globalAlpha = alpha * (depth > 0.7 ? 0.45 : 0.55 + 0.45 * a);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x - 80, y - 300, r, 0, TAU); ctx.fill();
    if (depth > 0.7) { ctx.globalAlpha *= 0.35; ctx.beginPath(); ctx.arc(x - 80, y - 300, r * 1.7, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

export function stars(ctx, t, { n = 90, top = -240, bottom = 1100, seed = 5 } = {}) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = rnd(i + seed) * 1080, y = mix(top, bottom, rnd(i * 5 + seed)), r = 1.2 + rnd(i * 11 + seed) * 2.6;
    ctx.globalAlpha = (0.35 + 0.65 * rnd(i * 13)) * (0.75 + 0.25 * Math.sin(t * (1 + rnd(i) * 2) + i));
    ctx.fillStyle = i % 7 ? '#e9f1ff' : '#ffe6b8';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
