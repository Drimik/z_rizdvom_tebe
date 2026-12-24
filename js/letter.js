// The beginning: a sealed letter on Santa's desk, the hand that writes the viewer's name, the questions, the paper plane.
// The picture is on the canvas; a real transparent <input> and <button>s lie exactly over it.
import { P, TAU, brush, blend, clamp, ease, hump, key, label, mix, span, wob } from './core/draw.js';
import { H } from './core/stage.js';
import { HINTS, QUESTIONS, UI, VERDICTS } from './content.js';
import {
  DESK, FOLD, HAND, SHEET, candle, candleGlow, drawAnswer, drawBubble, drawDeer, drawDust, drawEnvelope, drawGlyph, drawHand, drawInkwell, drawPlane, drawPrint, drawStamp,
  forgetGlyphs, glyph, glyphAt, measure, moonlight, morphPlane, motes, paintDesk, paintEdge, paintNight, paintProps, paintSheet, steam,
} from './art/quill.js';

const SLOTS = [0, 1240, 2480, 3720], MOVE = 1.2, WRITE = 1.15, OPEN = 2.7, FLY = 2.2;
const INKS = ['#3f63d8', '#1b2350'];
const LINE = { x: 134, y: 622, w: 812 }, DONE = { x: 118, y: 706, w: 344, h: 172 }, WELL = { x: 906, y: 812 };
const NO = { x: 612, w: 340 }, YES = { x: 128, w: 340 };
const MAX = 20;
// Letters whose pen paths are found in advance, one per frame
const WARM_UP = [...new Set(Object.values(QUESTIONS).join('') + Object.values(VERDICTS).join('') + 'абвгґдеєжзиіїйклмнопрстуфхцчшщьюяАБВГДЕЄЖЗІЇЙКЛМНОПРСТУФХЦЧШЮЯ')].filter((c) => c !== ' ');
const segmenter = new Intl.Segmenter('uk', { granularity: 'grapheme' });
const split = (s) => Array.from(segmenter.segment(s), (x) => x.segment);
const el = (tag, cls, attrs = {}, text = '') => { const e = document.createElement(tag); e.className = cls; for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; };

// How far the sheet has to go up (or down) so that the line and the button stay between the edges of the visible part.
// visible: { top, height } in CSS px, fit: from the stage. Returns logical units
export function keyboardLift(visible, fit) {
  const logical = (y) => (y - fit.y) / fit.scale - (fit.height - H) / 2;
  const top = logical(visible.top), bottom = logical(visible.top + visible.height);
  let lift = Math.max(0, DONE.y + DONE.h + 18 - bottom);
  const line = LINE.y - 150;
  if (line - lift < top + 10) lift = line - top - 10;
  return Math.round(lift);
}

export function createLetter({ root, stage, send, sfx = { play() {} }, unlock = () => {} }) {
  let now = null, dead = false, frames = 0;
  let step = 'cover', path = null, slot = 0, len = SLOTS[3] + 1560, last = 3;
  let openAt = null, pressAt = -9, planeAt = null, flown = false;
  let cam = 0, move = null, lift = 0, liftTo = 0, shake = -9;
  const pen = { x: 1500, y: 2300, up: 1, job: null, k: 0, way: null, q: [], idle: 0, turn: 0 };
  const texts = [], strokes = [];
  const asked = [];
  let answers = null, stamp = null, smile = null;
  let letters = [], size = 176, sinceDip = 0, dip = 0, lastPen = -9;
  let empty = null, hintAt = -99, nameLocked = false, ready = false, doneK = 0;
  const once = new Set();
  const play = (name, opts) => { try { sfx.play(name, opts); } catch { /* sound must not stop the letter */ } };

  /* ---------- Controls ---------- */

  const box = el('div', 'lt');
  const cover = el('button', 'lt-hit lt-cover', { type: 'button', 'aria-label': UI.open });
  const form = el('form', 'lt-form', { novalidate: '', autocomplete: 'on' });
  const id = 'lt-name-' + Math.random().toString(36).slice(2, 7);
  const input = el('input', 'lt-hit lt-name', { id, name: 'given-name', type: 'text', autocomplete: 'given-name', autocapitalize: 'words', autocorrect: 'off', spellcheck: 'false', maxlength: '60', enterkeyhint: 'done' });
  const done = el('button', 'lt-hit lt-done', { type: 'submit' }, UI.done);
  const yes = el('button', 'lt-hit lt-yes', { type: 'button' }, UI.yes), no = el('button', 'lt-hit lt-no', { type: 'button' }, UI.no);
  const said = el('p', 'lt-sr', { 'aria-live': 'polite' });
  form.append(el('label', 'lt-sr', { for: id }, QUESTIONS.name), input, done);
  box.append(cover, form, yes, no, said);
  for (const e of [input, done, yes, no]) e.hidden = true;
  root.append(box);

  let boxCss = '';
  function layout() {
    const f = stage.fit, r = root.getBoundingClientRect(), css = `${f.x - r.left}|${f.y - r.top}|${f.scale}|${f.height}`;
    if (css === boxCss) return;
    boxCss = css;
    Object.assign(box.style, { left: `${f.x - r.left}px`, top: `${f.y - r.top}px`, width: `${1080 * f.scale}px`, height: `${f.height * f.scale}px` });
  }
  const placed = new Map();
  // Puts a control over a rectangle of the screen in logical units
  function put(e, x, y, w, h) {
    const f = stage.fit, s = f.scale, css = `${(x * s).toFixed(1)}|${((y + (f.height - H) / 2) * s).toFixed(1)}|${(w * s).toFixed(1)}|${(h * s).toFixed(1)}`;
    if (placed.get(e) === css) return;
    placed.set(e, css);
    const [a, b, c, d] = css.split('|');
    Object.assign(e.style, { transform: `translate(${a}px, ${b}px)`, width: `${c}px`, height: `${d}px` });
  }

  // One event for one step, however fast the taps are
  function emit(event, key) { if (dead || once.has(key)) return false; once.add(key); send(event); return true; }

  cover.addEventListener('click', () => {
    if (openAt !== null) return;
    openAt = now ?? 0; cover.hidden = true;
    try { unlock(); } catch { /* no sound then */ }
    play('seal');
    emit('open', 'open');
  });

  const clean = () => { const s = input.value.replace(/\s+/g, ' ').replace(/^ /, ''); const g = split(s.normalize('NFC')); if (g.length) g[0] = g[0].toLocaleUpperCase('uk'); return g; };
  function typed(e) {
    if (nameLocked) return;
    let g = clean();
    if (g.length > MAX) { g = g.slice(0, MAX); if (!e?.isComposing) input.value = g.join(''); }
    syncLetters(g);
    if (g.length) hintAt = -99;
  }
  input.addEventListener('input', typed);
  input.addEventListener('change', typed);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (step !== 'name' || nameLocked || !ready) return;
    typed();
    empty = 'asked';
    send({ type: 'nameDone', name: input.value });
  });

  function choose(answer) {
    if (!answers || answers.choice || !answers.ready || (step !== 'q1' && step !== 'q2')) return;
    answers.choice = answer; answers.at = now;
    yes.hidden = no.hidden = true;
    play('tap');
    const r = answer === 'yes' ? YES : NO, a = answers;
    pen.q.length = 0;
    pen.q.push(stroke(ring(r.x + r.w / 2, a.y + 96, r.w / 2 + 34, 128), 0.5, 11, '#c01f35'));
    emit(answer, step);
  }
  yes.addEventListener('click', () => choose('yes'));
  no.addEventListener('click', () => choose('no'));

  /* ---------- Phone keyboard ---------- */

  const vv = globalThis.visualViewport;
  let focused = false, thaw = 0, full = innerHeight;
  // Visible part of the window in CSS px; the test calls it directly
  function setVisible(height, top = 0) { liftTo = focused ? keyboardLift({ top, height }, stage.fit) : 0; }
  function seen() {
    if (focused) { if (scrollY || scrollX) scrollTo(0, 0); setVisible(vv?.height ?? innerHeight, vv?.offsetTop ?? 0); } else if (!thaw) full = innerHeight;
  }
  // The frame gets its size back only when the keyboard has gone, otherwise the picture would jump
  function release(tries = 0) {
    clearTimeout(thaw);
    const back = (vv?.height ?? innerHeight) >= full * 0.92;
    if (back || tries > 14) { thaw = 0; stage.freeze(false); return; }
    thaw = setTimeout(() => release(tries + 1), 100);
  }
  const focus = () => { focused = true; clearTimeout(thaw); thaw = 0; stage.freeze(true); seen(); scrollTo(0, 0); };
  const blur = () => { if (!focused) return; focused = false; liftTo = 0; scrollTo(0, 0); thaw = setTimeout(() => release(), 60); };
  input.addEventListener('focus', focus); input.addEventListener('blur', blur);
  vv?.addEventListener('resize', seen); vv?.addEventListener('scroll', seen); addEventListener('resize', seen);

  /* ---------- Pen ---------- */

  // A job: { dur, at(k) -> world point { x, y, up }, start, on(k), end, rate() }. No `at`: the hand only waits.
  const call = (fn) => ({ dur: 0, end: fn });
  const hold = (dur, start) => ({ dur, start });

  function text(str, { x, y, px, max = 800, gap = 0.96, center = false, wrap = true, dur = WRITE }) {
    const lines = [''];
    const width = (s, z) => split(s).reduce((w, c) => w + measure(c), 0) * z;
    for (const word of str.split(' ')) { const next = lines.at(-1) ? lines.at(-1) + ' ' + word : word; if (wrap && lines.at(-1) && width(next, px) > max) lines.push(word); else lines[lines.length - 1] = next; }
    const z = Math.min(px, ...lines.map((l) => px * max / width(l, px))), jobs = [], signs = [];
    lines.forEach((l, i) => {
      let cx = center ? 540 - width(l, z) / 2 : x;
      for (const ch of split(l)) { const g = glyph(ch); if (g.pts.length) signs.push({ g, x: cx, y: y + i * z * gap, size: z, k: 0, at: 0 }); cx += g.adv * z; }
    });
    texts.push(...signs);
    const total = signs.reduce((s, q) => s + q.g.len + 0.5, 0);
    for (const s of signs) jobs.push({ dur: dur * (s.g.len + 0.35) / total, way: dur * 0.15 / total, sound: 1, at: (k) => { const p = glyphAt(s.g, k); return { x: s.x + p.x * z, y: s.y + p.y * z, up: p.up * 0.5 }; }, on: (k) => { s.k = k; s.at = now; } });
    return jobs;
  }

  function stroke(pts, dur, width = 9, color = INKS[1]) {
    const s = { pts, k: 0, width, color };
    return { dur, sound: 1, start: () => strokes.push(s), at: (k) => { const i = k * (pts.length - 1), a = pts[Math.floor(i)], b = pts[Math.min(pts.length - 1, Math.floor(i) + 1)], m = i % 1; return { x: mix(a.x, b.x, m), y: mix(a.y, b.y, m), up: 0 }; }, on: (k) => { s.k = k; } };
  }
  const ring = (cx, cy, rx, ry, turns = 1.14, from = -2.2) => Array.from({ length: 49 }, (_, i) => { const a = from + i / 48 * TAU * turns, r = 1 + i / 48 * 0.07 + Math.sin(i * 0.5) * 0.012; return { x: cx + Math.cos(a) * rx * r, y: cy + Math.sin(a) * ry * r }; });
  const curve = (...v) => Array.from({ length: 25 }, (_, i) => { const k = i / 24, q = 1 - k; return { x: q * q * v[0] + 2 * q * k * v[2] + k * k * v[4], y: q * q * v[1] + 2 * q * k * v[3] + k * k * v[5] }; });

  /* ---------- The name ---------- */

  function syncLetters(g) {
    const live = letters.filter((l) => !l.dead);
    let a = 0, b = 0;
    while (a < g.length && a < live.length && live[a].ch === g[a]) a++;
    while (b < g.length - a && b < live.length - a && live[live.length - 1 - b].ch === g[g.length - 1 - b]) b++;
    const drop = live.slice(a, live.length - b), add = g.slice(a, g.length - b).map((ch) => ({ ch, g: glyph(ch), k: 0, at: 0, dead: false, cut: 0, fade: 1, w: 0 }));
    for (const l of drop) { l.dead = true; if (l.k < 0.05) { l.cut = 1; l.fade = 0; } }
    const after = live[live.length - b];
    if (after) letters.splice(letters.indexOf(after), 0, ...add); else letters.push(...add);
    letters = letters.filter((l) => !(l.dead && l.fade <= 0));
  }
  // Letters stand one after another; a long name shrinks to the line
  function setLetters(dt) {
    let sum = 0;
    for (const l of letters) { if (l.dead && l.cut >= 1) l.fade = Math.max(0, l.fade - dt / 0.28); sum += l.g.adv * (l.dead ? ease(l.fade) : 1); }
    letters = letters.filter((l) => !(l.dead && l.fade <= 0));
    const goal = Math.min(176, LINE.w / Math.max(0.1, sum));
    size += (goal - size) * (1 - Math.exp(-dt * 14)); if (goal < size && size - goal < 0.4) size = goal;
    let x = LINE.x;
    for (const l of letters) { l.x = x; x += l.g.adv * size * (l.dead ? ease(l.fade) : 1); }
    return x;
  }
  const pending = () => letters.filter((l) => (l.dead ? l.cut < 1 : l.k < 1)).length;
  const nameRate = () => (nameLocked ? 2.4 : 1) * (1 + Math.max(0, pending() - 1) * 0.6);

  function nameJob() {
    const cut = letters.find((l) => l.dead && l.cut < 1);
    if (cut) return { dur: 0.17, way: 0.09, sound: 1, rate: nameRate, at: (k) => ({ x: cut.x + cut.g.adv * size * (0.05 + 0.9 * k), y: LINE.y - size * (0.2 + 0.17 * Math.cos(k * Math.PI * 3)), up: 0 }), on: (k) => { cut.cut = k; } };
    const l = letters.find((q) => !q.dead && q.k < 1);
    if (l && !l.g.pts.length) return { dur: 0.05, way: 0.05, rate: nameRate, at: () => ({ x: l.x + l.g.adv * size / 2, y: LINE.y - 20, up: 0.6 }), on: (k) => { l.k = k; } };
    if (l) return { dur: 0.2 + Math.min(0.22, l.g.len * 0.07), sound: 2, rate: nameRate, at: (k) => { const p = glyphAt(l.g, k); return { x: l.x + p.x * size, y: LINE.y + p.y * size, up: p.up }; }, on: (k) => { l.k = k; l.at = now; if (k >= 1) sinceDip++; } };
    if (sinceDip >= 5 && pen.idle > 0.55 && !nameLocked) {
      sinceDip = 0;
      return { dur: 0.75, way: 0.42, rate: () => (pending() ? 4 : 1), at: (k) => ({ x: WELL.x + Math.sin(k * 14) * 7, y: WELL.y - 30 - Math.abs(Math.cos(k * Math.PI * 2)) * 36, up: 0.25 }), on: (k) => { dip = hump(k, 0, 1); }, start: () => play('tap', { gain: 0.35, rate: 1.7 }) };
    }
    return null;
  }

  function rest() {
    if (planeAt !== null || !ready) return { x: 1500, y: 2300 };
    if (step === 'name' && slot === 0 && !move) {
      const l = letters.at(-1), x = l ? l.x + l.g.adv * size : LINE.x;
      return { x: Math.min(x + 26, 1000), y: LINE.y - 34 - cam };
    }
    return { x: 850, y: 1390 };
  }

  function writeOn(dt) {
    let left = Math.min(dt, 0.5);
    for (let guard = 0; guard < 90 && left > 0; guard++) {
      if (!pen.job) {
        pen.job = (nameLocked && pending() ? nameJob() : null) ?? pen.q.shift() ?? (step === 'name' && ready ? nameJob() : null);
        pen.k = 0; pen.way = null;
        if (!pen.job) break;
        pen.job.start?.();
        if (pen.job.at) { const to = pen.job.at(0), d = Math.hypot(to.x - pen.x, to.y - cam - pen.y); pen.way = { x: pen.x, y: pen.y, up: pen.up, k: 0, dur: pen.job.way ?? clamp(d / 2400, 0.05, 0.34) }; if (d > 420) pen.way.dur = Math.max(pen.way.dur, 0.26); }
      }
      const j = pen.job, rate = j.rate?.() ?? 1;
      if (pen.way) {
        const w = pen.way, need = w.dur * (1 - w.k) / rate, use = Math.min(left, need), to = j.at(0);
        w.k = need <= left ? 1 : w.k + use * rate / w.dur; left -= use;
        const e = ease(w.k), far = clamp(Math.hypot(to.x - w.x, to.y - cam - w.y) / 160);
        pen.x = mix(w.x, to.x, e); pen.y = mix(w.y, to.y - cam, e); pen.up = Math.max(mix(w.up, to.up, e), Math.sin(w.k * Math.PI) * 0.8 * far);
        pen.idle = 0;
        if (w.k < 1) return;
        pen.way = null;
        if (j.sound === 2 || (j.sound && now - lastPen > 0.12)) { play('pen', { gain: 0.8, rate: 0.9 + Math.sin(pen.x) * 0.12, pan: (pen.x - 540) / 1100 }); lastPen = now; }
      }
      const need = j.dur * (1 - pen.k) / rate, use = Math.min(left, need);
      pen.k = need <= left ? 1 : pen.k + use * rate / j.dur; left -= use;
      j.on?.(pen.k);
      if (j.at) { const p = j.at(pen.k); pen.x = p.x; pen.y = p.y - cam; pen.up = p.up; pen.idle = 0; } else drift(use);
      if (pen.k < 1) return;
      pen.job = null; j.end?.();
      if (j.dur === 0) left -= 1e-6;
    }
    drift(left);
  }
  // Nothing to write: the hand goes to its place and breathes
  function drift(dt) {
    pen.idle += dt;
    const r = rest(), wait = pen.idle < 0.12 && step === 'name' ? 0 : 1, k = (1 - Math.exp(-dt * (planeAt !== null ? 4 : 6))) * wait;
    pen.x += (r.x - pen.x) * k; pen.y += (r.y - pen.y) * k; pen.up += ((empty === 'tap' ? 0 : 0.85) - pen.up) * k;
  }

  /* ---------- Story ---------- */

  const go = (n) => { slot = n; move = { from: cam, to: SLOTS[n], at: now }; play('paper', { gain: 0.5 }); };

  function ask(name) {
    const y = SLOTS[slot], short = QUESTIONS[name].length < 12;
    const jobs = text(QUESTIONS[name], short ? { x: 128, y: y + 470, px: 250 } : { x: 128, y: y + 370, px: 164 });
    pen.q.push(...jobs, call(() => { said.textContent = QUESTIONS[name]; }));
    answers = { y: y + (short ? 690 : 860), at: 0, ready: false, choice: null, from: null };
    asked.push(answers);
    pen.q.push(call(() => { answers.from = now; answers.ready = true; yes.hidden = no.hidden = false; }));
  }

  function finish() {
    const y = SLOTS[slot], words = VERDICTS[path];
    said.textContent = words;
    pen.q.push(...text(words, path === 'yes-yes' ? { x: 0, y: y + 520, px: 230, center: true, max: 800, dur: 1.1 } : { x: 0, y: y + 540, px: 250, center: true, max: 800, dur: 0.8 }));
    pen.q.push(call(() => { stampOrSmile(y); }));
  }
  let leaveAt = null;
  function stampOrSmile(y) {
    leaveAt = now + 1.65;
    if (path === 'yes-yes') { stamp = { at: now + 0.1, x: 700, y: y + 1010, hit: false }; pen.q.push(hold(9)); return; }
    const cx = 520, cy = y + 960;
    smile = { x: cx, y: cy, at: Infinity };
    pen.q.push(
      stroke(ring(cx, cy, 168, 160, 1.06), 0.3, 12), stroke(ring(cx - 58, cy - 36, 42, 47, 1.05), 0.14, 9), stroke(ring(cx + 62, cy - 38, 42, 47, 1.05), 0.14, 9),
      { ...stroke(curve(cx - 62, cy + 72, cx + 6, cy + 48, cx + 68, cy + 78), 0.12, 11), end: () => { smile.at = now; play('shh', { gain: 0.35, rate: 0.7 }); } }, hold(9));
    leaveAt = now + 2;
  }

  function setState(state) {
    if (dead || !state) return;
    const next = state.step;
    path = state.path ?? path;
    if (next === step) return;
    const from = step;
    step = next;
    if (next === 'name') { if (openAt === null) { openAt = (now ?? 0) - OPEN; cover.hidden = true; } once.add('open'); return; }
    if (from === 'name') {
      nameLocked = true; empty = null; hintAt = -99; input.hidden = done.hidden = true; input.blur(); blur();
      // The pen finishes the name first, then underlines it
      setLetters(0); // letters that came in this very frame get their places first
      const under = letters.filter((l) => !l.dead).at(-1), x = under ? Math.min(960, under.x + under.g.adv * size) : 500;
      pen.q.push(stroke(curve(x + 10, LINE.y + 40, mix(LINE.x, x, 0.6), LINE.y + 84, LINE.x + 10, LINE.y + 56), 0.24, 9, '#c01f35'));
    }
    if (next === 'q1' || next === 'q2' || next === 'verdict') {
      const n = slot + 1;
      if (next === 'verdict') { last = n; len = SLOTS[n] + 1560; }
            pen.q.push(hold(from === 'name' ? 0.05 : 0.12), hold(MOVE * 0.9, () => go(n)), call(() => (next === 'verdict' ? finish() : ask(next))));
    }
  }

  /* ---------- Picture ---------- */

  const ink = (at) => blend(INKS[0], INKS[1], clamp((now - at) / 0.9));

  function sheet(ctx, y0, y1) {
    const part = 940;
    for (let i = Math.max(0, Math.floor(y0 / part)); i * part < Math.min(y1, len + 40); i++) warm(ctx, i);
    stage.layer(ctx, 'lt-edge', -60, SLOTS[1] - 200, 1200, 2700, (c) => paintEdge(c, SLOTS));
  }
  function warm(ctx, i) { const part = 940, tail = (i + 1) * part > SLOTS[2] + 900; stage.layer(ctx, `lt-s${i}${tail ? '-' + last : ''}`, -60, i * part, 1200, part + 2, (c) => paintSheet(c, len, SLOTS, last)); }

  function writing(ctx, t, y0, y1) {
    const b = brush(ctx);
    for (const s of texts) if (s.y > y0 - 60 && s.y < y1 + 200) drawGlyph(ctx, s.g, s.x, s.y, s.size, s.k, ink(s.at));
    if (y0 < 1000) nameLine(ctx, b, t);
    for (const a of asked) if (a.from !== null) {
      const c = a.choice ? clamp((now - a.at) / 0.4) : 0, pop = (d) => span(now, a.from + d, a.from + d + 0.4, 'back');
      drawAnswer(ctx, t, { ...YES, y: a.y, h: 192, text: UI.yes, color: '#58c08a', seed: 3, k: pop(0), pale: a.choice === 'no' ? c : 0, press: a.choice === 'yes' ? hump(now, a.at, a.at + 0.25) : 0 });
      drawAnswer(ctx, t, { ...NO, y: a.y, h: 192, text: UI.no, color: '#ff8a80', seed: 8, k: pop(0.1), pale: a.choice === 'yes' ? c : 0, press: a.choice === 'no' ? hump(now, a.at, a.at + 0.25) : 0 });
    }
    for (const s of strokes) {
      const n = s.k * (s.pts.length - 1), p = new Path2D(); p.moveTo(s.pts[0].x, s.pts[0].y);
      for (let i = 1; i <= n; i++) p.lineTo(s.pts[i].x, s.pts[i].y);
      const a = s.pts[Math.floor(n)], z = s.pts[Math.min(s.pts.length - 1, Math.floor(n) + 1)]; p.lineTo(mix(a.x, z.x, n % 1), mix(a.y, z.y, n % 1));
      if (s.k > 0) b.stroke(p, s.color, s.width);
    }
    if (smile) eyes(b, t);
    if (stamp?.hit) drawPrint(ctx, stamp.x, stamp.y, 150, 1);
  }

  // The face rolls its eyes and sighs
  function eyes(b, t) {
    const u = now - smile.at; if (u < 0) return;
    const p = key(u, [[0, { x: 0, y: 14 }], [0.16, { x: -17, y: 2 }], [0.34, { x: -9, y: -18 }], [0.52, { x: 9, y: -20 }], [0.95, { x: 11, y: -20 }], [1.2, { x: 0, y: 6 }]]);
    for (const s of [-58, 62]) b.flat(P.oval(smile.x + s + p.x, smile.y - 37 + p.y, 16, 18), INKS[1]);
    const k = clamp((u - 0.3) / 0.9);
    if (k > 0 && k < 1) for (const i of [0, 1]) b.stroke(P.line(smile.x + 96 + k * 80, smile.y + 84 + i * 26, smile.x + 122 + k * 90, smile.y + 74 + i * 26, smile.x + 150 + k * 110, smile.y + 88 + i * 28), `rgba(27, 35, 80, ${0.7 * Math.sin(k * Math.PI)})`, 7);

  }

  function nameLine(ctx, b, t) {
    if (!ready) return;
    const end = LINE.x + LINE.w, call = !letters.length && !focused, beat = 0.5 + 0.5 * Math.sin(t * 4);
    const p = P.line(LINE.x - 8, LINE.y + 30, LINE.x + 260, LINE.y + 24, LINE.x + 520, LINE.y + 36, end + 8, LINE.y + 28);
    if (!nameLocked) { const k = call ? beat : focused ? 0.75 : 0.2; b.stroke(p, `rgba(24, 150, 145, ${0.16 + k * 0.3})`, 24); }
    ctx.save(); ctx.setLineDash([3, 17]); b.stroke(p, nameLocked ? 'rgba(27, 35, 80, .45)' : '#1b2350', 8); ctx.restore();
    for (const l of letters) {
      const c = l.dead ? '#8a3344' : ink(l.at);
      ctx.save(); ctx.globalAlpha *= l.dead ? ease(l.fade) : 1;
      drawGlyph(ctx, l.g, l.x, LINE.y, size, l.k, c);
      if (l.dead && l.cut > 0) { const z = new Path2D(); for (let i = 0; i <= 18 * l.cut; i++) { const k = i / 18, x = l.x + l.g.adv * size * (0.05 + 0.9 * k), y = LINE.y - size * (0.2 + 0.17 * Math.cos(k * Math.PI * 3)); if (i) z.lineTo(x, y); else z.moveTo(x, y); } b.stroke(z, '#8a3344', 8); }
      ctx.restore();
    }
    drawAnswer(ctx, t, { ...DONE, text: UI.done, color: letters.some((l) => !l.dead) ? '#ffcf3f' : '#d9cdb0', seed: 5, size: 104, k: doneK, pale: nameLocked ? 0.7 : 0 });
    drawInkwell(ctx, t, { ...WELL, dip });
  }

  function camera(dt) {
    let to = cam;
    if (move) { const k = span(now, move.at, move.at + MOVE, 'inOut'); to = mix(move.from, move.to, k); if (k >= 1) move = null; } else to = SLOTS[slot] + lift;
    if (!move) { lift += (liftTo - lift) * (1 - Math.exp(-dt * 12)); if (Math.abs(liftTo - lift) < 0.5) lift = liftTo; to = SLOTS[slot] + lift; } else lift = 0;
    // The hand stays where it is on the screen while the sheet goes by
    cam = to;
  }

  function deer(ctx, t) {
    const u = now - hintAt, k = u < 3.6 ? span(u, 0, 0.35, 'back') * (1 - span(u, 3.3, 3.6)) : 0, x = 850, y = 214;
    const d = { x: pen.x - x, y: pen.y + cam - y }, l = Math.hypot(d.x, d.y) || 1;
    drawDeer(ctx, t, { x, y, look: k > 0.1 ? { x: 0, y: 0.1 } : { x: d.x / l, y: d.y / l }, no: k > 0.5 && u < 1.5 ? 1 : 0, talk: k > 0.5 && u < 2.4 ? 1 : 0 });
    if (k > 0) drawBubble(ctx, t, { x: 112, y: 128, w: 560, h: 206, size: 74, k, tail: { x: 716, y: 268 }, lines: HINTS.noName.split(/ (?=не )/) });
  }

  function opening(ctx, t, u) {
    const settle = Math.sin(t * 1.1) * 0.005;
    const press = hump(now, pressAt, pressAt + 0.2), crack = clamp(u / 0.75), open = span(u, 0.42, 0.86, 'inOut'), out = span(u, 0.8, 1.35, 'out'), away = span(u, 1.3, 1.85, 'in');
    const drop = span(u, 1.3, 1.75, 'inOut'), unfold = clamp((u - 1.7) / (OPEN - 1.7));
    const pack = { x: 540, y: mix(900 - 20 - out * 430, SHEET.top + FOLD / 2, drop), w: mix(760, SHEET.right - SHEET.left, drop), h: mix(430, FOLD, drop) };
    const packed = () => { const b = brush(ctx); b.at(pack.x, pack.y, -0.03 * (1 - drop), () => { b.solid(P.box(-pack.w / 2, -pack.h / 2, pack.w, pack.h, 6), '#efdcb2', { ink: 7, shade: 0.8 }); b.stroke(P.box(-pack.w / 2 + 26, -pack.h / 2 + 26, pack.w - 52, pack.h - 52, 6), 'rgba(156, 20, 36, .4)', 6); b.stroke(P.oval(0, 0, 62), 'rgba(156, 20, 36, .45)', 6); b.line('rgba(120, 74, 50, .4)', 4, -pack.w / 2, 0, pack.w / 2, 0); }); };
    if (away < 1) {
      ctx.save(); ctx.translate(540, 900 + away * 1900 + (openAt === null ? Math.sin(t * 1.6) * 5 : 0)); ctx.rotate(-0.035 + settle + away * 0.25);
      drawEnvelope(ctx, t, { open, crack, press, glow: openAt === null ? 0.5 + 0.5 * Math.sin(t * 3.2) : 0, inside: u > 0.75 && drop <= 0 ? () => { ctx.save(); ctx.rotate(0.035 - settle); ctx.translate(-540, -900); packed(); ctx.restore(); } : null });
      ctx.restore();
    }
    if (drop > 0 && unfold <= 0) packed();
    if (unfold > 0) unroll(ctx, unfold);
  }
  // The long sheet opens panel by panel, each next one flips down over its fold
  function unroll(ctx, k) {
    const n = 5, u = k * n, i = Math.min(n - 1, Math.floor(u)), a = ease(u - i) * Math.PI, hinge = SHEET.top + FOLD * (i + 1), c = Math.cos(a), b = brush(ctx);
    ctx.save(); ctx.beginPath(); ctx.rect(-60, -300, 1200, hinge + 300); ctx.clip(); sheet(ctx, 0, hinge); ctx.restore();
    ctx.save(); ctx.translate(0, hinge); ctx.scale(1, -c || 0.01);
    if (c > 0) { b.solid(P.box(SHEET.left, 0, SHEET.right - SHEET.left, FOLD, 4), blend('#e6cf9f', '#c9a877', 1 - c), { ink: 7, shade: 0 }); b.stroke(P.box(SHEET.left + 26, 26, SHEET.right - SHEET.left - 52, FOLD - 52, 6), 'rgba(156, 20, 36, .3)', 6); } else {
      ctx.beginPath(); ctx.rect(-60, 0, 1200, FOLD); ctx.clip(); ctx.translate(0, -hinge); sheet(ctx, hinge, hinge + FOLD);
      ctx.fillStyle = `rgba(60, 24, 50, ${0.35 * (1 + c)})`; ctx.fillRect(SHEET.left, hinge, SHEET.right - SHEET.left, FOLD);
    }
    ctx.restore();
  }

  // The sheet becomes a plane and flies away to the upper right
  function plane(ctx, t, u) {
    const small = span(u, 0, 0.42, 'inOut'), f1 = span(u, 0.38, 0.72, 'inOut'), f2 = span(u, 0.68, 0.98, 'inOut'), turn = span(u, 0.95, 1.28), b = brush(ctx), s = mix(1, 0.6, small);
    const w = (SHEET.right - SHEET.left) * s, y0 = mix(-420, 210, small), y1 = SLOTS[slot] + 1560 - cam, h0 = (y1 - y0) * s;
    const cy = 960, top = cy + (y0 - 960) * s, bottom = top + h0, l = 540 - w / 2, r = 540 + w / 2;
    if (turn <= 0) {
      const c = w / 2;
      // Half of the width: the sides turn over the lines in the middle of each half
      const hw = mix(c, c / 2, clamp(f2 * 2)), roof = f1 > 0 ? hw : 0;
      const flat = P.poly([[540, top], ...(f1 > 0 ? [] : [[r, top]]), [540 + hw, top + roof], [540 + hw, bottom], [540 - hw, bottom], [540 - hw, top + roof], ...(f1 > 0 ? [] : [[l, top]])]);
      ctx.save(); ctx.translate(18, 24); ctx.fillStyle = 'rgba(16, 6, 34, .4)'; ctx.fill(flat); ctx.restore();
      ctx.save(); ctx.clip(flat);
      ctx.save(); ctx.translate(540, 960); ctx.scale(s, s); ctx.translate(-540, -960 - cam); sheet(ctx, cam - 300, cam + 2300); writing(ctx, t, cam - 300, cam + 2300); ctx.restore();
      ctx.restore();
      b.stroke(flat, '#10151c', 7);
      // Corners go to the middle line
      if (f1 > 0) { ctx.save(); if (f2 > 0) ctx.clip(flat); for (const q of [-1, 1]) b.solid(P.poly([[540, top], [540 + q * c, top + c], [540 + q * mix(c, 3, f1), mix(top, top + c, f1)]], 1), blend('#f7e9c9', '#e2c997', Math.sin(f1 * Math.PI) * 0.9 + f1 * 0.1), { ink: 6, shade: 0.4 }); ctx.restore(); }
      if (f2 > 0.5) for (const q of [-1, 1]) { const e = mix(c / 2, 4, f2 * 2 - 1); b.solid(P.poly([[540 + q * c / 2, top + c / 2], [540 + q * e, top + e], [540 + q * e, bottom], [540 + q * c / 2, bottom]], 1), blend(q < 0 ? '#ead5a8' : '#f3e2bd', '#b9966a', 1 - f2), { ink: 6, shade: 0.4 }); }
      b.stroke(flat, '#10151c', 7);
      return;
    }
    // Flight: a step back, then a curve up with a trail of sparks
    const fly = clamp((u - 1.3) / (FLY - 1.3)), pos = (q) => { const e = q * q * (0.35 + 0.65 * q); return { x: 540 - Math.sin(Math.min(1, q * 4) * Math.PI) * 60 + e * 1150, y: 940 + Math.sin(Math.min(1, q * 4) * Math.PI) * 46 + Math.sin(q * 3.1) * 90 - e * 1650 }; };
    const a = pos(fly), z = pos(Math.min(1, fly + 0.01)), rot = turn < 1 || fly < 0.24 ? -0.62 : mix(-0.62, Math.atan2(z.y - a.y, z.x - a.x), clamp((fly - 0.24) * 4)), scale = mix(1.5, 1, ease(fly));
    if (turn < 1) {
      const m = (top + bottom) / 2;
      const half = (q) => [[0, top - m], [q * w / 4, top + w / 4 - m], [q * w / 4, bottom - m], [q * 6, bottom - m]].map(([x, y]) => [x / 1.5, y / 1.5]);
      b.at(540, mix(m, 940, ease(turn)), 0, () => morphPlane(ctx, { left: half(-1), right: half(1), keel: [[0, (top - m) / 1.5], [-3, (bottom - m) / 1.5], [3, (bottom - m) / 1.5]] }, -0.62, turn), 1.5);
      return;
    }
    for (let i = 1; i < 22; i++) {
      const q = fly - i * 0.022; if (q < 0.2) continue;
      const p = pos(q), g = (1 - i / 22);
      b.glow(p.x + wob(i, 2) * 22, p.y + wob(i, 5) * 22 + 20, 36 * g, i % 2 ? '#2fe6d6' : '#ffd27a', 0.7 * g);
      b.flat(P.oval(p.x + wob(i * 3, 2) * 32, p.y + wob(i * 3, 5) * 32 + 20, 6 * g), '#fffbe6');
    }
    b.at(a.x, a.y, rot, () => drawPlane(ctx, t), scale);
  }

  function hand(ctx, t) {
    if (pen.x > 1480) return;
    const air = pen.up, live = clamp(pen.idle * 2);
    const goal = clamp((pen.y - 700) / 5000, -0.1, 0.1) + Math.sin(pen.x * 0.05 + pen.y * 0.04) * 0.028 * (1 - live);
    pen.turn = mix(pen.turn, goal + wob(t, 7) * 0.05 * live, 0.35);
    drawHand(ctx, t, { x: pen.x + wob(t, 2) * 13 * live * air, y: pen.y + wob(t, 6) * 15 * live * air, up: air, turn: pen.turn, scale: 0.98, sway: Math.sin(pen.x * 0.03) * 0.7 * (1 - live) });
  }

  // Three impatient knocks and the deer explains why
  function impatient() {
    empty = 'tap'; hintAt = now; said.textContent = ''; said.textContent = HINTS.noName;
    pen.q.length = 0; pen.job = null;
    for (let i = 0; i < 3; i++) pen.q.push({ dur: 0.2, way: i ? 0.02 : 0.2, start: () => {}, at: (k) => ({ x: 640, y: LINE.y + 4 - Math.sin(k * Math.PI) * 74, up: Math.sin(k * Math.PI) * 0.8 }), end: () => play('tap', { gain: 0.9, rate: 0.85 + i * 0.1 }) });
    pen.q.push(call(() => { empty = null; }));
    play('hint', { gain: 0.7 });
  }

  function draw(ctx, time) {
    if (dead) return;
    const dt = now === null ? 0 : clamp(time - now, 0, 0.5), t = time;
    now = time; frames++;
    layout();
    const u = openAt === null ? 0 : now - openAt;
    if (openAt !== null && !ready && u >= OPEN - 0.25 && step === 'name') {
      ready = true; input.hidden = done.hidden = false;
      pen.q.push(...text(QUESTIONS.name, { x: 128, y: 446, px: 176, max: 810, wrap: false, dur: 0.95 }));
      if (matchMedia('(hover: hover) and (pointer: fine)').matches) input.focus({ preventScroll: true });
      typed();
    }
    for (const [at, name, o] of [[0.45, 'paper', {}], [0.85, 'whoosh', { gain: 0.4 }], [1.75, 'fold', { gain: 0.7 }], [2.1, 'paper', { gain: 0.8 }]]) if (openAt !== null && u >= at && u < at + 0.5 && !once.has('s' + at)) { once.add('s' + at); play(name, o); }
    if (empty === 'asked' && step === 'name') impatient();
    if (ready) doneK = Math.min(1, doneK + dt / 0.3);
    camera(dt);
    if (ready && slot === 0) setLetters(dt);
    writeOn(dt);
    if (!pen.job || pen.job.dur !== 0.75) dip *= Math.exp(-dt * 6);
    if (stamp && !stamp.hit && now >= stamp.at + 0.3) { stamp.hit = true; shake = now; play('thud'); play('rumble', { gain: 0.5, dur: 0.8 }); }
    if (leaveAt !== null && now >= leaveAt && planeAt === null) { planeAt = now; pen.q.length = 0; pen.job = null; play('fold'); }
    const fu = planeAt === null ? -1 : now - planeAt;
    if (fu > 0.7 && !once.has('fold2')) { once.add('fold2'); play('fold', { rate: 1.2 }); }
    if (fu > 1.32 && !once.has('fly')) { once.add('fly'); play('whoosh'); }

    /* Desk */
    const jolt = Math.max(0, 1 - (now - shake) / 0.45) * 16;
    ctx.save(); ctx.translate(Math.sin(t * 71) * jolt, Math.cos(t * 57) * jolt);
    for (let i = Math.floor((cam - 300) / DESK); i * DESK < cam + 2220; i++) { ctx.save(); ctx.translate(0, i * DESK - cam); stage.layer(ctx, 'lt-desk', -60, 0, 1200, DESK + 1, paintDesk); ctx.restore(); }
    const early = u < OPEN;
    // The same things lie at the beginning and at the end of the sheet
    const places = [0, ...(step === 'verdict' || planeAt !== null ? [SLOTS[last]] : [])].filter((y) => Math.abs(y - cam) < 2440);
    for (const y of places) { ctx.save(); ctx.translate(0, y - cam); stage.layer(ctx, 'lt-props', -60, -260, 1200, 2460, paintProps); candle(ctx, t); steam(ctx, t, 880, 330); moonlight(ctx, t); ctx.restore(); }
    if (early) opening(ctx, t, u);
    if (openAt === null) {
      put(cover, 90, 580, 900, 980);
      // The next pictures get ready while the viewer looks at the envelope
      if (frames > 20 && frames % 6 === 0 && frames < 70) { ctx.save(); ctx.globalAlpha = 0; if (frames < 60) warm(ctx, Math.floor(frames / 6) - 4); ctx.restore(); }
      if (frames > 70 && WARM_UP[frames - 71]) glyph(WARM_UP[frames - 71]);
    }
    if (!early) {
      if (fu < 0) {
        ctx.save(); ctx.translate(0, -cam); sheet(ctx, cam - 300, cam + 2220);
        if (cam < 700) deer(ctx, t);
        writing(ctx, t, cam - 300, cam + 2220); ctx.restore();
      } else if (fu < FLY) plane(ctx, t, fu);
    } else if (ready) { ctx.save(); ctx.translate(0, -cam); deer(ctx, t); writing(ctx, t, cam - 300, cam + 2220); ctx.restore(); }
    if (stamp) { const s = now - stamp.at; if (s > -0.1 && s < 1.1 && fu < 0) { const high = s < 0.3 ? 1 - span(s, -0.1, 0.3, 'in') : span(s, 0.5, 1, 'in'); if (s < 0.98) drawStamp(ctx, stamp.x, stamp.y - cam, 150, high); drawDust(ctx, stamp.x, stamp.y - cam, 170, (s - 0.3) / 0.55); } }
    stage.layer(ctx, 'lt-night', -60, -260, 1200, 2440, paintNight, 0.25);
    for (const y of places) { ctx.save(); ctx.translate(0, y - cam); candleGlow(ctx, t); ctx.restore(); }
    if (!early && fu < 0) brush(ctx).glow(60, 60, 760, '#ff9a3c', 0.13 * (1 + wob(t * 3, 2) * 0.16));
    if (openAt === null) {
      const a = 0.9 + 0.1 * Math.sin(t * 3.2), cut = UI.open.indexOf('. ') + 1, one = UI.open.slice(0, cut || undefined), two = cut ? UI.open.slice(cut + 1) : '';
      ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.shadowColor = 'rgba(12, 6, 40, .9)'; ctx.shadowBlur = 24 * stage.fit.scale;
      label(ctx, one, 540, 1330, { size: 150, max: 900, font: HAND, color: '#fff0cc' }); if (two) label(ctx, two, 540, 1452, { size: 104, max: 940, font: HAND, color: '#ffd98a' });
      ctx.restore();
    }
    hand(ctx, t);
    motes(ctx, t);
    ctx.restore();

    /* Controls follow the picture */
    if (ready && !nameLocked) { put(input, LINE.x - 26, LINE.y - 150 - cam, LINE.w + 52, 206); put(done, DONE.x, DONE.y - cam, DONE.w, DONE.h); }
    if (answers?.ready && !answers.choice) { put(yes, YES.x, answers.y - cam, YES.w, 192); put(no, NO.x, answers.y - cam, NO.w, 192); }
    if (fu >= FLY && !flown) { flown = true; emit('verdictDone', 'verdictDone'); }
  }

  /* ---------- Font ---------- */
  Promise.resolve(document.fonts?.load(`700 88px Caveat`, 'Привіт Alex їєґ')).then(() => {
    if (dead) return;
    forgetGlyphs();
    for (const l of letters) l.g = glyph(l.ch);
  }).catch(() => {});

  return {
    draw, setState, setVisible,
    // For the check page
    get info() { return { step, slot, cam, lift, ready, pending: pending(), pen: { x: pen.x, y: pen.y, up: pen.up, busy: !!pen.job }, name: letters.filter((l) => !l.dead).map((l) => l.ch).join(''), size, right: letters.reduce((m, l) => Math.max(m, (l.x ?? 0) + l.g.adv * size), 0), hint: now - hintAt < 3.6, answers: answers && { ready: answers.ready, choice: answers.choice, y: answers.y - cam }, plane: planeAt !== null }; },
    destroy() {
      if (dead) return;
      dead = true; clearTimeout(thaw);
      vv?.removeEventListener('resize', seen); vv?.removeEventListener('scroll', seen); removeEventListener('resize', seen);
      box.remove();
      if (focused || thaw) { focused = false; stage.freeze(false); }
    },
  };
}
