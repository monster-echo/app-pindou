// Pack approved Flow source rectangles and local material sprites into one texture.
const sharp = require('sharp'),
    fs = require('fs');
const dir = 'assets/resources/charm/',
    home = 'tools/charm/materials/atlas-sources/01-home.jpg',
    level = 'tools/charm/materials/atlas-sources/02-level1.jpg';
const rects = {},
    items = [];
let x = 3,
    y = 3,
    row = 0;
async function add(name, src, border = 0) {
    const {
        data,
        info: { width: w, height: h },
    } = await src.png().toBuffer({ resolveWithObject: true });
    if (x + w + 3 > 2048) {
        x = 3;
        y += row + 6;
        row = 0;
    }
    if (y + h > 2045) throw Error('Atlas overflow');
    rects[name] = [x, y, w, h, border];
    const input = await sharp(data)
        .extend({ top: 2, left: 2, right: 2, bottom: 2, extendWith: 'copy' })
        .png()
        .toBuffer();
    items.push({ input, top: y - 2, left: x - 2 });
    x += w + 6;
    row = Math.max(row, h);
}
const crop = (path, left, top, width, height) => sharp(path).extract({ left, top, width, height });
// Per-frame trim guides are measured on the 756px-wide master exports.
async function trim(sprite, mask) {
    const {
        data,
        info: { width, height },
    } = await sprite.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let j = 0; j < height; j++)
        for (let i = 0; i < width; i++) {
            const alpha = mask(i + 0.5 - width / 2, j + 0.5 - height / 2);
            data[(j * width + i) * 4 + 3] = Math.floor(255 * Math.min(1, Math.max(0, alpha + 0.5)));
        }
    return sharp(data, { raw: { width, height, channels: 4 } });
}
const circle = (radius) => (x, y) => radius - Math.hypot(x, y);
async function pack() {
    fs.mkdirSync(dir, { recursive: true });
    await add('roof', crop(home, 0, 126, 756, 331));
    await add('top', crop(home, 0, 0, 756, 126));
    await add('settings', crop(home, 201, 1, 230, 22));
    await add('wallL', crop(home, 0, 457, 109, 472));
    await add('wallR', crop(home, 647, 457, 109, 472));
    await add('diner', crop('tools/charm/materials/atlas-sources/08-diner.jpg', 954, 458, 343, 148));
    await add('shelf', crop(home, 0, 929, 756, 75));
    await add('tile', crop(home, 0, 1301, 756, 42));
    await add('mint', crop(home, 2, 993, 70, 72));
    await add('cream', crop(level, 172, 53, 70, 115));
    await add('pause', await trim(crop(level, 28, 53, 122, 122), circle(51)));
    await add('undo', await trim(crop(level, 605, 53, 122, 122), circle(51)));
    await add('well', await trim(crop(level, 244, 882, 121, 121), circle(59)));

    await add('paper', sharp('tools/charm/materials/parchment_paper.png').resize(420, 420));
    await add('iron', sharp('tools/charm/materials/iron_sprite.png').resize(260, 260));
    await add(
        'bead',
        await trim(crop('tools/charm/materials/atlas-sources/10-buns.jpg', 355, 1020, 46, 48), (x, y) =>
            circle(21.7)(x, y + 1),
        ),
    );
    await add(
        'ring',
        await trim(crop(home, 322, 356, 112, 112), (x, y) =>
            Math.min(circle(53)(x, y), Math.hypot(x, y) - 41),
        ),
    );
    await add('chain', await trim(crop(home, 360, 453, 36, 79), (x, y) => 14 - Math.abs(x)));
    await add('lamp', await trim(crop(level, 320, 1200, 116, 116), circle(49)));
    await add('rail', crop(home, 90, 313, 573, 23));

    await add('topEdge', crop(home, 0, 0, 756, 12));

    await add('fused', sharp('tools/charm/materials/bead_fused_hd.png').resize(56, 56));
    await add('dot', sharp('tools/charm/materials/peg_socket_hd.png').resize(64, 64));
    await add('card', sharp('tools/charm/materials/panel_card.png').resize(180, 200), 26);
    await add('button', sharp('tools/charm/materials/btn_cream.png').resize(260, 92, { fit: 'fill' }), 44);
    await add('circle', sharp('tools/charm/materials/btn_circle_cream.png'));
    for (let name of ['progress_fill', 'progress_track', 'icon_back', 'icon_restart'])
        await add(name, sharp('tools/charm/materials/' + name + '.png'), name.startsWith('progress') ? 8 : 0);
    // Recombine the endcaps of the molded button without its original lettering.
    const left = await crop(home, 164, 1006, 82, 155).png().toBuffer(),
        right = await crop(home, 514, 1006, 82, 155).png().toBuffer();
    const strip = await crop(home, 246, 1006, 4, 155).png().toBuffer();
    const button = sharp({
        create: { width: 168, height: 155, channels: 4, background: '#00000000' },
    }).composite([
        { input: left, top: 0, left: 0 },
        { input: strip, top: 0, left: 82 },
        { input: right, top: 0, left: 86 },
    ]);
    await add(
        'coral',
        await trim(
            sharp(await button.png().toBuffer()),
            (x, y) => 70 - Math.hypot(Math.max(0, Math.abs(x) - 14), y + 1),
        ),
        75,
    );
    const sleeve = await trim(crop(level, 244, 882, 121, 121), circle(57));
    await add('slot', sleeve, 56);
    const peg = await crop(level, 100, 267, 25, 25).png().toBuffer();
    const bed = sharp({ create: { width: 525, height: 525, channels: 4, background: '#fff6e5' } }).composite(
        Array.from({ length: 441 }, (_, i) => ({
            input: peg,
            left: (i % 21) * 25,
            top: Math.floor(i / 21) * 25,
        })),
    );
    await add('bed', bed);
    // The four molded edges stay at their original scale around the playable grid.
    await add('rimLeft', crop(level, 44, 266, 54, 520));
    await add('rimRight', crop(level, 654, 266, 56, 520));
    await add('gloss', sharp('tools/charm/materials/bead_body_hd.png').resize(88, 88));
    await add(
        'runnerL',
        await trim(
            crop(level, 0, 403, 44, 321),
            (x, y) => Math.min((22 - x) / 8, (160 - Math.abs(y)) / 31) - 0.5,
        ),
    );
    await add(
        'runnerR',
        await trim(
            crop(level, 710, 476, 46, 286),
            (x, y) => Math.min((23 + x) / 9, (143 - Math.abs(y)) / 40) - 0.5,
        ),
    );
    await add('stripes', crop(level, 0, 0, 756, 17));
    await add('rimTop', crop(level, 44, 201, 666, 65));
    // Three independent pieces avoid the demonstration beads on the source rim.
    await add('rimBaseL', crop(level, 44, 786, 106, 76));
    await add('rimBaseMid', crop(level, 317, 786, 192, 76));
    await add('rimBaseR', crop(level, 342, 786, 368, 76));
    await add('lip', await trim(crop(level, 0, 0, 756, 63), (x, y) => (31.5 - y) / 18 - 0.5));
    await add('counter', crop(level, 0, 1200, 240, 38));
    // Fill unused atlas space with the taller stacked tubes, leaving the base sheet intact.
    const end = y + row + 3;
    x = 766;
    y = 137;
    const clear = await crop('tools/charm/materials/atlas-sources/01-cat.jpg', 74, 282, 17, 17).png().toBuffer();
    await add(
        'clearBoard',
        sharp({ create: { width: 340, height: 340, channels: 4, background: '#dfdfd3' } }).composite(
            Array.from({ length: 400 }, (_, i) => ({
                input: clear,
                left: (i % 20) * 17,
                top: Math.floor(i / 20) * 17,
            })),
        ),
    );
    y = 133;
    await add(
        'glass',
        await trim(
            crop('tools/charm/materials/atlas-sources/09-sort.jpg', 509, 803, 140, 344),
            (x, y) => Math.min((70 - Math.abs(x)) / 14, (172 - Math.abs(y)) / 10) - 0.5,
        ),
    );
    x = 1414;
    y = 676;
    await require('./tubes/frames.cjs')(
        async (name, source) => {
            await add(name, source);
            const [left, top, width, height] = rects[name];
            if (left < 1414 || left + width > 2045 || top + height > 1055)
                throw Error('Tube sprite exceeds free atlas region: ' + name);
        },
        crop,
        trim,
    );
    // Linear sampling requires room for the two-pixel bleed on every side.
    for (const [id, [a, b, w, h]] of Object.entries(rects))
        for (const [other, [c, d, r, s]] of Object.entries(rects))
            if (id < other && a < c + r + 4 && a + w + 4 > c && b < d + s + 4 && b + h + 4 > d)
                throw Error('Sprite overlap: ' + id + ' ' + other);
    await sharp({ create: { width: 2048, height: end, channels: 4, background: '#00000000' } })
        .composite(items)
        .png()
        .toFile(dir + 'sheet.png');
    fs.writeFileSync(dir + 'frames.json', JSON.stringify(rects, null, 2) + '\n');
    console.log(Object.keys(rects).length, 'frames', end);
}
pack().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
