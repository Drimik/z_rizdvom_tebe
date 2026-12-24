// The last screen: "now you are Santa". Lies over the canvas and stays until the page is closed.
import { DONATE, END, SHARE_TEXT, UI, donateUrl } from './content.js';
import { cleanUrl, copyLink, shareGreeting, shareLinks } from './share.js';

const el = (tag, cls, text, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const icon = (html) => { const s = el('span', 'icon', '', { 'aria-hidden': 'true' }); s.innerHTML = html; return s; };
const HEART = '<svg viewBox="0 0 48 44"><defs><clipPath id="h"><path d="M24 41C8 29 3 21 3 13.500 3 7 8 3 13.500 3 18 3 22 5.500 24 9.500 26 5.500 30 3 34.500 3 40 3 45 7 45 13.500 45 21 40 29 24 41Z"/></clipPath></defs><g clip-path="url(#h)"><path fill="#1f7bff" d="M0 0h48v21H0z"/><path fill="#ffd400" d="M0 21h48v23H0z"/><path fill="#fff" opacity=".45" d="M9 9c3-3 7-3 8-1-3 0-6 2-7 6-2 0-3-3-1-5z"/></g><path fill="none" stroke="#10151c" stroke-width="4" stroke-linejoin="round" d="M24 41C8 29 3 21 3 13.500 3 7 8 3 13.500 3 18 3 22 5.500 24 9.500 26 5.500 30 3 34.500 3 40 3 45 7 45 13.500 45 21 40 29 24 41Z"/></svg>';
const PLANE = '<svg viewBox="0 0 48 44" fill="none" stroke="#10151c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#fff" d="M3 20 45 3 34 40 21 29Z"/><path fill="#cfe4ff" d="M21 29 45 3 16 25 18 39Z"/></svg>';

export function openEnd({ root, url = location.href, onAgain = () => {}, nav = navigator }) {
  const link = cleanUrl(url), donate = donateUrl(DONATE);
  const box = el('section', 'end', '', { 'aria-label': END.title });
  box.append(el('h1', '', END.title), el('p', 'end-text', END.text));
  if (donate) {
    const a = el('a', 'btn donate', '', { href: donate, target: '_blank', rel: 'noopener' });
    a.append(icon(HEART), el('span', '', END.donate));
    box.append(a);
    if (DONATE.note) box.append(el('p', 'end-note', DONATE.note));
  }
  const pass = el('button', 'btn pass', '', { type: 'button' });
  pass.append(icon(PLANE), el('span', '', END.share));
  const again = el('button', 'again', UI.again, { type: 'button' });
  box.append(pass, again);

  // Own menu for browsers inside messengers
  const sheet = el('dialog', 'sheet', '', { 'aria-label': END.sheet });
  const list = el('div', 'sheet-list');
  for (const l of shareLinks(link, SHARE_TEXT)) list.append(el('a', `to ${l.id}`, l.name, { href: l.href, target: '_blank', rel: 'noopener' }));
  const copy = el('button', 'btn copy', END.copy, { type: 'button' }), shown = el('p', 'sheet-link', link), close = el('button', 'again', END.close, { type: 'button' });
  sheet.append(el('h2', '', END.sheet), list, copy, shown, close);
  let back;
  copy.addEventListener('click', async () => {
    const ok = await copyLink(link, { nav });
    copy.textContent = ok ? END.copied : END.copyFail; copy.classList.toggle('done', ok);
    clearTimeout(back); back = setTimeout(() => { copy.textContent = END.copy; copy.classList.remove('done'); }, 2600);
  });
  close.addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  let busy = false;
  pass.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    try { await shareGreeting({ nav, url: link, text: SHARE_TEXT, openSheet: () => sheet.showModal() }); } finally { busy = false; }
  });
  again.addEventListener('click', () => { view.close(); onAgain(); });
  const view = { close() { clearTimeout(back); sheet.remove(); box.remove(); } };
  root.append(box, sheet);
  return view;
}
