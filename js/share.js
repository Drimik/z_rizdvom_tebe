// Passing the greeting on: the phone's own share menu, or a list of messengers where there is none.
export function cleanUrl(href) { const u = new URL(href); return u.origin + u.pathname; }

export const shareLinks = (url, text) => {
  const u = encodeURIComponent(url), t = encodeURIComponent(text), both = encodeURIComponent(`${text} ${url}`);
  return [
    { id: 'telegram', name: 'Telegram', href: `https://t.me/share/url?url=${u}&text=${t}` },
    { id: 'viber', name: 'Viber', href: `viber://forward?text=${both}` },
    { id: 'whatsapp', name: 'WhatsApp', href: `https://wa.me/?text=${both}` },
  ];
};

export async function shareGreeting({ nav, url, text, openSheet }) {
  if (nav.share) {
    try { await nav.share({ text, url }); return 'native'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  openSheet();
  return 'sheet';
}

function selectAndCopy(url) {
  const a = document.createElement('textarea');
  a.value = url; a.readOnly = true; a.style.cssText = 'position:fixed;opacity:0;font-size:16px';
  document.body.append(a); a.select(); a.setSelectionRange(0, url.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* the caller shows the link itself */ }
  a.remove();
  return ok;
}

export async function copyLink(url, { nav = navigator, legacy = selectAndCopy } = {}) {
  if (nav.clipboard?.writeText) { try { await nav.clipboard.writeText(url); return true; } catch { /* try the old way */ } }
  return legacy(url);
}
