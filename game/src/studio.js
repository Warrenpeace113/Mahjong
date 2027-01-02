/* ---------- The studio ----------
   This game is made by Oathward Games, and it only runs with the studio's name and logo in it. They are in the page's
   <template id="maker">. What the game can't do without (the characters and letters on the tiles, and its sounds) is locked with
   those very words and that very picture: see seal in build.py. If one is missing or has been changed, nothing comes out, and all
   there is to see is a note that says why. And before Play leaves the title screen, the plate has to be there for everyone to see. */
const Studio = (() => {
  const SEALED = '%%SEALED%%', bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const rot = (x, n) => x >>> n | x << 32 - n;
  /* SHA-256. The browser's own one only answers later, and not on every page */
  function sha(m) {
    const n = m.length, b = new Uint8Array(n + 72 >> 6 << 6), v = new DataView(b.buffer), h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], w = new Int32Array(64);
    b.set(m); b[n] = 128; v.setUint32(b.length - 4, n * 8);
    for (let i = 0; i < b.length; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = v.getInt32(i + t * 4);
      for (let t = 16; t < 64; t++) { const p = w[t - 15], q = w[t - 2]; w[t] = w[t - 16] + (rot(p, 7) ^ rot(p, 18) ^ p >>> 3) + w[t - 7] + (rot(q, 17) ^ rot(q, 19) ^ q >>> 10); }
      let [A, B, C, D, E, F, G, H] = h;
      for (let t = 0; t < 64; t++) { const x = H + (rot(E, 6) ^ rot(E, 11) ^ rot(E, 25)) + (E & F ^ ~E & G) + K[t] + w[t] | 0, y = (rot(A, 2) ^ rot(A, 13) ^ rot(A, 22)) + (A & B ^ A & C ^ B & C) | 0; H = G; G = F; F = E; E = D + x | 0; D = C; C = B; B = A; A = x + y | 0; }
      [A, B, C, D, E, F, G, H].forEach((x, t) => { h[t] = h[t] + x | 0; });
    }
    const o = new Uint8Array(32), u = new DataView(o.buffer); h.forEach((x, t) => u.setInt32(t * 4, x)); return o;
  }

  const t = document.getElementById('maker'), said = q => { const e = t && t.content.querySelector(q); return e ? e.textContent.trim() : ''; };
  const words = () => [said('b'), said('i'), said('small')], logo = () => { const e = t && t.content.querySelector('img'); return e ? e.getAttribute('src') : ''; };
  /* What was locked, or null */
  function unlock() {
    const key = sha(new TextEncoder().encode(words().join('|') + '|' + logo())), b = bytes(SEALED), out = new Uint8Array(b.length - 32), block = new Uint8Array(36); block.set(key);
    for (let i = 0, k; i < out.length; i++) { if (!(i & 31)) { new DataView(block.buffer).setUint32(32, i >> 5); k = sha(block); } out[i] = b[i + 32] ^ k[i & 31]; }
    return sha(out).every((x, i) => x === b[i]) ? JSON.parse(new TextDecoder().decode(out)) : null;
  }
  /* The note that stands here instead of the game */
  function shut() {
    for (const d of document.querySelectorAll('dialog[open]')) d.close(); const e = document.createElement('main'); e.id = 'shut';
    e.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-content:center;justify-items:center;gap:14px;padding:28px;text-align:center;background:#1c2833;color:#f3f6f9';
    e.innerHTML = '<h1 style="font-size:31px">This copy of the game is not complete</h1><p style="max-width:34ch;font-size:17px;line-height:1.45">American Mahjong is made by Oathward Games, and only runs with the studio’s name and logo in it. Here they are missing or have been changed.</p>';
    document.body.append(e); return e;
  }
  function open() { const d = unlock(); if (d) return d; shut(); throw new Error('The name or the logo of the studio is missing'); }

/*[claude]*/  /* Only in the test version: take the name out while the game runs, to see that it really stops. The button puts it back */
  function rob() {
    const e = t.content.querySelector('b'), was = e.textContent; e.textContent = ''; try { open(); e.textContent = was; } catch {
      const s = document.getElementById('shut'), b = document.createElement('button'); b.className = 'btn go'; b.style.cssText = 'margin-top:10px;padding-inline:26px'; b.textContent = 'Put the name back'; b.onclick = () => { e.textContent = was; s.remove(); }; s.append(b); b.focus();
    }
  }
/*[/claude]*/
  /* The studio's plate, as a drawing that fits a box: 'wide' next to each other, 'short' with the last line in two, 'high' on top of each other */
  const line = (s, x, y, z, w, k, c) => `<text class="tn" x="${x}" y="${y}" font-size="${z}" fill="${c}" style="font-weight:${k}"${w ? ` textLength="${w}"` : ''}>${s}</text>`, INK = '#14202b', STEEL = '#3d5265';
  const SHAPES = { wide: [389, 83, [20, 2.5, 80, 78], 117, 35.6, 33, 236, 14], short: [258, 83, [6, 4, 77, 75], 92, 30, 24.5, 155, 12.5], high: [258, 173, [77, 5, 104, 101.5], 46, 130, 25, 166, 13.5] }; // the last number: how large the small print is
  const fits = (w, h) => Object.entries(SHAPES).map(([k, s]) => [Math.min(w / s[0], h / s[1]) * s[7], k]).sort((a, b) => b[0] - a[0])[0][1]; // the one that is easiest to read in there
  /* The second word of the name, as wide as the first: a long one is spaced out, a short one stands between two lines */
  function second(s, x, y, z, w) {
    const l = s.length * z * 1.25; if (l > w * .7) return line(s, x + .5, y, z, w - 1, 600, STEEL);
    const at = x + (w - l) / 2, gap = z * .8, rule = (p, q) => `<path d="M${p.toFixed(1)} ${(y - z * .35).toFixed(1)}H${q.toFixed(1)}" stroke="${STEEL}" stroke-width="${(z * .11).toFixed(1)}"/>`; return rule(x + 1, at - gap) + line(s, at.toFixed(1), y, z, l.toFixed(1), 600, STEEL) + rule(at + l + gap, x + w - 1);
  }
  const safe = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  function plate(kind) {
    const [a, b, c] = words().map(safe), [w, h, pic, x, y, z, l] = SHAPES[kind];
    const cut = c.lastIndexOf(' ', c.length / 2 + 1), last = kind === 'wide' ? line(c, x + .5, 70.5, 14, l - 1, 500, STEEL) : kind === 'high' ? line(c, 17, 164, 13.5, 224, 500, STEEL) : line(c.slice(0, cut), x + .5, 60.5, 12.5, 0, 500, STEEL) + line(c.slice(cut + 1), x + .5, 73.5, 12.5, 0, 500, STEEL);
    return `<svg class="maker" viewBox="0 0 ${w} ${h}" role="img" aria-label="${[a, b].join(' ')}. ${c}"><image href="${safe(logo())}" x="${pic[0]}" y="${pic[1]}" width="${pic[2]}" height="${pic[3]}"/>${line(a, x, y, z, l, 700, INK)}${second(b, x, kind === 'wide' ? 52.3 : y + 15.5, kind === 'wide' ? 14.5 : 13, l)}${last}</svg>`;
  }
  /* Whether the plate in there can be seen, as it should be */
  function shows(e) {
    const s = e && e.querySelector('svg.maker'), i = s && s.querySelector('image'), l = s ? [...s.querySelectorAll('text')] : []; if (!i || i.getAttribute('href') !== logo() || l.map(x => x.textContent).join(' ') !== words().join(' ') || !unlock()) return false;
    for (const x of [i, ...l]) { const r = x.getBoundingClientRect(); if (r.width < 24 || r.height < 5) return false; }
    for (let x = i; x && x !== document; x = x.parentNode) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility !== 'visible' || +c.opacity < .9) return false; }
    return l.every(x => +getComputedStyle(x).opacity >= .9 && getComputedStyle(x).display !== 'none');
  }
  return { open, unlock, plate, fits, shows, shut/*[claude]*/, rob/*[/claude]*/, name: () => words().slice(0, 2).join(' '), line: () => words()[2] };
})();
const { GLYPHS, LETTERS, SOUNDS } = Studio.open();
