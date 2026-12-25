const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('node:fs');
const url = process.env.PINDOU_URL || 'http://127.0.0.1:7843';
(async () => {
    const browser = await chromium.launch({
        channel: process.env.PINDOU_BROWSER || 'chrome',
        args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
    });
    try {
        const page = await browser.newPage({
            viewport: { width: 390, height: 844 },
            hasTouch: true,
            locale: 'en-US',
        });
        const errors = [];
        page.on('pageerror', (e) => {
            errors.push(e.message);
            console.error(e.message);
        });
        page.on('console', (m) => {
            if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 200));
        });
        const dir = 'export/charm-test/';
        fs.mkdirSync(dir, { recursive: true });
        const snap = async (name) => page.screenshot({ path: dir + name + '.png' });
        const wait = (ms) => page.waitForTimeout(ms);
        const tap = async (x, y, ms = 620) => {
            await page.touchscreen.tap(x * 0.52, 75.16 + y * 0.52);
            await wait(ms);
        };
        const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('pindou.charm.02')));
        await page.goto(url);
        await wait(3300);
        await snap('home');
        await tap(375, 1070);
        await snap('board');
        await tap(185, 1050);
        await snap('placed');
        console.log('first', await save());
        assert.equal((await save()).drafts[0].turns.length, 1);
        await tap(662, 100, 180);
        assert.equal((await save()).drafts[0].turns.length, 0);
        for (const x of [185, 375, 565, 185, 375, 565]) await tap(x, 1060, 730);
        await snap('press');
        await tap(375, 1190, 2300);
        await snap('peel');
        await tap(375, 1163, 850);
        await snap('complete');
        assert.equal((await save()).completed, 1);
        await tap(375, 1055);
        await snap('jam');
        await tap(375, 1055);
        await page.reload();
        await wait(3000);
        await tap(375, 1070);
        await snap('resumed');
        assert.equal((await save()).drafts[1].turns.length, 1);
        await tap(88, 100);
        await snap('pause');
        await tap(375, 818);
        await tap(549, 1237);
        await snap('levels');
        await tap(375, 940);
        assert.equal((await save()).completed, 1);
        assert.deepEqual(errors, []);
        console.log('Cocos touch smoke passed');
    } finally {
        await browser.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
