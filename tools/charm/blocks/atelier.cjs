// Flow 08 parts. Extract only the unlettered material and glyphs, never page screenshots.
const sharp = require('sharp'),
    fs = require('fs'),
    root = 'assets/resources/charm/',
    sources = 'docs/BeadBlocks-v2/';
const frames = {},
    items = [],
    refs = {};
const cut = (ref, x, y, w, h) =>
    sharp(refs[ref]).extract({ left: x * 2, top: y * 2, width: w * 2, height: h * 2 });
async function put(key, src, r = 0, slice = 0, transparent = false) {
    const {
        data,
        info: { width: w, height: d },
    } = await src.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let j = 0; j < d; j++)
        for (let i = 0; i < w; i++) {
            const p = (j * w + i) * 4;
            const a = Math.max(0, Math.abs(i + 0.5 - w / 2) - w / 2 + 2 * r),
                b = Math.max(0, Math.abs(j + 0.5 - d / 2) - d / 2 + 2 * r);
            const alpha = r ? Math.max(0, Math.min(1, 2 * r + 0.5 - Math.hypot(a, b))) : 1;
            const paper = transparent
                ? Math.max(0, Math.min(1, (237 - Math.min(data[p], data[p + 1] + 5, data[p + 2] + 23)) / 45))
                : 1;
            data[p + 3] = Math.round(alpha * paper * data[p + 3]);
        }
    if (frames[key] || 4 * slice >= Math.min(w, d) || w > 2042) throw Error('Invalid frame ' + key);
    frames[key] = [0, 0, w, d, slice * 2];
    items.push({
        key,
        input: await sharp(data, { raw: { width: w, height: d, channels: 4 } })
            .extend({ left: 2, top: 2, right: 2, bottom: 2, extendWith: 'copy' })
            .png()
            .toBuffer(),
    });
}
async function panel(name, ref, left, top, width, height, edge, corner) {
    const tiles = [];
    for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
            tiles.push({
                left: i * 2 * edge,
                top: j * 2 * edge,
                input: await cut(ref, left, top + j * (height - edge), edge, edge)
                    .flop(!!i)
                    .png()
                    .toBuffer(),
            });
    await put(
        name,
        sharp(
            await sharp({ create: { width: 4 * edge, height: 4 * edge, channels: 4, background: '#0000' } })
                .composite(tiles)
                .png()
                .toBuffer(),
        ),
        corner,
        edge - 2,
    );
}
async function pack() {
    for (const key of ['album', 'settings', 'revive', 'offline'])
        refs[key] = await sharp(sources + key + '.jpg')
            .resize(1126, 2000, { fit: 'fill' })
            .png()
            .toBuffer();
    // A clean timber strip tiles over the previous peg locations.
    const strip = await cut('album', 265, 580, 33, 33).png().toBuffer();
    const holes = await sharp({ create: { width: 875, height: 1300, channels: 4, background: '#EFD1A1' } })
        .composite([{ input: strip, tile: true }])
        .png()
        .toBuffer();
    const caseArt = await cut('album', 31, 145, 501, 778)
        .composite([{ input: holes, left: 64, top: 190 }])
        .png()
        .toBuffer();
    await put('cabinet', sharp(caseArt).resize(684, 1062), 25);
    await put('valance', cut('album', 37, 169, 490, 70), 12);
    await panel('porcelain', 'settings', 31, 188, 500, 456, 37, 32);
    await panel('ivory', 'settings', 32, 666, 499, 193, 33, 30);
    await panel('modal', 'offline', 74, 320, 415, 372, 30, 26);
    for (const [name, ref, top] of [
        ['emerald', 'revive', 514],
        ['again', 'offline', 514],
        ['pearl', 'offline', 594],
    ])
        await panel(name, ref, 106, top, 351, 66, 33, 30);
    await put('switchOn', cut('settings', 413, 227, 79, 47), 23);
    await put('switchOff', cut('settings', 413, 393, 79, 47), 23);
    await put('cottage', cut('revive', 424, 339, 46, 46), 23);
    await put('bolt', cut('album', 164, 579, 32, 40), 10);
    await put('peg', cut('album', 157, 250, 45, 56), 21);
    await put('hairline', cut('settings', 181, 290, 124, 3));
    for (const [key, c] of Object.entries({
        music: 250,
        sound: 333,
        haptics: 417,
        symbols: 498,
        language: 582,
        feedback: 724,
        rating: 805,
    })) {
        await put('ico' + key, cut('settings', 69, c - 25, 51, 51), 0, 0, true);
    }
    const spec = require('../../../assets/resources/levels/blocks.json');
    const colors = Object.fromEntries(
        Array.from(
            fs
                .readFileSync('assets/scripts/charm/Rules.ts', 'utf8')
                .matchAll(/\b([A-Z]):\s*'([A-F0-9]{6})'/g),
            (v) => [v[1], v[2].match(/../g).map((k) => parseInt(k, 16))],
        ),
    );
    const region = (key) => {
        const [left, top, width, height] = require('../../../assets/resources/charm/blocks.json')[key];
        return { left, top, width, height };
    };
    const bead = await sharp(root + 'blocks.png')
        .extract(region('bbMini'))
        .resize(5, 5)
        .ensureAlpha()
        .raw()
        .toBuffer();
    for (const { art, blocks } of spec) {
        const data = Buffer.alloc(200 * 200 * 4);
        for (const [n, c] of [...art.join('')].entries())
            if (c !== '.') {
                for (let j = 0; j < 25; j++) {
                    const p =
                        (Math.floor(n / 40) * 1000 + (n % 40) * 5 + Math.floor(j / 5) * 200 + (j % 5)) * 4;
                    for (let k = 0; k < 3; k++)
                        data[p + k] = Math.round(colors[c][k] * (0.23 + (0.77 * bead[j * 4]) / 255));
                    data[p + 3] = 255;
                }
            }
        await put('work' + blocks, sharp(data, { raw: { width: 200, height: 200, channels: 4 } }));
        for (let p = 0; p < data.length; p += 4) data[p] = data[p + 1] = data[p + 2] = 255;
        await put(
            'sil' + blocks,
            sharp(data, { raw: { width: 200, height: 200, channels: 4 } }).resize(100, 100),
        );
    }
    const remap = await sharp(root + 'blocks.png')
        .extract(region('bbT'))
        .ensureAlpha()
        .raw()
        .toBuffer();
    // Re-light the physical bead using the very same palette as the pixel pattern.
    // A white bead reflects soft skylight in its rim and bore instead of a neutral gray shadow.
    const whiteShadow = [60, 89, 115];
    for (const [id, rgb] of Object.entries(colors)) {
        const data = Buffer.from(remap);
        for (let i = 0; i < data.length; i += 4) {
            const shade = Math.min(1.19, (remap[i + 1] + remap[i + 2]) / 375);
            const glint = Math.max(0, (remap[i] - 62) / 193);
            if (id === 'W') {
                const shadow = Math.max(0, 1 - shade * 0.97) * (1 - glint) * (1 - 0.26 * shade);
                for (let k = 0; k < 3; k++)
                    data[i + k] = Math.round(rgb[k] + (whiteShadow[k] - rgb[k]) * shadow);
            } else {
                for (let k = 0; k < 3; k++)
                    data[i + k] = Math.min(255, Math.round(rgb[k] * shade * (1 - glint) + 255 * glint));
            }
        }
        await put('tone' + id, sharp(data, { raw: { width: 141, height: 141, channels: 4 } }).resize(90, 90));
    }
    let x = 3,
        y = 3,
        h = 0;
    items.sort((a, b) => frames[b.key][3] - frames[a.key][3]);
    for (const item of items) {
        const f = frames[item.key];
        if (x + f[2] + 3 > 2048) {
            x = 3;
            y += h + 6;
            h = 0;
        }
        item.left = x - 2;
        item.top = y - 2;
        f[0] = x;
        f[1] = y;
        x += f[2] + 6;
        h = Math.max(h, f[3]);
        delete item.key;
    }
    if (y + h + 3 > 2048) throw Error('overflow ' + (y + h + 3));
    await sharp({ create: { width: 2048, height: y + h + 3, channels: 4, background: '#0000' } })
        .composite(items)
        .png()
        .toFile(root + 'atelier.png');
    fs.writeFileSync(root + 'atelier.json', JSON.stringify(frames, null, 2) + '\n');
    console.log('Atelier frames', items.length, y + h + 3);
}
pack().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
