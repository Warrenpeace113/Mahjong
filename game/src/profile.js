  /* ---------- One profile on every device ----------
     Signing in (cloud.js), and bringing together what is here and what the other devices have (sync.js). Whoever isn't
     signed in plays all the same, and everything stays on this device. */
  const DEVICE = 'american-mahjong-device';     // its name, apart from everything else, so that a backup on another phone doesn't take it along
  let cloudSays = '', savedAt = 0, syncing = false, rerun = false, due = 0, tries = 0, signed = ''; // cloudSays: '' all is saved, 'busy', 'off' no connection, 'gone' wants a new sign-in. signed: what the last saved state looked like
  const fresh1 = () => { link.dev = 'd' + token(12); Store.set(DEVICE, link.dev); };
  const TIMED = { name: () => prefs.name, face: () => prefs.face === 'photo' ? 'photo' + String(photo.small || '').slice(-30) : prefs.face, look: () => [prefs.tiles, prefs.table, !!prefs.big].join() };
  const signs = () => [stats.hands, stats.wins, stats.swaps, stats.streak, Object.keys(stats.got || {}).length, link.era, ...Object.keys(TIMED).map(k => link.at[k]), Library.rev(), Shop.rev()].join();
  const online = () => !!link.uid && !!Cloud.who() && Cloud.who().uid === link.uid, later = (ms = 1500) => { if (!online()) return; clearTimeout(due); due = setTimeout(sync, ms); };
  function settleIn() { // when the game opens
    const mark = Store.get(DEVICE) || ''; if (link.dev && link.dev !== mark) { if (link.uid) link.rest = Sync.plus(stats, Sync.none()); link.dev = ''; } // all this came from another phone, with its backup. What that one counted is in the profile under its own name
    if (!link.dev) fresh1(); noted(); signed = signs(); if (link.uid) { Library.part(true); if (online()) later(900); else cloudSays = 'gone'; }
  }
  function noted() { // with every save: what changed, and when
    for (const k in TIMED) { const v = TIMED[k](); if (link.was[k] === undefined) link.was[k] = v; else if (link.was[k] !== v) { link.was[k] = v; link.at[k] = Math.max(Date.now(), (link.at[k] || 0) + 1); } }
    if (link.uid) { const s = signs(); if (s !== signed) { signed = s; later(); } }
  }

  /* What this device writes into the profile. joining: it has only just come to it, so name, picture and look are the profile's */
  function record(joining) {
    const at = joining ? {} : link.at;
    return { v: 1, era: link.era, ...Sync.minus(stats, link.rest), longest: stats.longest || 0, best: [stats.best || 0, stats.bestName || ''], got: { ...stats.got }, streak: [stats.streak || 0, stats.when || (stats.hands ? 1 : 0)], name: [prefs.name, at.name || 0], face: [prefs.face, at.face || 0], photo: prefs.face === 'photo' && photo.small ? { big: photo.big, small: photo.small } : null, look: [[prefs.tiles, prefs.table, !!prefs.big], at.look || 0], bought: Shop.mine(), cards: Library.all(), dead: Library.dead() };
  }
  /* Puts what the other devices wrote together with what is here. docs: [{ id: name of the device, data: its record }] */
  function absorb(docs, joining) {
    const own = docs.find(d => d.id === link.dev), others = docs.filter(d => d !== own).map(d => d.data), all = Sync.all([...docs.map(d => d.data), record(joining)]), looks = () => JSON.stringify([stats, prefs.name, prefs.face, prefs.tiles, prefs.table, Library.rev(), Shop.rev()]), before = looks();
    let here = link.era === all.era ? Sync.minus(stats, link.rest) : Sync.none(); if (own && Sync.time(own.data.era) === all.era) here = Sync.most(here, own.data);
    link.rest = Sync.all([...others, { era: all.era }]).sum; link.era = all.era; Object.assign(stats, Sync.plus(link.rest, here), { longest: all.longest, best: all.best[0], bestName: all.best[1], got: all.got, streak: Math.max(0, +all.streak[0] || 0), when: all.streak[1] });
    const newer = k => all[k][1] > (joining ? 0 : link.at[k] || 0), seen = (k, v) => { link.at[k] = all[k][1]; link.was[k] = TIMED[k](); };
    if (newer('name') && typeof all.name[0] === 'string') { const typing = document.activeElement && ['meName', 'fkMe'].includes(document.activeElement.id); if (!typing) { prefs.name = short(all.name[0]); seen('name'); } }
    if (newer('face')) { const f = all.face[0], p = all.photo; if (f === 'photo' ? p && Faces.isPhoto(p.small) && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(p.big) : Faces.good(f)) { if (f === 'photo') { photo = { big: p.big, small: p.small }; Store.set(FACE, JSON.stringify(photo)); } prefs.face = f; seen('face'); } }
    if (Shop.take(all.bought) && !joining) prefs.seen = SETS.filter(isOpen); Library.take(all.cards, all.dead);
    if (joining && all.look[1] && Array.isArray(all.look[0])) { const [t, m, b] = all.look[0]; if (SETS.includes(t)) prefs.tiles = t; if (MATS[m] || TABLES.some(x => x[0] === m)) prefs.table = m; prefs.big = !!b; seen('look'); }
    for (const [id, , , , , o] of TROPHIES) if (o && o.so && id !== 'three' && !stats.got[id] && o.so()[0] >= o.so()[1]) stats.got[id] = Date.now(); // together it was enough
    return looks() !== before;
  }
  function refresh() { apply(); if ($('home').hidden || turning) return; homeState(); const typing = document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.nodeName); if (at === 'me' && !picking && !typing) { const e = pg('me').querySelector('.in'), y = e.scrollTop; drawMe(true); pg('me').querySelector('.in').scrollTop = y; } if (at === 'cards') drawCards(); }
  /* So many cards that they don't fit into one record: those that another device has written down don't have to be in this one, and if that isn't enough the oldest stay on this device */
  function slim(r, others) {
    const long = () => JSON.stringify(r).length > Cloud.ROOM; if (!long()) return r; r.cards = r.cards.filter(c => !others.some(d => Array.isArray(d.data.cards) && d.data.cards.some(x => x.id === c.id && x.at >= c.at))).sort((a, b) => b.at - a.at); while (r.cards.length && long()) r.cards.pop(); return r;
  }
  /* Reads what is new, and writes what is new here. One at a time */
  async function sync() {
    clearTimeout(due); due = 0; if (!online()) return; if (syncing) { rerun = true; return; } syncing = true; const uid = link.uid, dev = link.dev; cloudSays = 'busy'; drawAcct();
    try {
      const docs = await Cloud.read(); if (link.uid !== uid || link.dev !== dev) return; if (absorb(docs)) { signed = signs(); refresh(); } signed = signs(); save();
      const own = docs.find(d => d.id === dev), r = slim(record(), docs.filter(d => d !== own)); if (!own || !Sync.same(own.data, r)) await Cloud.write(dev, { ...r, at: Date.now() }); cloudSays = ''; savedAt = Date.now(); tries = 0;
    } catch (e) { cloudSays = e && e.why === 'gone' ? 'gone' : 'off'; }
    finally { syncing = false; if (link.uid === uid) { if (rerun) { rerun = false; later(300); } else if (cloudSays === 'off') later(Math.min(3e5, 15000 * 2 ** tries++)); drawAcct(); } }
  }
  const freshen = (age = 2000) => { if (online() && !syncing && Date.now() - savedAt > age) later(10); }; // somebody is looking at it
  const stillness = async () => { for (let i = 0; i < 600 && syncing; i++) await new Promise(r => setTimeout(r, 100)); rerun = false; }, saveAll = async () => { await stillness(); await sync(); }; // after the one that may be under way, which began before the latest
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - savedAt > 20000) later(300); }); addEventListener('online', () => later(300));

  /* ---------- Signing in ---------- */
  const WHY = { off: 'There’s no connection right now. Try again in a moment.', taken: 'There’s already an account with that email. Sign in instead.', login: 'That email and password don’t go together. Check both and try again.', mail: 'That doesn’t look like an email address.', weak: `The password needs at least ${Cloud.SHORT} characters.`, often: 'That were too many tries. Wait a few minutes.', gone: 'That account doesn’t exist any more.', test: 'In the app, this sends you an email with a link to choose a new password. The test version can’t send email.', other: 'That didn’t work. Try again in a moment.' };
  const because = e => WHY[e && e.why] || WHY.other, things = () => Sync.any({ ...Sync.minus(stats, Sync.none()), got: stats.got, cards: Library.all(), bought: Shop.mine() });
  const show1 = e => { if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); };
  let way = 'enter', waits = false, joined = null; // way: enter or join. joined: who has just signed in, until it's clear what happens to what was here
  function drawSign(w) { way = w; const j = way === 'join'; $('hSign').textContent = j ? 'Create account' : 'Sign in'; $('sSays').textContent = j ? 'With an account, your wins, trophies, tiles and cards are there on every device you sign in on.' : 'Use the email and password of your account.'; $('sGo').textContent = j ? 'Create account' : 'Sign in'; $('sOther').textContent = j ? 'Sign in instead' : 'I’m new here'; $('sForgot').hidden = j; $('sPass').autocomplete = j ? 'new-password' : 'current-password'; $('sWhy').textContent = ''; $('sHint').hidden = !j;/*[app]*/ $('sPriv').hidden = !j;/*[/app]*/ }
  function askSign(w, mail) { drawSign(w); if (mail) $('sMail').value = mail; $('sPass').value = ''; $('sPass').type = 'password'; $('sShow').textContent = 'Show'; open('dSign'); if (matchMedia('(pointer:fine)').matches) $(mail ? 'sPass' : 'sMail').focus(); }
  async function doSign() {
    if (waits) return; waits = true; $('sWhy').textContent = ''; const b = $('sGo'), t = b.textContent; b.disabled = true; b.textContent = 'One moment…'; if (document.activeElement) document.activeElement.blur();
    try {
      const w = await Cloud[way]($('sMail').value, $('sPass').value), docs = way === 'join' ? [] : await Cloud.read(); $('sPass').value = '';
      if (link.uid !== w.uid && things() && docs.some(d => Sync.any(d.data))) { joined = { w, docs }; $('dSign').close(); askKeep(); } else { attach(w, docs, true); $('dSign').close(); toastHome(way === 'join' ? 'Your account is ready.' : `Welcome back${prefs.name ? ', ' + prefs.name : ''}.`); }
    } catch (e) { if (e && e.why === 'taken') drawSign('enter'); $('sWhy').textContent = because(e); show1($('sWhy')); }
    waits = false; b.disabled = false; if (b.textContent === 'One moment…') b.textContent = way === 'join' ? 'Create account' : 'Sign in';
  }
  /* This device now belongs to that account. keep: what was here goes along */
  function attach(w, docs, keep) {
    const back = link.uid === w.uid && way !== 'join'; if (!back) { if (!keep) blank(); fresh1(); link.rest = Sync.none(); link.era = Sync.all(docs.map(d => d.data)).era; }
    link.uid = w.uid; link.mail = w.mail; cloudSays = ''; Library.part(true); absorb(docs, !back); for (const k in TIMED) if (!link.at[k]) link.at[k] = Date.now(); prefs.seen = SETS.filter(isOpen); signed = ''; save(); refresh(); if (at === 'me') drawMe(); sync();
  }
  /* Played here before signing in, and the account has something, too */
  const sums = (r, face, name) => `<div class="sum">${face}<p><b>${esc(name)}</b>${[many2(r.hands, 'hand'), many2(r.wins, 'win'), many2(Object.keys(r.got).length, 'trophy', 'trophies'), ...(r.cards.length ? [many2(r.cards.length, 'card')] : []), ...(Object.keys(r.bought).length ? [many2(Object.keys(r.bought).length, 'purchase')] : [])].join(', ')}</p></div>`, many2 = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;
  function askKeep() {
    const a = Sync.all(joined.docs.map(d => d.data)), f = a.face[0], face = f === 'photo' && a.photo && Faces.isPhoto(a.photo.small) ? Faces.photo(a.photo.small) : Faces.draw(f) || Faces.draw('bird.0');
    $('keep').innerHTML = `<p class="legend">${link.uid ? `What’s on this device is from ${esc(link.mail)}. It can be added to this account, too.` : 'You’ve played on this device without signing in. That can be added to your account.'}</p>${sums({ ...a, ...a.sum }, face, short(a.name[0] || '') || 'Your account')}${sums({ hands: stats.hands, wins: stats.wins, got: stats.got || {}, cards: Library.all(), bought: Shop.mine() }, '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="11" y="4" width="18" height="32" rx="4"/><path d="M18 32h4"/></svg>', 'This device')}<p class="legend">If you leave it out, it’s removed from this device.</p>`; open('dKeep');
  }
  const settle = keep => { const j = joined; joined = null; $('dKeep').close(); if (j) { attach(j.w, j.docs, keep); toastHome(keep ? 'Added. It’s all in your account now.' : `Welcome back${prefs.name ? ', ' + prefs.name : ''}.`); } };
  $('dKeep').addEventListener('close', () => { if (joined) { joined = null; Cloud.leave(); drawAcct(); } }); // thought better of it
  $('kYes').onclick = () => settle(true); $('kNo').onclick = () => settle(false);
  $('sGo').onclick = doSign; $('entry').onsubmit = e => { e.preventDefault(); doSign(); }; $('sOther').onclick = () => drawSign(way === 'join' ? 'enter' : 'join');
  $('sShow').onclick = () => { const i = $('sPass'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; $('sShow').textContent = on ? 'Hide' : 'Show'; };
  const forgot = async (mail, e) => { try { await Cloud.forgot(mail); e.textContent = `Sent to ${mail}. Open the link in that email.`; } catch (x) { e.textContent = mail || x.why !== 'mail' ? because(x) : 'Type your email first.'; } show1(e); };
  $('sForgot').onclick = () => forgot($('sMail').value.trim(), $('sWhy'));

  /* ---------- The account, in your profile ---------- */
  const CLOUD = '<svg viewBox="0 0 40 30" aria-hidden="true"><path d="M11 26h19a7 7 0 0 0 1-14 11 11 0 0 0-21-1 7.500 7.500 0 0 0 1 15z"/><path d="M20 21v-9M16 15.500l4-4 4 4"/></svg>';
  const ago = ms => ms < 9e4 ? 'just now' : ms < 54e5 ? `${Math.round(ms / 6e4)} minutes ago` : `at ${new Date(Date.now() - ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
  const acctSays = () => ({ busy: 'Saving…', off: 'No connection. Your progress is safe here and is saved online later.', gone: 'Sign in again to keep saving online.' })[cloudSays] || (savedAt ? `Saved online ${ago(Date.now() - savedAt)}.` : 'Saved online.');
  const acctHtml = () => !Cloud.can() ? '' : link.uid ? `<section class="box pad acct" id="acct"><i class="${cloudSays === 'off' || cloudSays === 'gone' ? 'bad' : ''}">${CLOUD}</i><p><b>${esc(link.mail)}</b><span id="acctSays" role="status">${acctSays()}</span></p><button class="btn on" data-acct="${cloudSays === 'gone' ? 'again' : 'more'}">${cloudSays === 'gone' ? 'Sign in' : 'Account'}</button></section>`
    : `<section class="box pad acct out" id="acct"><i>${CLOUD}</i><p><b>Your progress on every device</b><span>Sign in, and your wins, trophies, tiles and cards come along.</span></p><div class="two"><button class="btn on" data-acct="enter">Sign in</button><button class="btn" data-acct="join">Create account</button></div></section>`;
  function drawAcct() { const e = $('acct'); if (e && e.was !== (e.was = acctHtml())) { const h = e.was; e.outerHTML = h; if ($('acct')) $('acct').was = h; } if ($('dAcct').open && $('aSays')) $('aSays').textContent = acctSays(); }
  setInterval(() => { if (at === 'me' && !$('home').hidden && !document.hidden) { drawAcct(); freshen(15000); } }, 10000);
  function askAcct() {
    $('acctBody').innerHTML = `<p class="legend">Signed in as <b>${esc(link.mail)}</b>. <span id="aSays">${acctSays()}</span></p><button class="line-b" data-acct="save">Save now</button><button class="line-b" data-acct="pass">Change password<small>You get an email with a link.</small></button><button class="line-b" data-acct="leave"><span>Sign out</span><small>Your progress stays in your account. This device starts fresh.</small></button><button class="line-b" data-acct="end">Delete account<small>Your profile and everything in it is removed from the internet for good. This device keeps its copy.</small></button><div id="aEnd" hidden><label class="fld" for="aPass">Your password, to delete the account<input id="aPass" type="password" autocomplete="current-password" maxlength="100"></label><button class="btn go" data-acct="sure">Delete for good</button></div><p class="why" id="aWhy" role="status"></p>`; open('dAcct');
  }
  /* Nobody's progress is here any more */
  function blank() {
    const last = stats.last; Object.assign(stats, BLANK()); delete stats.fresh; stats.last = last; Object.assign(prefs, { name: '', face: 'bird.0', tiles: 'classic', table: 'match', big: false, card: 'house', custom: '' }); photo = {}; Store.set(FACE, '{}'); parked = null; Shop.clear(); Library.clear(); prefs.seen = SETS.filter(isOpen); Object.assign(link, LOOSE()); noted();
  }
  async function acct(what, b) {
    const says = t => { const e = $('aWhy'); if (e) { e.textContent = t; if (t) show1(e); } }; if (what === 'enter' || what === 'join') return askSign(what); if (what === 'again') return askSign('enter', link.mail); if (what === 'more') return askAcct();
    if (what === 'save') return saveAll(); if (what === 'pass') return forgot(link.mail, $('aWhy')); if (what === 'end') { $('aEnd').hidden = false; $('aPass').focus(); $('aEnd').scrollIntoView({ block: 'nearest' }); return; }
    if (T) return says('Leave the table first.');
    if (what === 'leave') {
      const s = b.querySelector('span'); if (!b.dataset.sure) { b.dataset.sure = 1; s.textContent = `Tap again to sign out${parked ? '. The match you left ends' : ''}`; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; s.textContent = 'Sign out'; } }, 4000); return; }
      if (b.disabled) return; b.disabled = true; if (cloudSays !== 'gone') await saveAll(); b.disabled = false; if (cloudSays === 'off' && !b.dataset.lose) { b.dataset.lose = 1; b.dataset.sure = 1; return says('The latest isn’t saved online yet, because there’s no connection. Tap Sign out again to leave without it.'); }
      clearTimeout(due); Cloud.leave(); blank(); fresh1(); cloudSays = ''; savedAt = 0; signed = signs(); Library.part(false); save(); $('dAcct').close(); apply(); if (at === 'me') drawMe(); return toastHome('Signed out. This device starts fresh.');
    }
    if (what === 'sure') {
      if (b.disabled) return; b.disabled = true; says(''); await stillness(); syncing = true; // nothing is written any more
      try { await Cloud.end($('aPass').value); } catch (e) { b.disabled = false; return says(e && e.why === 'login' ? 'That’s not the password of this account.' : because(e)); } finally { syncing = false; if (rerun) { rerun = false; later(300); } }
      clearTimeout(due); const at0 = { ...link.at }; Object.assign(link, LOOSE(), { at: at0, era: link.era }); fresh1(); noted(); cloudSays = ''; savedAt = 0; Library.part(false); save(); $('dAcct').close(); if (at === 'me') drawMe(); toastHome('Your account is deleted. What you had is still on this device.');
    }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-acct]'); if (b) acct(b.dataset.acct, b); });
