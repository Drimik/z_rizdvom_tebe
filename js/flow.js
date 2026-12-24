// Кроки історії. Стан — простий об'єкт, перехід — next(state, event). Без DOM.
import { GIFTS } from './content.js';
import { forms } from './names.js';

const IDS = GIFTS.map((g) => g.id);

export const initial = (name) => ({ step: 'cover', path: null, gift: null, seen: [], name: name ?? null });

// seen — показані в поточному колі, останній у кінці; random — функція, що дає [0, 1)
export function pickGift(seen = [], random = Math.random) {
  let pool = IDS.filter((id) => !seen.includes(id));
  if (!pool.length) pool = IDS.filter((id) => id !== seen.at(-1));
  return pool[Math.floor(random() * pool.length)];
}

function withGift(state, event) {
  const gift = pickGift(state.seen, event.random);
  const full = IDS.every((id) => state.seen.includes(id));
  return { ...state, step: 'giftWait', gift, seen: full ? [gift] : [...state.seen, gift] };
}

const to = (step) => (state) => ({ ...state, step });
const verdict = (path) => (state) => ({ ...state, step: 'verdict', path });

const STEPS = {
  cover: { open: to('name') },
  name: {
    nameDone: (state, event) => {
      const name = forms(event.name ?? state.name)?.shown;
      return name ? { ...state, step: 'q1', name } : state;
    },
  },
  q1: { yes: to('q2'), no: verdict('no') },
  q2: { yes: verdict('yes-yes'), no: verdict('yes-no') },
  verdict: { verdictDone: to('film') },
  film: { filmDone: withGift },
  giftWait: { tap: to('unboxing') },
  unboxing: { unboxed: to('boxOpen') },
  boxOpen: { tapGift: to('giftShown') },
  giftShown: { tapEnvelope: to('letterOpen') },
  letterOpen: { letterClosed: to('finale') },
  finale: { finaleDone: to('end') },
  end: { again: withGift },
};

export function next(state, event) {
  const e = typeof event === 'string' ? { type: event } : event;
  const on = STEPS[state.step];
  return on && Object.hasOwn(on, e.type) ? on[e.type](state, e) : state;
}
