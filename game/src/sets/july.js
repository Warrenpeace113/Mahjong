/* The Fourth of July: Bams are rockets, Craks are Uncle Sam's hats, Dots are star buttons */
Sets.july = { name: 'Fourth of July', says: 'Bams are rockets, Craks are Uncle Sam’s hats and Dots are star buttons.',
  falls: K => ['#fcfbf6', '#ffd98a', '#8fb0ea'].map(c => K.star(0, 0, 8, c)), // what drifts over the menus
  look: { face: '#fcfbf6', rim: '#24407f', lining: '#fcfbf6', gloss: '#ffffff33', hair: '#24407f1f', table: '#9b2a35', deep: '#6d1a24', well: '#470f17', teal: '#ffd98a',
  back: () => Kit.back('#24407f', `<rect width="60" height="80" fill="#fcfbf6"/><path d="M0 0h60v35H0z" fill="#24407f"/><g fill="#c4262e">${[0, 1, 2, 3, 4].map(i => `<path d="M${i * 13.33} 35h6.67v45h-6.67z"/>`).join('')}</g><g fill="#fcfbf6">${[[10, 9], [30, 9], [50, 9], [20, 18], [40, 18], [10, 27], [30, 27], [50, 27]].map(([x, y]) => `<path transform="translate(${x} ${y}) scale(.42)" d="M0-9l2.400 5.600 6.200.6-4.700 4 1.400 6L0 3.900l-5.300 3.300 1.400-6-4.700-4 6.200-.6z"/>`).join('')}</g>`) },
  draw({ P, L, C, O, E, R, at, around, star, spark, leaf, petals, glyph, letter, jester }) {
    const GREEN = '#2d836c', RED = '#c4262e', BLUE = '#24509f', INK = '#1b2c58', CREAM = '#fffdf6', GOLD = '#efb236', BROWN = '#6b4527', DARK = '#8f1820', BARK = '#a06c3a';
    const rocket = c => L('M0 4V12', BARK, 1.500) + P('M-3.200 2.500L-5.500 7.500-3 6.500zM3.200 2.500L5.500 7.500 3 6.500z', GOLD) + P('M0-12C2.400-10.200 3.500-8 3.500-6V6h-7V-6C-3.500-8-2.400-10.200 0-12z', c) + P('M0-12C2.400-10.200 3.500-8 3.500-6h-7C-3.500-8-2.400-10.200 0-12z', GOLD) + star(0, -1.500, 2.500, CREAM) + R(-3.500, 3, 7, 1.600, CREAM);
    const button = c => C(0, 0, 10, c) + star(0, .4, 7, CREAM);
    const hat = P('M15 40H47L44.500 65H17.500z', RED) + P('M15 40h4.500l1.200 25h-3.200zM47 40h-4.500l-1.200 25h3.200z', CREAM) + L('M15 40H47L44.500 65H17.500z', RED, 1.200) + E(31, 70, 25, 6, RED) + E(31, 69, 22.500, 4.300, CREAM) + P('M16.700 58.500H45.300L44.500 68C36 70.500 26 70.500 17.500 68z', BLUE) + [22, 31, 40].map(x => star(x, 63.800, 2.300, CREAM)).join('');
    const eagle = P('M12 74L20 57 33 60 25 78z', '#fff') + L('M12 74L20 57M12 74L25 78 33 60M18.500 76L26 59', '#93a5c9', 1.300) + P('M21 60C12 48 16 32 30 27 42 27 50 36 49 48 47 60 36 67 21 60z', BROWN) + P('M22 58C13 48 15 34 27 28 34 38 34 50 22 58z', '#4d2f19') + L('M20 50c3-1 6-3.500 8-6.500M18.500 44c3-1 5.500-3 7.500-6M20 38c2-.8 4-2 5.500-4', '#8d6239', 1.500) + P('M27 34C26 20 33 11 43 12 51 13 54 19 52.500 25 50 33 46 37 40 40L37 36 33 38 31.500 34z', '#fff') + L('M27 34C26 20 33 11 43 12 51 13 54 19 52.500 25 50 33 46 37 40 40L37 36 33 38 31.500 34z', '#93a5c9', 1.300) + P('M51 18C58 17.500 60 23 56.500 30.500 55.500 26.500 53 25.500 48.500 26z', GOLD) + C(46.500, 19.500, 1.700, INK) + L('M43 16.500l6 1.200', INK, 1.500) + L('M34 63v5M40 62v5', GOLD, 2.600) + L('M26 70h32', BARK, 3.400);
    const rosette = at(31, 51, 1, P('M-10 12L-16 29-9 25.500-4 29.500 0 14zM10 12L16 29 9 25.500 4 29.500 0 14z', BLUE) + around(18, P('M-4-15L-3.700-22.500 0-20.500 3.700-22.500 4-15z', RED)) + C(0, 0, 18, RED) + around(18, L('M0-13V-20', DARK, .9), 10) + C(0, 0, 14, CREAM) + C(0, 0, 11.500, BLUE) + star(0, .5, 8.500, CREAM));
    const crown = [-72, -48, -24, 0, 24, 48, 72].map(a => `<g transform="translate(30 30) rotate(${a})">${P('M-2.300-13L0-26 2.300-13z', GREEN)}</g>`).join('') + P('M13.500 31C14 15 46 15 46.500 31L42.500 33C40 25 20 25 17.500 33z', GREEN) + [21, 26, 30.500, 35, 40].map((x, i) => R(x - 1.200, [22.800, 21.200, 20.700, 21.200, 22.800][i], 2.400, 3, CREAM, .5)).join('');
    const cracker = L('M30 17C30 10 37 11 38 6', BARK, 2.200) + spark(39, 6, 7, GOLD) + spark(39, 6, 3.500, CREAM) + R(15, 17, 30, 46, RED, 4) + R(15, 20.500, 30, 4.500, GOLD) + R(15, 55, 30, 4.500, GOLD) + E(30, 17.500, 15, 3, DARK);
    const bunting = at(0, 0, 1, [19.500, 40.500].map(x => P(`M${x - 10.500} 13h21a10.500 10.500 0 0 1-21 0z`, RED) + P(`M${x - 7.300} 13h14.600a7.300 7.300 0 0 1-14.600 0z`, CREAM) + P(`M${x - 4.200} 13h8.400a4.200 4.200 0 0 1-8.400 0z`, BLUE)).join('')), panel = w => R(9, 11, 42, 58, '#e4ecfa', 7) + bunting + `<rect x="${7 + w / 2}" y="${9 + w / 2}" width="${46 - w}" height="${62 - w}" rx="7" fill="none" stroke="${BLUE}" stroke-width="${w}"/>`;
    return {
      ink: INK, suits: [GREEN, RED, BLUE], F: '#9b6817',
      bam: rocket, dot: button, bird: eagle,
      crak: () => hat + glyph('萬', 31, 49.500, 18, CREAM), crakSm: at(4, 11.500, .87, hat + glyph('萬', 31, 49.500, 18.500, CREAM)),
      dots: { 1: rosette },
      wind: (l, x, y, z) => letter(l, x + z * .05, y + z * .05, z, RED) + letter(l, x, y, z, INK, '#fcfbf6', 1.600),
      green: crown + glyph('發', 30, 47, 31, GREEN), greenSm: at(30, 40, 1.120, at(-30, -34, 1, crown + glyph('發', 30, 47, 32, GREEN))),
      red: cracker + glyph('中', 30, 40, 26, CREAM),
      soap: panel(4.500) + star(20, 59.500, 3.400, RED) + star(30, 59.500, 3.400, BLUE) + star(40, 59.500, 3.400, RED), soapY: 45, soapSm: panel(7) + star(30, 47, 11, BLUE),
      cap: jester(RED, BLUE, BLUE, RED, [star(0, 0, 5.500, GOLD), star(0, 0, 5.500, GOLD), star(0, -.500, 5.500, GOLD)], R(9.500, 47.500, 41, 8.500, CREAM, 4) + `<rect x="9.500" y="47.500" width="41" height="8.500" rx="4" fill="none" stroke="${INK}" stroke-width="1.600"/>` + [16.500, 25.500, 34.500, 43.500].map((x, i) => star(x, 51.900, 2.400, i % 2 ? BLUE : RED)).join(''), L('M10.500 27.500C11.500 35 13.500 42 17 47', CREAM, 2.300) + L('M49.500 27.500C48.500 35 46.500 42 43 47', CREAM, 2.300) + star(24, 40, 2.700, CREAM) + star(36.500, 40, 2.700, CREAM) + star(30, 27, 2.500, CREAM)),
      jokerSm: '#ffdf8f',
      blooms: [
        petals(6, 21, 13, RED) + petals(5, 16.500, 11, '#d9474e', 0, 18) + petals(4, 11.500, 8.500, RED, 0, 8) + L('M-5.500.5A5.500 5.500 0 1 1 1 5.500M-2 .5A2 2 0 1 1 .8 2.300', DARK, 1.800),
        L('M0 21V-12', GREEN, 2.200) + [-60, 60, -110, 110].map(a => at(0, 17, 1, leaf(11, 4.500, GREEN), a)).join('') + [[-6.500, 8], [6.500, 8], [0, 9], [-6, 2], [6, 2], [0, 3], [-5, -4], [5, -4], [0, -3], [-3.500, -10], [3.500, -10]].map(([x, y], i) => E(x, y, 4, 3.300, i % 3 === 2 ? '#4a76cc' : BLUE) + C(x, y - .8, 1.200, CREAM)).join('') + E(0, -16, 2.700, 3.700, '#dbe6fa'),
        petals(15, 21, 4, '#e8961f', .5) + petals(15, 18.500, 3.200, GOLD, .5, 12) + C(0, 0, 8, '#5b3a1e') + around(8, C(0, -5, 1, GOLD)) + C(0, 0, 1.200, GOLD),
        petals(9, 21, 8.500, CREAM, .1).replace(/fill="[^"]*"/g, 'fill="#edf5ee" stroke="#7fb39a" stroke-width="1.200"') + around(9, L('M0-10V-16', '#b7d6c6', 1)) + C(0, 0, 9, GOLD) + around(16, L('M0-4V-8.500', '#d98f1f', .9)) + C(0, 0, 4.200, '#cfe3a0') + star(0, 0, 3.200, GREEN, 6, .35),
      ],
    };
  } };
