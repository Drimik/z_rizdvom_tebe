// The real letter from Santa: text over the canvas, scrolls with a finger.
import { UI } from './content.js';

export function openPost({ root, paragraphs, onClose }) {
  const box = document.createElement('section'), page = document.createElement('div'), close = document.createElement('button');
  box.className = 'post'; page.className = 'post-page'; page.tabIndex = 0;
  const [hello, ...rest] = paragraphs;
  const h = document.createElement('h1'); h.textContent = hello; page.append(h);
  rest.forEach((text, i) => {
    const p = document.createElement('p'); p.textContent = text;
    if (i === rest.length - 2) p.className = 'post-sign'; if (i === rest.length - 1) p.className = 'post-ps';
    page.append(p);
  });
  close.type = 'button'; close.className = 'btn post-close'; close.textContent = UI.closeLetter;
  box.append(page, close); root.append(box);
  // A soft edge shows that there is more text below
  const edge = () => box.classList.toggle('more', page.scrollTop + page.clientHeight < page.scrollHeight - 12);
  page.addEventListener('scroll', edge, { passive: true }); requestAnimationFrame(edge); setTimeout(edge, 900);
  let done = false;
  close.addEventListener('click', () => { if (done) return; done = true; box.classList.add('out'); setTimeout(() => { box.remove(); onClose(); }, 420); });
  return { close: () => box.remove() };
}
