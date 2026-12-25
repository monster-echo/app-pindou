// Extract unlettered sprite parts from the approved 07B originals. Coordinates use a 1000px-high proof.
const sharp = require('sharp'),
    fs = require('fs');
const dest = 'assets/resources/charm/',
    art = 'tools/charm/materials/atlas-sources/';
const frames = {},
    sprites = [];
const scale = 2.72;
const cut = (id, x, y, w, h) =>
    sharp(art + id + '.jpg').extract({
        left: Math.round(x * scale),
        top: Math.round(y * scale),
        width: Math.round(w * scale),
        height: Math.round(h * scale),
    });
const ready = (...args) => cut('01-ready', ...args);
let x = 3,
    y = 3,
    height = 0;
async function put(key, src, mask, border = 0) {
    const {
        data,
        info: { width: w, height: h },
    } = await src.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (mask)
        for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
                const d = mask((i + 0.5 - w / 2) / scale, (j + 0.5 - h / 2) / scale, w / scale, h / scale);
                data[4 * (j * w + i) + 3] = Math.round(255 * Math.max(0, Math.min(1, d * scale + 0.5)));
            }
    if (x + w > 2044) {
        y += height + 6;
        x = 3;
        height = 0;
    }
    if (y + h > 2044) throw Error('block atlas overflow ' + key);
    frames[key] = [x, y, w, h, border];
    sprites.push({
        left: x - 2,
        top: y - 2,
        input: await sharp(data, { raw: { width: w, height: h, channels: 4 } })
            .extend({ top: 2, bottom: 2, left: 2, right: 2, extendWith: 'copy' })
            .png()
            .toBuffer(),
    });
    x += w + 6;
    height = Math.max(height, h);
}
const round = (r) => (x, y, w, h) =>
    r - Math.hypot(Math.max(0, Math.abs(x) - w / 2 + r), Math.max(0, Math.abs(y) - h / 2 + r));
const circle = (r) => (x, y) => r - Math.hypot(x, y);
async function join(parts) {
    let width = 0,
        height = 0;
    const inputs = [];
    for (const src of parts) {
        const { data, info } = await src.png().toBuffer({ resolveWithObject: true });
        inputs.push({ input: data, left: width, top: 0 });
        width += info.width;
        height = info.height;
    }
    return sharp(
        await sharp({ create: { width, height, channels: 4, background: '#0000' } })
            .composite(inputs)
            .png()
            .toBuffer(),
    );
}
async function pack() {
    await put('bbGrid', cut('resumed', 31, 296, 500, 521).resize(886, 923), round(23));
    // Empty tray from the left hand space, including original texture and bevel.
    const tray = cut('resumed', 20, 835, 148, 152);
    const center = cut('resumed', 61, 835, 76, 152);
    const half = await join([tray, center, center, center, cut('resumed', 20, 835, 148, 152).flop()]);
    await put('bbTray', half.resize(1016, 300, { fit: 'fill' }), round(23));
    await put('bbDesk', ready(389, 86, 160, 195));
    await put('bbCloth', ready(0, 85, 71, 144), (x, y) => (56 - x - Math.abs(y + 15) * 0.83) / 15 - 0.5);
    await put('bbPause', ready(22, 6, 63, 63), circle(29));
    for (const [c, cx, cy] of [
        ['T', 85, 348.7],
        ['P', 365.3, 407.5],
        ['R', 84.7, 525.4],
        ['Y', 478.3, 407.4],
        ['O', 422, 348.5],
    ]) {
        await put('bb' + c, cut(c === 'O' ? '04-bunny' : '01-ready', cx - 26, cy - 26, 52, 52), circle(24.4));
    }
    // A neutral miniature from the same donut. Matte backing keeps the hanging design solid.
    const mini = await ready(59, 323, 52, 52).greyscale().linear(1.5, -8).resize(20, 20).png().toBuffer();
    await put('bbMini', sharp(mini));
    await put('bbProgress', cut('01-ready', 401, 65, 28, 8), round(4), 9);
    await put('bbHint', ready(226, 557, 54, 54), round(13));
    await put('bbEye', ready(269, 77, 25, 24), (x, y) =>
        Math.min(10.8 - Math.hypot(x, y), Math.hypot(x, y) - 7.2),
    );
    const dialog = (...a) => cut('revive', ...a);
    const button = await join([dialog(106, 519, 45, 66), dialog(405, 519, 51, 66)]);
    await put('bbGreen', button, round(29), 74);
    const retry = await join([dialog(106, 599, 46, 53), dialog(410, 599, 46, 53)]);
    await put('bbIvory', retry, round(25), 63);
    await put('bbVideo', dialog(161, 537, 36, 29), round(4));
    // Use two clean edge strips from dialog, leaving a stretchable center strip.
    const panel = await join([dialog(74, 331, 28, 354), dialog(461, 331, 28, 354)]);
    await put('bbPanel', panel.resize(144, 480, { fit: 'fill' }), round(16), 65);
    await sharp({ create: { width: 2048, height: y + height + 3, channels: 4, background: '#0000' } })
        .composite(sprites)
        .png()
        .toFile(dest + 'blocks.png');
    fs.writeFileSync(dest + 'blocks.json', JSON.stringify(frames, null, 2) + '\n');
    console.log('Bead Blocks atlas', Object.keys(frames).length, y + height + 3);
}
pack().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
