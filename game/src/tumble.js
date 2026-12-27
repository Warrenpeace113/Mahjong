/* ---------- Falling tiles ----------
   Behind the title and the main menu solid mahjong tiles fall slowly, turning over and over: a layer for the face, a layer
   for the back, round corners, worn edges, and a lamp at the top left. The far ones are small and slow and take on the
   color of the table. The graphics chip draws them, and where there is none, they are drawn by hand and a little simpler. */
const Tumble = (() => {
  const { sin, cos, sqrt, floor, PI, min, max, abs, round, hypot, random } = Math, clamp = (v, a, b) => min(b, max(a, v)), rnd = (a, b) => a + random() * (b - a);
  const FAR = [[.42, .5, 42], [.62, .68, 32], [.9, .86, 24]]; // how big, how clear and how long on the way down
  const KINDS = ['0', '31', '34a', '4', '27', '32', '20', '35', '34c', '9', '33', '24', '5', '34b', '28', '17', '18', '2', '30', '34d', '22', '13', '7', '29'];
  const one = ([x, y, z]) => { const l = hypot(x, y, z); return [x / l, y / l, z / l]; }, LAMP = one([-.42, -.62, .72]), GLINT = one([LAMP[0], LAMP[1], LAMP[2] + 1]); // what faces GLINT throws the lamp's light into your eyes
  /* A tile is 1 wide, 4/3 high and THICK deep, its corners are ROUND, and at SPLIT its two layers meet */
  const THICK = .56, SPLIT = .03, ROUND = .12, A = .5, B = 2 / 3, C = THICK / 2, EDGE = 26; // EDGE: so far from the top and the bottom they come out of the table and go back into it. On Android the page ends below the clock, and nothing should look cut off there
  const around = steps => [[A - ROUND, ROUND - B, -90], [A - ROUND, B - ROUND, 0], [ROUND - A, B - ROUND, 90], [ROUND - A, ROUND - B, 180]].flatMap(([x, y, a]) => Array.from({ length: steps + 1 }, (_, i) => { const t = (a + 90 * i / steps) * PI / 180; return [x, y, cos(t), sin(t)]; })); // its outline: the middle of a corner, and from there outward

  /* Colors, as [red, green, blue, clear] */
  const rgb = c => { const h = c.trim().slice(1), l = h.length < 6 ? [...h].map(x => x + x) : h.match(/../g); return [0, 1, 2, 3].map(i => i < l.length ? parseInt(l[i], 16) : 255); };
  const mix = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k), hex = c => '#' + c.slice(0, 3).map(v => round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join(''), veil = c => `rgba(${c.slice(0, 3).map(round)},`, WHITE = [255, 255, 255];

  /* A picture made from SVG can't use the page's fonts, so its letters are outlines (see letters.py) */
  const spelled = s => s.replace(/<text ([^>]*)>([^<]*)<\/text>/g, (_, a, word) => {
    const of = n => (a.match(new RegExp('(?:^| )' + n + '="([^"]*)"')) || [])[1], font = LETTERS[/class="tn"/.test(a) ? 'jost' : 'capra'], k = of('font-size') / 1000; let x = 0;
    const d = [...word].map(c => { const [w, p] = font[c] || [300, '']; x += w; return `<path transform="translate(${x - w} 0)" d="${p}"/>`; }).join(''), wide = of('textLength') ? of('textLength') / x : k, line = of('stroke');
    return `<g transform="translate(${of('x')} ${of('y')}) scale(${wide} ${k}) translate(${/middle/.test(a) ? -x / 2 : 0} 0)" fill="${of('fill')}"${line ? ` stroke="${line}" stroke-width="${of('stroke-width') / k}" stroke-linejoin="round"` : ''}>${d}</g>`;
  });
  const picture = url => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = url; });
  const paintBack = (p, c, w, h) => { p.fillStyle = hex(c.rear); p.fillRect(0, 0, w, h); if (c.behind) return p.drawImage(c.behind, 0, 0, w, h); const d = p.createLinearGradient(0, 0, w, h); d.addColorStop(0, '#f6bd5c'); d.addColorStop(.6, '#dd9128'); d.addColorStop(1, '#eaa53a'); p.fillStyle = d; p.fillRect(0, 0, w, h); };

  let Xx = 0, Xy = 0, Xz = 0, Yx = 0, Yy = 0, Yz = 0, Zx = 0, Zy = 0, Zz = 0; // where the tile's own right, down and out point now

  /* ---- On the graphics chip ---- */
  const glsl = v => `vec3(${v.map(x => x.toFixed(4))})`;
  const PLACE = `attribute vec3 p, n, q; uniform mat3 turn; uniform vec4 at, face, back; varying vec3 N, P, Q;
void main() {
  vec3 v = turn * p; float f = 1. - v.z / 7.; vec4 c = q.z > 2.5 ? back : face;
  N = turn * n; P = v; Q = vec3(c.xy + q.xy * c.zw, q.z); gl_Position = vec4(at.xy * f + v.xy * at.zw, 0., f);
}`, TINT = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D pics; uniform vec3 front, rear, dark, table; uniform float clear; uniform vec2 edge; varying vec3 N, P, Q;
void main() {
  vec3 n = normalize(N), eye = normalize(vec3(-P.xy, 2.6 - P.z)), c = Q.z < .5 ? front : Q.z < 1.5 ? rear : texture2D(pics, Q.xy).rgb;
  float lit = clamp(.2 + .86 * dot(n, ${glsl(LAMP)}), 0., 1.), shine = pow(max(dot(n, normalize(${glsl(LAMP)} + eye)), 0.), 34.) * (Q.z < 1.5 ? .7 : .42);
  c = mix(mix(c, dark, .62), mix(c, vec3(1.), .1), lit); gl_FragColor = vec4(mix(table, mix(c, vec3(1.), shine), clear * clamp(min(gl_FragCoord.y, edge.x - gl_FragCoord.y) / edge.y, 0., 1.)), 1.);
}`;
  function chip(cv) {
    const gl = cv.getContext('webgl', { antialias: true, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }); if (!gl) return null;
    /* The tile as triangles. Of every corner: where it is, which way it faces, where in its picture, and 0 front layer, 1 rear layer, 2 face, 3 back */
    const mesh = [], ring = around(5), WEAR = .05, rows = []; for (let i = 0; i <= 3; i++) { const a = PI / 2 * (1 - i / 3); rows.push([ROUND - WEAR + WEAR * cos(a), C - WEAR + WEAR * sin(a), cos(a), sin(a), 0]); }
    rows.push([ROUND, SPLIT, 1, 0, 0], [ROUND, SPLIT, 1, 0, 1]); for (let i = 0; i <= 3; i++) { const a = -PI / 2 * i / 3; rows.push([ROUND - WEAR + WEAR * cos(a), WEAR - C + WEAR * sin(a), cos(a), sin(a), 1]); }
    ring.forEach((e, i) => {
      const next = ring[(i + 1) % ring.length], put = ([x, y, u, v], [r, z, o, h, k]) => mesh.push(x + u * r, y + v * r, z, u * o, v * o, h, 0, 0, k);
      rows.slice(1).forEach((lo, j) => { const hi = rows[j]; if (hi[4] === lo[4]) { put(e, hi); put(e, lo); put(next, lo); put(e, hi); put(next, lo); put(next, hi); } });
      for (const [k, s, l] of [[2, 1, [null, e, next]], [3, -1, [null, next, e]]]) for (const c of l) { const x = c ? c[0] + c[2] * (ROUND - WEAR) : 0, y = c ? c[1] + c[3] * (ROUND - WEAR) : 0; mesh.push(x, y, s * C, 0, 0, s, x * s + A, (y + B) / (2 * B), k); }
    });
    let u = {}, gone = false, last = null; const count = mesh.length / 9;
    function setup() {
      const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, PLACE], [gl.FRAGMENT_SHADER, TINT]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return !!gl.isContextLost();
      gl.useProgram(p); u = Object.fromEntries(['turn', 'at', 'face', 'back', 'pics', 'front', 'rear', 'dark', 'table', 'clear', 'edge'].map(n => [n, gl.getUniformLocation(p, n)])); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
      ['p', 'n', 'q'].forEach((n, i) => { const a = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, i * 12); }); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); return true;
    }
    if (!setup()) return null;
    const me = {
      ok: () => !gone && !gl.isContextLost(),
      ground(c) { if (me.ok()) gl.clearColor(c[0] / 255, c[1] / 255, c[2] / 255, 1); }, // the table behind the tiles. The oldest iPhones' engine can show black where there is nothing
      dress(c) { // all pictures side by side on one sheet
        last = c; if (!me.ok()) return; me.ground(c.table); const w = min(236, round(unit * FAR[2][0] * dpr)), h = round(w * 4 / 3), GAP = 8, kinds = [...c.faces.keys()]; let size = 512; while (floor(size / (w + 2 * GAP)) * floor(size / (h + 2 * GAP)) < kinds.length + 1) size *= 2;
        const sheet = document.createElement('canvas'), p = sheet.getContext('2d'), wide = floor(size / (w + 2 * GAP)); sheet.width = sheet.height = size; me.cells = new Map();
        [...kinds, null].forEach((k, i) => {
          const x = i % wide * (w + 2 * GAP), y = floor(i / wide) * (h + 2 * GAP), ring = k ? c.hair : c.gloss, t = (k ? .012 : .035) * w + .05 * w; p.save(); p.beginPath(); p.rect(x, y, w + 2 * GAP, h + 2 * GAP); p.clip(); p.fillStyle = hex(k ? c.face : c.rear); p.fillRect(x, y, w + 2 * GAP, h + 2 * GAP); p.translate(x + GAP, y + GAP);
          if (!k) paintBack(p, c, w, h); else if (c.faces.get(k)) p.drawImage(c.faces.get(k), 0, 0, w, h); if (ring[3]) { p.strokeStyle = veil(ring) + (ring[3] / 255).toFixed(3) + ')'; p.lineWidth = 2 * t; p.strokeRect(0, 0, w, h); } p.restore(); me.cells.set(k, [(x + GAP) / size, (y + GAP) / size, w / size, h / size]);
        });
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        for (const n of ['front', 'rear', 'dark', 'table']) gl.uniform3fv(u[n], c[n].slice(0, 3).map(v => v / 255)); gl.uniform4fv(u.back, me.cells.get(null)); sheet.width = 0;
      },
      start() { gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.edge, cv.height, EDGE * dpr); gl.clear(gl.COLOR_BUFFER_BIT); }, end() {},
      tile(t, x, y, w) { const l = t.level, c = me.cells && me.cells.get(t.kind); if (!c) return; gl.uniformMatrix3fv(u.turn, false, [Xx, Xy, Xz, Yx, Yy, Yz, Zx, Zy, Zz]); gl.uniform4f(u.at, 2 * x / cv.width - 1, 1 - 2 * y / cv.height, 2 * w / cv.width, -2 * w / cv.height); gl.uniform4fv(u.face, c); gl.uniform1f(u.clear, FAR[l][1]); gl.drawArrays(gl.TRIANGLES, 0, count); },
    };
    /* The system may take the chip away, for example while the game is in the background. It mostly gives it back */
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gone = true; }); cv.addEventListener('webglcontextrestored', () => { gone = false; if (setup() && last) { me.dress(last); if (!raf) paint(); } });
    return me;
  }

  /* ---- By hand ----
     First the sides you can see, each as light as it faces the lamp, then the face or the back. The worn edges of the far ones are too small to see */
  const SHADES = 64, LIT = .75, light = (c, dark, s) => s < LIT ? mix(mix(c, dark, .62), mix(c, WHITE, .1), s / LIT) : mix(c, WHITE, .1 + (s - LIT) * 3.2); // 0 is in the dark, LIT is under the lamp, and what is more than that shines
  const shade = (x, y, z) => clamp(.15 + .64 * (x * LAMP[0] + y * LAMP[1] + z * LAMP[2]), 0, LIT), shine = (x, y, z) => .25 * max(0, x * GLINT[0] + y * GLINT[1] + z * GLINT[2]) ** 14;
  function hand(cv) {
    const g = cv.getContext('2d'), N = 11, MODEL = [[0, 2], [.035, 3], [.035, 4]].map(([wear, steps]) => { // each part of the outline: from here to there, which way it faces, and the same around the face
      const line = r => around(steps).map(([x, y, u, v]) => [x + u * r, y + v * r]), out = line(ROUND), face = line(ROUND - wear), next = i => (i + 1) % out.length;
      return { wear, face, edge: Float64Array.from(out.flatMap(([x, y], i) => { const [u, v] = out[next(i)], d = hypot(u - x, v - y); return [x, y, u, v, (v - y) / d, (x - u) / d, ...face[i], ...face[next(i)], d]; })) };
    });
    const shape = (c, l, w, less = 0) => { c.beginPath(); MODEL[l].face.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((x * (1 - 2 * less) + A) * w, (y * (1 - 1.5 * less) + B) * w)); c.closePath(); }; // the outline of a face, w wide. less: how much smaller
    let look = null;
    /* The sides between two heights, from t to u, in the colors of one layer. k: 1 around the face, -1 around the back, 0 in between. What faces away from you isn't drawn */
    function sides(e, w, colors, tx, ty, ux, uy, k) {
      const under = k ? 1 - 1.6 / w : 1, p = k ? 6 : 0; // the worn edge reaches a little under the face, so that nothing shows between them
      for (let i = 0; i < e.length; i += N) {
        const nx = e[i + 4], ny = e[i + 5]; let az = nx * Xz + ny * Yz, ax = nx * Xx + ny * Yx, ay = nx * Xy + ny * Yy; if (k) { ax = (ax + k * Zx) * .7071; ay = (ay + k * Zy) * .7071; az = (az + k * Zz) * .7071; } if (az <= 0) continue;
        const on = 1 + .5 / (e[i + 10] * w), x = e[i] * w, y = e[i + 1] * w, X = x + (e[i + 2] * w - x) * on, Y = y + (e[i + 3] * w - y) * on, a = e[i + p] * w * under, b = e[i + p + 1] * w * under, c = a + (e[i + p + 2] * w * under - a) * on, d = b + (e[i + p + 3] * w * under - b) * on; // and a little under the next one
        g.fillStyle = colors[round((shade(ax, ay, az) + shine(ax, ay, az)) * (SHADES - 1))]; g.beginPath(); g.moveTo(tx + x * Xx + y * Yx, ty + x * Xy + y * Yy); g.lineTo(tx + X * Xx + Y * Yx, ty + X * Xy + Y * Yy); g.lineTo(ux + c * Xx + d * Yx, uy + c * Xy + d * Yy); g.lineTo(ux + a * Xx + b * Yx, uy + a * Xy + b * Yy); g.fill();
      }
    }
    return {
      slow: true, ok: () => true, ground() {},
      dress(c) {
        const side = (l, draw, ring, wide) => { // one side of a tile, ready to be turned
          const w = round(unit * FAR[l][0] * dpr), h = round(w * 4 / 3), e = document.createElement('canvas'); e.width = w; e.height = h; const p = e.getContext('2d'); shape(p, l, w, .012); p.save(); p.clip(); draw(p, w, h);
          p.lineJoin = 'round'; p.strokeStyle = veil(ring) + (ring[3] / 255).toFixed(3) + ')'; p.lineWidth = 2 * w * (wide + MODEL[l].wear); shape(p, l, w); p.stroke(); p.fillStyle = veil(c.table) + (1 - FAR[l][1]).toFixed(3) + ')'; p.fillRect(0, 0, w, h); p.restore(); return e;
        };
        const faces = new Map(); for (const t of tiles) if (!faces.has(t.kind + t.level)) faces.set(t.kind + t.level, side(t.level, (p, w, h) => { p.fillStyle = hex(c.face); p.fillRect(0, 0, w, h); if (c.faces.get(t.kind)) p.drawImage(c.faces.get(t.kind), 0, 0, w, h); }, c.hair, .012));
        const far = f => FAR.map(([, o]) => f(x => mix(c.table, x, o))), flat = x => far(m => hex(m(x))), lit = x => far(m => Array.from({ length: SHADES }, (_, q) => hex(m(light(x, c.dark, q / (SHADES - 1))))));
        look = { ground: veil(c.table), faces, backs: FAR.map((_, l) => side(l, (p, w, h) => paintBack(p, c, w, h), c.gloss, .03)), face: flat(c.face), back: flat(c.behind ? c.rear : [229, 160, 65]), front: lit(c.front), rear: lit(c.rear), dark: far(m => veil(m(c.dark))), white: far(m => veil(m(WHITE))) };
      },
      start() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'medium'; },
      end() { g.setTransform(1, 0, 0, 1, 0, 0); for (const [y, up] of [[0, 0], [cv.height - EDGE * dpr, 1]]) { const f = g.createLinearGradient(0, y, 0, y + EDGE * dpr); f.addColorStop(up, look.ground + '1)'); f.addColorStop(1 - up, look.ground + '0)'); g.fillStyle = f; g.fillRect(0, y, cv.width, EDGE * dpr); } },
      tile(t, x, y, w) {
        const l = t.level, pic = look && look.faces.get(t.kind + l); if (!pic) return; const { wear, edge } = MODEL[l], at = h => [x + Zx * h * w, y + Zy * h * w], bit = wear ? .8 / w : 0, [fx, fy] = at(C), [bx, by] = at(-C), [ex, ey] = at(C - wear + bit), [hx, hy] = at(wear - C - bit), [qx, qy] = at(C - wear), [ox, oy] = at(wear - C), [sx, sy] = at(SPLIT);
        g.setTransform(1, 0, 0, 1, 0, 0); sides(edge, w, look.rear[l], ex, ey, hx, hy, 0); sides(edge, w, look.front[l], ex, ey, sx, sy, 0); if (wear) { sides(edge, w, look.front[l], qx, qy, fx, fy, 1); sides(edge, w, look.rear[l], ox, oy, bx, by, -1); }
        if (abs(Zz) < .004) return; const k = Zz > 0 ? 1 : -1, i = k > 0 ? pic : look.backs[l], px = k > 0 ? fx : bx, py = k > 0 ? fy : by, iw = i.width, q = w / iw, f = 1 - shade(Zx * k, Zy * k, Zz * k) / LIT, h = shine(Zx * k, Zy * k, Zz * k) * 1.6;
        g.setTransform(Xx * k * q, Xy * k * q, Yx * q, Yy * q, px - (Xx * k * A + Yx * B) * w, py - (Xy * k * A + Yy * B) * w); shape(g, l, iw); g.fillStyle = (k > 0 ? look.face : look.back)[l]; g.fill(); g.drawImage(i, 0, 0);
        if (f > .02) { shape(g, l, iw, -.008); g.fillStyle = look.dark[l] + (f * .62).toFixed(3) + ')'; g.fill(); } if (h > .02) { shape(g, l, iw); g.fillStyle = look.white[l] + h.toFixed(3) + ')'; g.fill(); }
      },
    };
  }

  /* ---- The tiles and their way down ---- */
  let box = null, cv = null, pen = null, W = 0, H = 0, dpr = 1, unit = 0, tiles = [], still = false, raf = 0, last = 0, clock = 0, look = null, want = '', making = 0, soon = 0, wish = null, heard = false;
  function tile(i) {
    const level = i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2, a = rnd(0, 2 * PI), z = rnd(-.3, .3), k = sqrt(1 - z * z), p = rnd(-.45, .45), q = rnd(-.45, .45), r = rnd(-.5, .5), by = (m, n) => m.map(v => [0, 1, 2].map(j => v[0] * n[0][j] + v[1] * n[1][j] + v[2] * n[2][j]));
    const tilt = by([[1, 0, 0], [0, cos(p), -sin(p)], [0, sin(p), cos(p)]], by([[cos(q), 0, sin(q)], [0, 1, 0], [-sin(q), 0, cos(q)]], [[cos(r), -sin(r), 0], [sin(r), cos(r), 0], [0, 0, 1]]));
    return { level, kind: KINDS[i * 5 % KINDS.length], x: (i * .7549 + .1) % 1, from: (i * .5698 + .35) % 1, drift: rnd(-35, 35), sec: FAR[level][2] * rnd(.88, 1.12), axis: [cos(a) * k, sin(a) * k, z], tilt, spin: 2 * PI / rnd(12, 23) * (random() < .5 ? -1 : 1), turn: rnd(0, 2 * PI) };
  }
  function draw(t) {
    const l = t.level, w = unit * FAR[l][0] * dpr, way = (clock / t.sec + t.from) % 1, x = (t.x * 1.04 - .02) * W * dpr + t.drift * way * dpr, y = -w + (H * dpr + 2 * w) * way;
    const a = t.turn + clock * t.spin, s = sin(a), c = cos(a), d = 1 - c, [u, v, z] = t.axis, m = t.tilt, r0 = c + u * u * d, r1 = u * v * d - z * s, r2 = u * z * d + v * s, r3 = v * u * d + z * s, r4 = c + v * v * d, r5 = v * z * d - u * s, r6 = z * u * d - v * s, r7 = z * v * d + u * s, r8 = c + z * z * d;
    Xx = r0 * m[0][0] + r1 * m[1][0] + r2 * m[2][0]; Xy = r3 * m[0][0] + r4 * m[1][0] + r5 * m[2][0]; Xz = r6 * m[0][0] + r7 * m[1][0] + r8 * m[2][0]; Yx = r0 * m[0][1] + r1 * m[1][1] + r2 * m[2][1]; Yy = r3 * m[0][1] + r4 * m[1][1] + r5 * m[2][1]; Yz = r6 * m[0][1] + r7 * m[1][1] + r8 * m[2][1]; Zx = r0 * m[0][2] + r1 * m[1][2] + r2 * m[2][2]; Zy = r3 * m[0][2] + r4 * m[1][2] + r5 * m[2][2]; Zz = r6 * m[0][2] + r7 * m[1][2] + r8 * m[2][2];
    pen.tile(t, x, y, w);
  }
  function paint() { if (!W || !look || !pen.ok()) return; pen.start(); for (let l = 0; l < FAR.length; l++) for (const t of tiles) if (t.level === l) draw(t); pen.end(); }
  function sheet(byHand) { const e = document.createElement('canvas'); if (cv) cv.replaceWith(e); else box.prepend(e); cv = e; pen = !byHand && chip(cv) || null; if (!pen) { if (!byHand) return sheet(true); pen = hand(cv); } if (W) { cv.width = round(W * dpr); cv.height = round(H * dpr); } }
  function measure() {
    const w = innerWidth, h = innerHeight, d = min(2, devicePixelRatio || 1); if (!w || !h || w === W && h === H && d === dpr) return;
    W = w; H = h; dpr = d; cv.width = round(W * dpr); cv.height = round(H * dpr); const was = unit; unit = clamp(sqrt(W * H) / 7.6, 62, 118);
    const many = round(clamp(W * H / 19000, 14, 28)), more = many > tiles.length; while (tiles.length < many) tiles.push(tile(tiles.length)); tiles.length = many; if (look && (more || abs(unit / was - 1) > .04)) dress();
  }
  /* The pictures and the colors of the set in use, on the table in use */
  async function dress() {
    clearTimeout(soon); soon = 0; const mine = ++making, key = want, set = key.split('|')[0], css = getComputedStyle(box), v = n => css.getPropertyValue('--' + n).trim(), w = round(unit * FAR[2][0] * dpr), faces = new Map();
    const c = { key, faces, table: rgb(v('table')), dark: mix([54, 40, 62], rgb(v('deep')), .5), face: rgb(v('face')), front: rgb(v('lining')), rear: rgb(v('rim')), gloss: rgb(v('gloss')), hair: rgb(v('hair')) }, url = (v('back').match(/url\("([^"]+)"\)/) || [])[1]; c.behind = url ? await picture(url) : null;
    for (const k of new Set(tiles.map(t => t.kind))) { faces.set(k, await picture('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${round(w * 4 / 3)}" viewBox="0 0 60 80">${spelled(Art.any(set, parseInt(k), false, 'abcd'.indexOf(k[2])))}</svg>`))); if (mine !== making) return; }
    look = c; try { pen.dress(c); } catch { sheet(true); pen.dress(c); } cv.style.opacity = 1; if (!raf) paint();
  }

  const seen = () => !box.parentNode.hidden && !box.classList.contains('off'); let lost = 0, before = 0, pace = 16, slow = 0, tired = false;
  function step(now) {
    raf = 0; if (still || !seen()) return; raf = requestAnimationFrame(step); const gap = min(1000, now - before); before = now;
    pace += (min(100, gap) - pace) * .05; slow = pace > 45 ? slow + gap : 0; if (slow > 6000) { tired = still = true; } // too much for this phone: from now on they hang still, and the menus stay quick
    if (now - last < (pen.slow ? 30 : 12)) return; clock += clamp((now - last) / 1000, 0, .05); last = now; // 60 pictures a second are enough, and by hand 30
    if (pen.ok()) lost = 0; else if (!lost) lost = now; else if (now - lost > 2500) { lost = 0; sheet(true); pen.dress(look); cv.style.opacity = 1; } paint(); // the chip doesn't come back: then by hand
  }
  return {
    KINDS,
    /* The tiles that fall in el. what: the set and the table in use. calm: they hang still. Called whenever one of these changes or el shows again */
    show(el, what, calm) {
      if (!box) { const first = !wish; wish = [el, what, calm]; if (first) requestAnimationFrame(() => setTimeout(() => { box = wish[0]; sheet(); this.show(...wish); }, 30)); return; } // the screen itself comes first
      if (!heard) { heard = true; addEventListener('resize', () => { if (!seen()) W = 0; else { measure(); if (!raf) paint(); } }); }
      still = calm || tired; const on = seen(); if (on || !unit) measure(); if (what !== want) pen.ground(rgb(getComputedStyle(el).getPropertyValue('--table'))); if (what !== want || soon && on) { want = what; clearTimeout(soon); soon = setTimeout(dress, on ? 0 : 700); } // the pictures can wait while nobody sees them
      if (on && !still && !raf) { last = before = performance.now(); raf = requestAnimationFrame(step); } else if (on && still) paint();
    },
    /* for the tests */
    state: () => ({ running: !!raf, still, tired, pace, tiles: tiles.length, look: look && look.key, clock, chip: !!pen && !pen.slow }), hold(at) { still = true; clock = at; paint(); },
  };
})();
