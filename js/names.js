// Ім'я з анкети: як показувати і як відмінювати. Без DOM.
// Відмінюємо лише те, в чому впевнені; інакше лишаємо форму без відмінка.

const MAX = 20;
const segmenter = new Intl.Segmenter('uk', { granularity: 'grapheme' });

// одне слово з українських літер; апостроф лише всередині слова
const WORD = /^[а-щьюяєіїґ]+(?:['’ʼ][а-щьюяєіїґ]+)*$/;
const VOWEL = /[аеєиіїоуюя]/;

// [родовий, кличний]
const IRREGULAR = {
  антін: ['антона', 'антоне'],
  тиміш: ['тимоша', 'тимоше'],
  прокіп: ['прокопа', 'прокопе'],
  федір: ['федора', 'федоре'],
  сидір: ['сидора', 'сидоре'],
  григір: ['григора', 'григоре'],
  ничипір: ['ничипора', 'ничипоре'],
  яків: ['якова', 'якове'],
  олег: ['олега', 'олеже'],
  лев: ['лева', 'леве'],
  павел: ['павла', 'павле'],
  любов: ['любові', 'любове'],
  ілля: ['іллі', 'ілле'],
  ігор: ['ігоря', 'ігорю'],
  лазар: ['лазаря', 'лазарю'],
  сашок: ['сашка', 'сашку'],
  ігорьок: ['ігорька', 'ігорьку'],
  тато: ['тата', 'тату'],
  дід: ['діда', 'діду'],
  син: ['сина', 'сину'],
  кіт: ['кота', 'коте'],
};

// переважно жіночі іншомовні імена на приголосний та чоловічі на -ло/-ро/-ко
const INDECLINABLE = new Set((
  'кармен ніколь мішель адель нінель рашель сесіль етель ізабель аннабель мірабель мюріель жизель ' +
  'асель айгуль гюзель рахіль юдиф юдіф есфір естер ' +
  'інгрід елен ерін мерилін вівіан жаклін катрін кетрін крістін ірен мадлен евелін керолайн ' +
  'джейн сюзен сьюзен сьюзан дженніфер дженіфер елізабет маргарет марґарет меган шерон шарон ' +
  'жасмін ясмін гретхен кім рут ліз мей аліс долорес мерседес беатріс айріс ' +
  'паоло марчело марчелло анджело педро алехандро пабло карло'
).split(' '));

// [скільки літер відрізати, родовий, кличний] або null
function rule(w) {
  const prev = w.at(-2);
  const last = w.at(-1);
  const soft = (g, v) => [1, g, v];

  if (last === 'я') {
    if (prev === 'і') return soft('ї', 'є'); // Марія
    if (prev === 'й' || /['’ʼь]/.test(prev)) return soft('ї', 'є'); // Майя, Мар'я
    if (VOWEL.test(prev)) return soft('ї', 'є'); // Зоя
    return soft('і', 'ю'); // Наталя
  }
  if (last === 'а') {
    if (VOWEL.test(prev)) return null;
    if (/[жчшщ]/.test(prev)) return soft('і', 'о'); // Саша
    return soft('и', 'о');
  }
  if (last === 'о') {
    if (/[кр]о$|[^аеєиіїоуюя]ло$|ило$|йло$|ало$/.test(w)) {
      return prev === 'к' ? soft('а', 'у') : soft('а', 'е');
    }
    return null;
  }
  if (last === 'й') {
    if (/ий$/.test(w)) return null; // Білий та інші прикметникові
    return soft('я', 'ю');
  }
  if (last === 'ь') return soft('я', 'ю');
  if (VOWEL.test(last)) return null;

  // далі чоловічі імена на приголосний
  if (/(?:ець|ок|ів)$/.test(w)) return null; // випадний або чергування голосного
  if (/[кгхжчшщ]$/.test(w)) return [0, 'а', 'у'];
  return [0, 'а', 'е'];
}

function decline(name) {
  const w = name.toLocaleLowerCase('uk');
  if (w.length < 2 || !WORD.test(w) || !VOWEL.test(w) || INDECLINABLE.has(w)) return null;

  const caps = name === name.toLocaleUpperCase('uk');
  const up = (s) => s.toLocaleUpperCase('uk');

  if (Object.hasOwn(IRREGULAR, w)) {
    return IRREGULAR[w].map((f) => (caps ? up(f) : up(f[0]) + f.slice(1)));
  }
  const r = rule(w);
  if (!r) return null;
  const [cut, ...ends] = r;
  const stem = name.slice(0, name.length - cut);
  return ends.map((end) => stem + (caps ? up(end) : end));
}

export function forms(raw) {
  // Invisible signs are not a name; the joiner U+200D stays, emoji families are held by it
  const clean = String(raw ?? '').normalize('NFC').replace(/[\u200B\u200E\u200F\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;

  const graphemes = Array.from(segmenter.segment(clean), (s) => s.segment);
  const cut = graphemes.slice(0, MAX);
  cut[0] = cut[0].toLocaleUpperCase('uk');
  const shown = cut.join('').trim();

  // обрізане ім'я не відмінюємо
  const cases = graphemes.length > MAX ? null : decline(shown);
  const home = cases ? `Дім ${cases[0]}` : `Дім: ${shown}`;
  const vocative = cases ? cases[1] : shown;
  return { shown, home, greet: `Привіт, ${vocative}!`, sky: `З Різдвом, ${vocative}!` };
}
