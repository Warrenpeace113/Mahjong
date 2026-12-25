/* What the game's page can ask of this iPhone, as window.Phone. Game.swift does the work. The page wants some answers at
   once, so whatever it may read is kept here, too: Game.swift hands it over when the page starts, and says when something
   has changed. */
(now => {
  const tell = (...what) => webkit.messageHandlers.phone.postMessage(what);
  window.Phone = {
    now, kind: now.kind, // iPhone or iPad
    read: name => now.files[name] || '',
    write: (name, text) => { now.files[name] = text; tell('write', name, text); },
    online: () => now.online,
    version: () => now.version,
    link: () => now.link,
    paste: () => prompt('paste') || '', // the one question a page gets an answer to while it waits
  };
  for (const what of ['join', 'near', 'say', 'copy', 'share', 'send', 'picture', 'look', 'guard', 'awake', 'settings']) Phone[what] = (...a) => tell(what, ...a);
  if (now.kind === 'iPhone') Phone.buzz = ms => tell('buzz', ms); // an iPad can't
  try { navigator.audioSession.type = 'ambient'; } catch { /* that's how it is anyway */ } // the tiles don't stop your music, and keep still when the iPhone is on silent
  // the keyboard is here and the page is smaller: what you're writing in stays in sight
  addEventListener('resize', () => { const e = document.activeElement; if (e && /^(INPUT|TEXTAREA)$/.test(e.nodeName)) requestAnimationFrame(() => e.scrollIntoView({ block: 'nearest' })); });
})
