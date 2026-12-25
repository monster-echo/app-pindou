const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('fs');
const dir = 'export/tubes/';
fs.mkdirSync(dir, { recursive: true });
(async () => {
    const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
    try {
        const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'zh-CN' });
        const issues = [];
        p.on('pageerror', (e) => {
            console.log(e.message);
            issues.push(e.message);
        });
        p.on('console', (m) => {
            if (m.type() === 'error') console.log(m.text().slice(0, 220));
        });
        const snap = (name) => p.screenshot({ path: dir + name + '.png' });
        const wait = (n) => p.waitForTimeout(n),
            tap = async (x, y, ms = 150) => {
                await p.touchscreen.tap(x * 0.52, 75.16 + y * 0.52);
                await wait(ms);
            };
        const status = () => p.evaluate(() => JSON.parse(localStorage.getItem('pindou.charm.02')));
        await p.goto('http://127.0.0.1:7846/');
        await wait(3150);
        await snap('home');
        await tap(375, 1080, 700);
        await snap('open');
        await tap(165, 1130, 230);
        await snap('select');
        await tap(305, 1090, 175);
        await snap('travel');
        await wait(420);
        await snap('fill');
        await wait(890);
        await snap('clear');
        assert.deepEqual((await status()).drafts[0].turns, [0]);
        await tap(662, 100);
        assert.equal((await status()).drafts[0].turns.length, 0);
        await tap(165, 1060);
        await tap(585, 1100, 760);
        await snap('park');
        assert.equal((await status()).drafts[0].turns.length, 1);
        await p.reload();
        await wait(3100);
        await tap(375, 1080, 450);
        await snap('resumed');
        await tap(662, 100);
        assert.equal((await status()).drafts[0].turns.length, 0);
        const cd = await p.context().newCDPSession(p);
        const touch = (type, x) =>
            cd.send('Input.dispatchTouchEvent', {
                type,
                touchPoints: type === 'touchEnd' ? [] : [{ x: x * 0.52, y: 635 }],
            });
        await touch('touchStart', 165);
        await touch('touchMove', 250);
        await touch('touchMove', 305);
        await touch('touchEnd');
        await wait(1580);
        assert.deepEqual((await status()).drafts[0].turns, [0]);
        await tap(445, 1145);
        await tap(165, 1111, 1530);
        await snap('round2');
        assert.equal((await status()).drafts[0].turns.length, 2);
        assert.deepEqual(issues, []);
        console.log('tap, movement, clear, undo, park, resume, drag, second rack OK');
    } finally {
        await b.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
