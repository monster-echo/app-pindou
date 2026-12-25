// A network fixture for Playwright only, never bundled with the game or served to users.
const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('node:fs');
const { Run } = require('../../.tmp/rules/Run'),
    levels = require('../../assets/resources/levels/levels.json');
(async () => {
    const browser = await chromium.launch({
        channel: process.env.PINDOU_BROWSER || 'chrome',
        args: ['--enable-unsafe-swiftshader'],
    });
    try {
        const page = await browser.newPage({
            viewport: { width: 390, height: 844 },
            hasTouch: true,
            locale: 'zh-CN',
        });
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        const dir = 'export/charm-test/';
        fs.mkdirSync(dir, { recursive: true });
        const snap = async (name) => page.screenshot({ path: dir + name + '.png' });
        await page.route('**/assets/main/index.js', async (route) => {
            const response = await route.fetch();
            const js = await response.text(),
                needle = "if (!sys.isNative) return '';";
            assert(js.includes(needle));
            await route.fulfill({
                response,
                body: js.replace(needle, 'if (!sys.isNative) return window.videoFixture(op,token);'),
            });
        });
        await page.addInitScript(() => {
            if (!localStorage.getItem('pindou.charm.02'))
                localStorage.setItem(
                    'pindou.charm.02',
                    JSON.stringify({
                        completed: 9,
                        last: 9,
                        sound: false,
                        symbols: false,
                        lang: 1,
                        drafts: { 9: { turns: [1, 0, 0, 0], heat: [], peel: 0 } },
                        gold: true,
                    }),
                );
            window.calls = 0;
            window.state = 'showing';
            window.videoFixture = (op, token) => {
                if (op === 'ready') return 'yes';
                if (op === 'show') {
                    window.calls++;
                    window.token = token;
                    return 'ok';
                }
                if (op === 'status') return token === window.token ? window.state : 'closed';
                return 'ok';
            };
        });
        const tap = (x, y) => page.touchscreen.tap(x * 0.52, 75.16 + y * 0.52);
        const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem('pindou.charm.02')));
        const until = async (field) => page.waitForFunction(field, undefined, { timeout: 5000 });
        await page.goto(process.env.PINDOU_URL || 'http://127.0.0.1:7843/');
        await page.waitForTimeout(3200);
        await tap(375, 1080);
        await page.waitForTimeout(400);
        await snap('fixture-offer');
        await tap(375, 1064);
        await tap(375, 1064);
        assert.equal(await page.evaluate(() => window.calls), 1);
        assert((await profile()).drafts[9].pending);
        await page.evaluate(() => (window.state = 'closed'));
        await until(() => !JSON.parse(localStorage.getItem('pindou.charm.02')).drafts[9].pending);
        assert(!(await profile()).drafts[9].extra);
        await page.evaluate(() => (window.state = 'showing'));
        await tap(375, 1064);
        await page.evaluate(() => (window.state = 'earned'));
        await until(() => JSON.parse(localStorage.getItem('pindou.charm.02')).drafts[9].extra);
        await page.waitForTimeout(280);
        await snap('fixture-slot');
        let p = await profile();
        assert.equal(p.cooldown, 4);
        assert(!p.drafts[9].pending);
        const run = new Run(levels[9], p.drafts[9]);
        await tap(185 + 190 * run.advice.best.lane, 1054);
        await tap(505, 932);
        await until(() => JSON.parse(localStorage.getItem('pindou.charm.02')).drafts[9].turns.length === 5);
        await page.reload();
        await page.waitForTimeout(3200);
        await tap(375, 1080);
        await page.waitForTimeout(420);
        await snap('fixture-resumed');
        p = await profile();
        const saved = new Run(levels[9], p.drafts[9]);
        assert.equal(saved.slots, 3);
        assert.equal(saved.board.held.length, 3);
        assert.deepEqual(errors, []);
        console.log('Fixture only: double tap, cancellation, earned, third slot and reload passed');
    } finally {
        await browser.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
