// Puts the story together: the letter, the film, the present, the last screen.
import { createStage } from './core/stage.js';
import { forgetWidths } from './core/draw.js';
import { createPlayer } from './core/player.js';
import { audio } from './core/audio.js';
import { music } from './core/music.js';
import { sfx } from './core/sfx.js';
import { forms } from './names.js';
import { letter as letterText, HINTS, QUESTIONS, UI, VERDICTS } from './content.js';
import { initial, next } from './flow.js';
import { createLetter } from './letter.js';

const SEEN = 'santa-seen';
const root = document.getElementById('over'), canvas = document.getElementById('stage');
const stage = createStage(canvas), { ctx } = stage;

/* ---------- Clock: stands still while the page is hidden ---------- */

const clock = { t: 0, last: performance.now(), tick(ms) { this.t += Math.min(0.25, Math.max(0, (ms - this.last) / 1000)); this.last = ms; } };
const now = () => clock.t;

/* ---------- Scenes load while the person writes the name ---------- */

let film;
const load = () => (film ??= Promise.all([
  Promise.all(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'].map((n) => import(`./scenes/s${n}.js`))),
  import('./scenes/s10.js'), import('./scenes/s11.js'), import('./scenes/s12.js'), import('./post.js'), import('./end.js'),
]).then(([scenes, s10, s11, s12, post, end]) => ({ scenes: scenes.map((m) => m.default), s10, s11, s12, post, end })).catch((e) => { film = null; throw e; }));

/* ---------- Story ---------- */

let state = initial(), env = {}, run = null, letter = null, view = null, skip = null, opened = 0;

const cue = (c) => ('hush' in c ? audio.hush(c.hush) : 'music' in c ? music.set(c.music, { fade: c.fade ?? 1 }) : sfx.play(c.sfx, c));

function play(scenes, { hold = false, onEnd } = {}) {
  sfx.stopAll();
  const byId = Object.fromEntries(scenes.map((s) => [s.id, s]));
  const player = createPlayer({ scenes, clock: now, onCue: cue, hold, onEnd });
  player.play();
  run = { player, byId, id: null };
}

function send(event) {
  const before = state;
  state = next(state, event);
  if (state === before) { letter?.setState(state); return false; }
  enter(state.step, before.step);
  return true;
}

const memory = { get: () => { try { return localStorage.getItem(SEEN); } catch { return null; } }, set: () => { try { localStorage.setItem(SEEN, '1'); } catch { /* private mode */ } } };

function message(text, button, act) {
  const box = document.createElement('div'); box.className = 'wait'; const p = document.createElement('p'); p.textContent = text; box.append(p);
  if (button) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn donate'; b.textContent = button; b.addEventListener('click', () => { box.remove(); act(); }); box.append(b); }
  root.append(box);
  return box;
}

async function startFilm() {
  let parts, note;
  const late = setTimeout(() => { note = message('Санта вже взуває кросівки…'); }, 700);
  try { parts = await load(); } catch { clearTimeout(late); note?.remove(); message('Хуртовина збила зв\'язок. Спробуємо ще?', 'Ще раз', startFilm); return; }
  clearTimeout(late); note?.remove();
  letter?.destroy(); letter = null;
  play(parts.scenes, { onEnd: () => send('filmDone') });
  if (memory.get()) {
    skip = document.createElement('button'); skip.type = 'button'; skip.className = 'skip'; skip.textContent = UI.skip;
    skip.addEventListener('click', () => run?.player.seek(run.player.total)); root.append(skip);
  }
}

async function enter(step) {
  if (letter) letter.setState(state); else plainStep();
  if (step === 'name') { opened = now(); music.set('letter', { fade: 2 }); load().catch(() => {}); return; }
  if (['cover', 'q1', 'q2', 'verdict'].includes(step)) return;
  if (step === 'film') { env = { ...forms(state.name), path: state.path, stage }; startFilm(); return; }
  const F = await load();
  if (state.step !== step) return;
  env.gift = state.gift;
  const S = F.s11;
  if (step === 'giftWait') { skip?.remove(); skip = null; memory.set(); env.hold = 0; music.set('box', { fade: 1 }); play([F.s10.giftWait], { hold: true }); }
  if (step === 'unboxing') play([S.default], { onEnd: () => send('unboxed') });
  if (step === 'boxOpen') { env.poke = null; play([S.boxOpen], { hold: true }); }
  if (step === 'giftShown') play([S.reveal(state.gift)], { hold: true });
  if (step === 'letterOpen') { env.reading = false; play([S.openEnvelope], { hold: true, onEnd: () => { env.reading = true; view = F.post.openPost({ root, paragraphs: letterText(env, state.path), onClose: () => { view = null; send('letterClosed'); } }); } }); }
  if (step === 'finale') play([F.s12.default], { hold: true, onEnd: () => send('finaleDone') });
  if (step === 'end') view = F.end.openEnd({ root, onAgain: () => { view = null; send('again'); } });
}

/* ---------- Taps on the picture ---------- */

let pokedAt = -9;
function tap(p) {
  const t = run?.player.at().t ?? 0;
  if (state.step === 'giftWait' && t > 0.3) { env.hold = t; sfx.play('tap'); send('tap'); return; }
  if (state.step === 'boxOpen' && t > 0.3) load().then((F) => { const what = F.s11.boxOpen.hit(p); if (what === 'tapGift') { sfx.play('tap'); send('tapGift'); } else { pokedAt = now(); sfx.play('paper', { gain: 0.6 }); } });
  if (state.step === 'giftShown' && t > 5.8) { sfx.play('tap'); send('tapEnvelope'); }
}
canvas.addEventListener('click', (e) => tap(stage.point(e.clientX, e.clientY)));
addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && (e.target === document.body || e.target === canvas)) { e.preventDefault(); tap({ x: 400, y: 1100 }); } });

/* ---------- Every frame ---------- */

// The letter must never lock the door: if its drawing keeps failing, the same questions are asked in plain text
let failed = 0;
function drawLetter() {
  try { letter.draw(ctx, now()); failed = 0; } catch (e) {
    if (!failed++) console.error('letter', e);
    if (failed > 12) { try { letter.destroy(); } catch { /* it is broken anyway */ } letter = null; stage.freeze(false); plain = document.createElement('div'); plain.className = 'wait'; root.append(plain); plainStep(); }
  }
}
let plain = null;
function plainStep() {
  if (!plain) return;
  const { step } = state, button = (text, type, act) => { const b = document.createElement('button'); b.type = type; b.className = 'btn donate'; b.textContent = text; if (act) b.addEventListener('click', act); return b; };
  plain.replaceChildren();
  const p = document.createElement('p'); plain.append(p);
  if (step === 'cover') { p.textContent = UI.open; plain.append(button('Відкрити', 'button', () => { audio.unlock(); send('open'); })); }
  if (step === 'name') {
    p.textContent = QUESTIONS.name;
    const form = document.createElement('form'), input = document.createElement('input'); input.setAttribute('aria-label', QUESTIONS.name); input.autocomplete = 'given-name';
    form.append(input, button(UI.done, 'submit')); form.addEventListener('submit', (e) => { e.preventDefault(); if (!send({ type: 'nameDone', name: input.value })) p.textContent = HINTS.noName; }); plain.append(form);
  }
  if (step === 'q1' || step === 'q2') { p.textContent = QUESTIONS[step]; plain.append(button(UI.yes, 'button', () => send('yes')), button(UI.no, 'button', () => send('no'))); }
  if (step === 'verdict') { p.textContent = VERDICTS[state.path]; setTimeout(() => { plain?.remove(); plain = null; send('verdictDone'); }, 1800); }
}

function frame(ms) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  clock.tick(ms);
  const t0 = performance.now();
  stage.begin();
  if (letter) drawLetter();
  else if (run) {
    const { scene, t } = run.player.at();
    if (run) {
      env.poke = now() - pokedAt;
      ctx.save();
      try { run.byId[scene]?.draw(ctx, t, env); } catch (e) { if (!run.broken) { run.broken = true; console.error(scene, t, e); } }
      ctx.restore();
    }
  }
  stage.spent(performance.now() - t0);
}

document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); else { clock.last = performance.now(); audio.resume(); } });
addEventListener('resize', () => stage.resize());
addEventListener('contextmenu', (e) => { if (e.target === canvas) e.preventDefault(); });

// The handwriting comes from Google. It is asked for only now, so a silent server cannot hold the page
const handwriting = new Promise((ok) => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap'; l.onload = l.onerror = ok; document.head.append(l);
});
const fonts = handwriting.then(() => Promise.all(['700 60px Caveat', '500 60px Caveat'].map((f) => document.fonts.load(f, 'Їжак Alex!—')))).then(forgetWidths, () => {});
await Promise.race([fonts, new Promise((ok) => setTimeout(ok, 2500))]);
letter = createLetter({ root, stage, send, sfx, unlock: () => audio.unlock() });
letter.setState(state);
requestAnimationFrame((ms) => { clock.last = ms; frame(ms); });
globalThis.santaStarted = true;
document.getElementById('trouble')?.remove();
// For automatic checks
if (location.hash === '#test') globalThis.santa = { get state() { return state; }, get letter() { return letter; }, get run() { return run; }, send, music, seek: (s) => run.player.seek(s), clock };
void opened;
