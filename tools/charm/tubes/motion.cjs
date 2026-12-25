// Verify *visible* beads in the built Web Mobile player, including mid-flight.
// A move log alone cannot detect an opaque target sprite covering a falling bead.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const fs = require('node:fs');
const out = process.env.TUBE_FRAMES || '.tmp/transfer';
const scale = 0.6;
const clock = () => performance.now();
async function measure(buffer) {
    const {
        data,
        info: { width },
    } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let pixels = 0,
        landing = 0;
    for (let y = 472; y < 720; ++y)
        for (let x = 51; x < 400; ++x) {
            const i = (width * y + x) * 3;
            if (data[i + 1] - data[i] > 31 && data[i + 2] - data[i] > 28) {
                pixels++;
                if (x > 321 && x < 381 && y > 560 && y < 680) landing++;
            }
        }
    return { pixels, landing };
}
(async () => {
    fs.mkdirSync(out, { recursive: true });
    const browser = await chromium.launch({
        channel: process.env.PINDOU_BROWSER || 'chrome',
        args: ['--enable-unsafe-swiftshader'],
    });
    try {
        const page = await browser.newPage({
            viewport: { width: 450, height: 800 },
            hasTouch: true,
            locale: 'zh-CN',
        });
        const tap = async (x, y, ms = 0) => {
            await page.touchscreen.tap(x * scale, y * scale);
            if (ms) await page.waitForTimeout(ms);
        };
        await page.goto('http://127.0.0.1:7846/');
        await page.waitForTimeout(3200);
        await tap(375, 1080, 550);
        await tap(165, 1120, 270);
        const frames = [await page.screenshot()];
        await tap(585, 1090);
        const start = clock();
        do {
            frames.push(await page.screenshot());
        } while (clock() - start < 880);
        const readings = await Promise.all(frames.map(measure));
        const baseline = readings[0].pixels;
        const low = Math.min(...readings.map((r) => r.pixels)) / baseline;
        console.log('Cyan coverage', readings.map((r) => Math.round((r.pixels / baseline) * 100)).join(' '));
        frames.forEach((buffer, i) => fs.writeFileSync(out + '/' + i + '.png', buffer));
        const save = await page.evaluate(() => JSON.parse(localStorage.getItem('pindou.charm.02')));
        assert.deepEqual(save.drafts[0].turns, [1]);
        assert(baseline > 2500, 'Missing starting beads');
        assert(low > 0.89, 'A bead vanished under a glass sprite in transit');
        assert(
            readings.some((r) => r.landing > 200),
            'No visible bead descending inside tube four',
        );
    } finally {
        await browser.close();
    }
})().catch((err) => {
    console.error(err);
    process.exitCode = 1;
});
