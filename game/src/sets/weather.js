/* Weather: Bams are thermometers, Craks are umbrellas, Dots are raindrops */
Sets.weather = { name: 'Weather', says: 'Bams are thermometers, Craks are umbrellas and Dots are raindrops.',
  falls: K => [K.L('M2-9L-2 9', '#bfe0f7', 2.200)], how: 'rain', // what drifts over the menus
  look: { face: '#f3f8fc', rim: '#4677ad', lining: '#f3f8fc', gloss: '#ffffff2e', hair: '#4677ad22', table: '#37709f', deep: '#234d72', well: '#14334e', teal: '#ffd76a',
  back: () => Kit.back('#4677ad', `<rect width="60" height="80" fill="#4677ad"/><g stroke="#a9cdec" stroke-width="1.500" stroke-linecap="round">${Array.from({ length: 24 }, (_, i) => { const x = 5 + i % 6 * 10 + (i / 6 | 0) % 2 * 5, y = 31 + (i / 6 | 0) * 13; return `<path d="M${x} ${y}l-2.200 6"/>`; }).join('')}</g><path d="M8 25a6.500 6.500 0 0 1 1.500-12.800A10 10 0 0 1 28 9.500a8 8 0 0 1 13.500 4.300A6 6 0 0 1 52 18.500 5.500 5.500 0 0 1 50 25z" fill="#eaf4fb"/>`) },
  draw({ P, L, C, O, E, R, at, around, star, spark, petals, glyph, letter, jester }) {
    const GREEN = '#288348', RED = '#cd3d2a', BLUE = '#2070bd', INK = '#25405f', CREAM = '#fdfbf2', SUN = '#f7b32b', AMBER = '#ee8a21', SKY = '#a9cdec', FOG = '#d5e5f1';
    const glass = (c, k, i) => { const top = [-2, -6, 1, -8, -4][i % 5]; return R(-3.300, -12, 6.600, 21, '#9fb6cc', 3.300) + C(0, 7.800, 4.700, '#9fb6cc') + R(-2.100, -10.800, 4.200, 18, CREAM, 2.100) + C(0, 7.800, 3.500, c) + L(`M0 7V${top}`, c, 2.300) + L('M4.900-8h2M4.900-4.500h2M4.900-1h2', '#9fb6cc', 1.100); };
    const drop = c => P('M0-10C3.200-5 7.200-1 7.200 3a7.200 7.200 0 0 1-14.400 0C-7.200-1-3.200-5 0-10z', c) + L('M-4 3.500a4.200 4.200 0 0 0 3 3.600', '#ffffffa6', 1.800);
    const shade = (a, b, w = 1) => P('M-23 0C-22-14-11-21 0-21S22-14 23 0C19-3.500 12-3.500 7.700 0 4-3.500-4-3.500-7.700 0-12-3.500-19-3.500-23 0z', a) + P('M-7.700 0C-8-9-5-17 0-21 5-17 8-9 7.700 0 4-3.500-4-3.500-7.700 0z', b) + L('M0-21v-3', INK, 2.200);
    const brolly = L('M31 58V73a3.300 3.300 0 0 0 6.600 0', INK, 2.400) + at(31, 62.500, 1.080, shade('#c63624', RED)), wan = z => glyph('萬', 31, 51, z, CREAM);
    const duck = L('M6 74h48', SKY, 2.200) + L('M13 77.500h12M33 77.500h16', SKY, 1.600) + L('M41 60V30', INK, 1.800) + at(38, 30, .92, shade('#1f6b3a', '#38a05e')) + P('M10 56C15 60 21 58 26 57 24 49 28 42 34 42s10 5 9 11c7 3 8 13 1 18-7 4-20 4-27-1-5-3-7-9-7-14z', SUN) + P('M20 62c6 5 15 5 19-1-2 9-14 10-19 1z', AMBER) + P('M42 48c4-1 9 0 10 2.500-1 3-7 4-10.500 2.500z', AMBER) + C(37.500, 48.500, 1.600, INK) + L('M24 75l-1.500-3M33 75v-3', AMBER, 2) + [[8, 38], [7, 49], [55, 38], [57, 52], [54, 64]].map(([x, y]) => at(x, y, .22, drop(BLUE))).join('');
    const swirl = at(31, 51, 1, [0, 180].map(a => `<g transform="rotate(${a})"><path d="M-1-15C10-17 19-8 19 2 19 6 18 9 16 12 17-1 9-9-3-9-6-9-9-8-11-6-10-11-6-14-1-15z" fill="${BLUE}"/><path d="M5-21C15-20 23-12 24-2 19-11 12-16 2-17z" fill="${SKY}"/></g>`).join('') + C(0, 0, 11.500, BLUE) + C(0, 0, 6.500, SKY) + C(0, 0, 3.200, CREAM));
    const cloud = (x, y, s, c) => at(x, y, s, P('M-14 8A7 7 0 0 1-12.500-5.800 9.500 9.500 0 0 1 5-9 8 8 0 0 1 14.500-2 5.300 5.300 0 0 1 14 8z', c));
    const flake = (r, w, c) => around(6, L(`M0 0V${-r}M0 ${-r * .55}l${-r * .26} ${-r * .24}M0 ${-r * .55}l${r * .26} ${-r * .24}`, c, w));
    const rain = [[17, 58], [27, 61], [37, 58], [45, 61]].map(([x, y]) => at(x, y, .34, drop(BLUE))).join(''), sky = R(9, 11, 42, 58, '#cfe4f5', 7), rim = w => `<rect x="${7 + w / 2}" y="${9 + w / 2}" width="${46 - w}" height="${62 - w}" rx="7" fill="none" stroke="${BLUE}" stroke-width="${w}"/>`;
    const bow = [[24, RED], [20.200, AMBER], [16.400, SUN], [12.600, '#43a35f'], [8.800, BLUE]].map(([r, c]) => `<path d="M${30 - r} 37a${r} ${r} 0 0 1 ${2 * r} 0" fill="none" stroke="${c}" stroke-width="3.900"/>`).join('');
    const maple = 'M0 21l-.8-9.500L-9 14l1-4L-18 3l3-2-3-7 6 .5 1.500-3L-5-2.500-7.500-14l4.500 2.500L0-20l3 8.500L7.500-14 5-2.500 10.500-8.500l1.500 3L18-6l-3 7 3 2L8 10l1 4-8.200-2.500z';
    return {
      ink: INK, suits: [GREEN, RED, BLUE], F: '#c0487d',
      bam: glass, dot: drop, bird: duck,
      crak: () => brolly + wan(18), crakSm: at(4.300, 11.500, .85, brolly + wan(18.500)),
      dots: { 1: swirl },
      wind: (l, x, y, z, sm) => (sm ? '' : L(`M4 ${y - 21}h13a3.600 3.600 0 1 0-3.600-3.600M3 ${y - 4}h8M46 ${y - 12}h9.500a3.600 3.600 0 1 1-3.600 3.600M49 ${y - 3}h8`, SKY, 2.200)) + `<g transform="translate(${x} ${y}) skewX(-9)">${letter(l, 1, 0, z, INK)}</g>`,
      green: bow + P('M4 64C6 50 20 40 30 40S54 50 56 64z', GREEN) + glyph('發', 30, 52, 21, CREAM) + cloud(9.500, 35.500, .56, '#c3d8e8') + cloud(50, 35.500, .56, '#c3d8e8'),
      greenSm: at(0, 3, 1, bow + P('M4 64C6 50 20 40 30 40S54 50 56 64z', GREEN) + glyph('發', 30, 52, 22, CREAM) + cloud(9.500, 35.500, .56, '#c3d8e8') + cloud(50, 35.500, .56, '#c3d8e8')),
      red: at(30, 33, 1, around(12, i => P(i % 2 ? 'M-2.600-20.500L0-25.500 2.600-20.500z' : 'M-4-20.500L0-29.500 4-20.500z', AMBER)) + C(0, 0, 19.500, RED)) + glyph('中', 30, 33, 27, CREAM),
      soap: sky + cloud(31, 38, 1.300, CREAM) + rain + rim(4.500), soapY: 44.500, soapSm: sky + cloud(30, 38, 1.350, CREAM) + at(0, 2, 1, rain) + rim(7),
      cap: jester('#6d9bc9', BLUE, '#6d9bc9', '#3d86c9', [at(0, -.3, .5, drop(BLUE)), at(0, 0, 1, C(0, 0, 5, FOG) + flake(4.600, 1.100, BLUE)), around(8, L('M0-3V-6.300', AMBER, 1.700)) + C(0, 0, 4, SUN)], P('M12 55.500a5 5 0 0 1 .8-9.600 6 6 0 0 1 9.700-2.200 7 7 0 0 1 12.500-.3 6 6 0 0 1 9.500 2.300 5 5 0 0 1 2.500 9.800z', CREAM) + L('M12 55.500a5 5 0 0 1 .8-9.600 6 6 0 0 1 9.700-2.200 7 7 0 0 1 12.500-.3 6 6 0 0 1 9.500 2.300 5 5 0 0 1 2.500 9.800z', '#8fb0cd', 1.300), P('M32 17l-7 11h4.500l-3 10 9-13h-5z', SUN)),
      jokerSm: '#ffe28a',
      blooms: [
        around(5, P('M0 0C-8-4-11.500-13-6-20L0-16.500 6-20C11.500-13 8-4 0 0z', '#f29bbb')) + around(5, L('M0-3V-10', '#d9507f', 1.300) + C(0, -11, 1.300, '#d9507f')) + C(0, 0, 3, '#d9507f'),
        petals(14, 21, 4, AMBER, .5) + petals(14, 18.500, 3.200, SUN, .5, 13) + C(0, 0, 8, '#6b4023') + around(8, C(0, -5, 1, SUN)) + C(0, 0, 1.200, SUN),
        P(maple, '#d9581f') + L('M0 20V-12M0 8L-12 1M0 8L12 1M0 0L-5-9M0 0L5-9', '#f3a267', 1.300),
        flake(20, 3.400, BLUE) + flake(12, 2.200, SKY) + C(0, 0, 2.500, CREAM),
      ],
    };
  } };
