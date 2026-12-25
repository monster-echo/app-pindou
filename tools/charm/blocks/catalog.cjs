// New large-format charms. Retain the approved physical bead palettes, not the tube layouts.
const fs = require('fs');
const levels = require('../tubes/levels.json').map(({ name, art }) => ({ name, art }));
// A connected 40-hole lighthouse whale keychain. Dots denote transparent pegboard.
const art = Array(40).fill('.'.repeat(40));
const line = (y, x, beads) => {
    if (x + beads.length > 40) throw Error('whale width ' + y);
    art[y] = art[y].slice(0, x) + beads + art[y].slice(x + beads.length);
};
[
    [19, 'KKK'],
    [18, 'KGGGK'],
    [18, 'KG.KG'],
    [18, 'KGGGK'],
    [19, 'KKK'],
    [18, 'KRRRK'],
    [17, 'KROORK'],
    [16, 'KRRRRRRK'],
    [16, 'KKKKKKKK'],
    [17, 'KYWGYK'],
    [10, 'KKK....KYYGYK'],
    [9, 'KWWWK..KKKKKKK'],
    [9, 'KWWWK.KWWWWWWK'],
    [8, 'KRRRRRKKRRRRRRK'],
    [7, 'KRPPRRRKRRRRRRK'],
    [6, 'KRPRRRRDKWWKWWWK'],
    [5, 'KRRRRORRRKWWKWWWK......KKKK'],
    [5, 'KRRRRRRRRKRRRRRRRK....KTTTBK.KKK'],
    [5, 'KKKKKKKKKKRRRRRRRK....KTTBBKKBTK'],
    [4, 'KBBBBTTBBBBKWWKWWWWK...KBBBBBBBTK'],
    [3, 'KBBBBTTTBBBBBKKKKKKKK...KBBBBBBBK'],
    [2, 'KBBWTBBBBBBBBBBTTTTTTBKKKKBBBBBK'],
    [2, 'KBWBBBBBBBBBBBBBTTTTTTBBBBBBBK'],
    [1, 'KBTBBBBBBBBBBBBBBBBTTTTBBBBBK'],
    [1, 'KBBBBKKBBBBBBBBBBBBBBBBBBBBK'],
    [1, 'KBBBBKWKBBBBBBBBBBBBBBBBBBBK'],
    [1, 'KBBBBBKKBBBBBBBBBBBBBBBBBBK'],
    [1, 'KBBPPBBBBBBBBBBKKKBBBBBBBK'],
    [1, 'KWWWWWWWWWWWWWKTTTKBBBBBK'],
    [2, 'KWWKWKKWWWWWWKTTBBKBBBK'],
    [3, 'KWWWKWWWWWWWKTTBBKBBK'],
    [4, 'KWWWWWWWWWWWKBBBKWWK'],
    [5, 'KWWWWWWWWWWWKBKWWK'],
    [6, 'KTTWWWWWWWWKKWWK'],
    [8, 'KKTTTTTWWWWKK'],
    [10, 'KKKKKKKKK'],
].forEach(([x, b], i) => line(2 + i, x, b));
levels.push({ name: 'Lighthouse Whale', art });
require('./charms.cjs')().then((more) => {
    levels.push(...more);
    fs.writeFileSync(
        'assets/resources/levels/blocks.json',
        JSON.stringify(
            levels.map((l, blocks) => ({ ...l, blocks, rounds: [] })),
            null,
            2,
        ) + '\n',
    );
});
