const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('fs');
const key = 'pindou.blocks.07',
    url = process.env.PINDOU_URL || 'http://127.0.0.1:7847/',
    out = 'export/blocks/review08/';
fs.mkdirSync(out, { recursive: true });
(async () => {
    const b = await chromium.launch({
        channel: process.env.PINDOU_BROWSER || 'chrome',
        args: ['--enable-unsafe-swiftshader'],
    });
    try {
        const page = await b.newPage({
            viewport: { width: 390, height: 844 },
            locale: 'zh-CN',
            hasTouch: true,
        });
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        const wait = (ms) => page.waitForTimeout(ms),
            snap = (n) => page.screenshot({ path: out + n + '.png' });
        const tap = async (x, y, ms = 280) => {
            await page.touchscreen.tap(x * 0.52, 75.16 + y * 0.52);
            await wait(ms);
        };
        const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
        await page.addInitScript(
            (key) =>
                localStorage.getItem(key) ||
                localStorage.setItem(
                    key,
                    JSON.stringify({
                        last: 2,
                        completed: 2,
                        lang: 1,
                        music: true,
                        sound: true,
                        symbols: false,
                        haptics: true,
                        drafts: {},
                        gold: false,
                    }),
                ),
            key,
        );
        await page.goto(url);
        await wait(3000);
        await tap(201, 1237, 780);
        await snap('album');
        for (let i = 2; i <= 4; i++) {
            await tap(472, 1282);
            await snap('album' + i);
        }
        await tap(71, 74);
        await tap(73, 75);
        await snap('settings');
        await tap(590, 345);
        assert.equal((await read()).music, false);
        await tap(590, 482);
        assert.equal((await read()).sound, false);
        await tap(590, 619);
        assert.equal((await read()).symbols, true);
        await snap('off');
        for (const [k, x, y] of [
            ['privacy', 218, 1263],
            ['terms', 532, 1263],
            ['feedback', 375, 1032],
        ]) {
            await tap(x, y);
            await snap(k);
            await tap(71, 74);
        }
        for (const l of [2, 3, 0, 1]) {
            await tap(580, 759);
            assert.equal((await read()).lang, l);
            await snap('settings' + l);
            await tap(218, 1263);
            await snap('privacy' + l);
            await tap(71, 74);
        }
        await tap(71, 74);
        await tap(549, 1237, 600);
        await snap('levels');
        await tap(512, 789);
        await snap('locked');
        assert.equal((await read()).last, 2);
        await tap(235, 785, 700);
        await snap('selected');
        assert.deepEqual(errors, []);
        await page.evaluate((k) => {
            const p = JSON.parse(localStorage.getItem(k));
            p.completed = 20;
            p.last = 0;
            localStorage.setItem(k, JSON.stringify(p));
        }, key);
        await page.reload();
        await wait(3000);
        await tap(201, 1237, 740);
        const pages = new Set();
        for (let i = 4; i >= 1; i--) {
            if (i < 4) await tap(277, 1282, 740);
            const screenshot = await snap('complete' + i);
            pages.add(screenshot.toString('base64'));
        }
        assert.equal(pages.size, 4);
        assert.equal((await read()).completed, 20);
        assert.deepEqual(errors, []);
        console.log('Album, lock, preferences and languages OK');
    } finally {
        await b.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
