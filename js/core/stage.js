// The canvas: a vertical frame 1080x1920 that grows up and down to 2400 on tall phones.
export const W = 1080, H = 1920, TALL = 2400;

export function fit(vw, vh) {
  const scale = Math.min(vw / W, vh / H);
  const height = Math.min(TALL, Math.round(vh / scale * 1000) / 1000);
  return { scale, x: (vw - W * scale) / 2, y: Math.max(0, Math.round((vh - height * scale) / 2 * 1000) / 1000), height };
}

export function createStage(canvas, { size, dpr } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const layers = new Map();
  const slow = { sum: 0, n: 0 };
  let f, px, frozen = false;
  let density = Math.min(2, dpr ?? globalThis.devicePixelRatio ?? 1);
  const box = size ?? (() => [innerWidth, innerHeight]);

  function resize() {
    if (frozen) return;
    f = fit(...box());
    px = f.scale * density;
    canvas.width = Math.round(W * px);
    canvas.height = Math.round(f.height * px);
    Object.assign(canvas.style, { left: `${f.x}px`, top: `${f.y}px`, width: `${W * f.scale}px`, height: `${f.height * f.scale}px` });
    // An iPhone gives the memory of a canvas back only when its size becomes zero
    for (const l of layers.values()) l.width = 0;
    layers.clear();
  }

  const stage = {
    ctx,
    get fit() { return f; },
    resize,
    // While the phone keyboard is open the frame keeps its size
    freeze(on) { frozen = on; if (!on) resize(); },
    // Start of a frame: logical coordinates, (0, 0) is the corner of the safe 1080x1920 area
    begin() {
      ctx.setTransform(px, 0, 0, px, 0, (f.height - H) / 2 * px);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    },
    // Scenery that does not move inside: painted once in world coordinates, then copied. quality > 1 for zooms.
    layer(c, id, x, y, w, h, paint, quality = 1) {
      let l = layers.get(id);
      if (!l) {
        l = document.createElement('canvas');
        const q = px * quality;
        l.width = Math.max(1, Math.ceil(w * q)); l.height = Math.max(1, Math.ceil(h * q));
        const lc = l.getContext('2d');
        lc.setTransform(q, 0, 0, q, -x * q, -y * q);
        lc.lineCap = 'round'; lc.lineJoin = 'round';
        paint(lc);
        if (layers.size >= 26) { const old = layers.keys().next().value; layers.get(old).width = 0; layers.delete(old); }
      } else layers.delete(id);
      layers.set(id, l);
      c.drawImage(l, x, y, w, h);
    },
    // Client point to logical point
    point(cx, cy) { const r = canvas.getBoundingClientRect(); return { x: (cx - r.left) / f.scale, y: (cy - r.top) / f.scale - (f.height - H) / 2 }; },
    // Slow phone: fewer pixels instead of fewer frames
    spent(ms) {
      slow.sum += ms;
      if (++slow.n < 60) return;
      const mean = slow.sum / slow.n;
      slow.sum = slow.n = 0;
      if (mean > 22 && density > 1) { density = density > 1.5 ? 1.5 : 1; const keep = frozen; frozen = false; resize(); frozen = keep; }
    },
  };
  resize();
  return stage;
}
