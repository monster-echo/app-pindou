// Exercise the real Web Mobile build at phone size and inspect audio routing in Chrome.
const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('node:fs');
(async () => {
    const b = await chromium.launch({
        channel: process.env.PINDOU_BROWSER || 'chrome',
        args: ['--enable-unsafe-swiftshader'],
    });
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'zh-CN' });
    const errors = [];
    p.on('pageerror', (e) => {
        console.log(e);
        errors.push(e.message);
    });
    p.on('console', (m) => {
        if (m.text().includes('Audio unavailable')) errors.push(m.text());
    });
    await p.addInitScript(() => {
        window.clips = [];
        for (const method of ['start', 'stop']) {
            const proto = AudioBufferSourceNode.prototype,
                original = proto[method];
            proto[method] = function (...args) {
                if (this.buffer)
                    window.clips.push([
                        method,
                        Math.round(this.buffer.duration * 1000),
                        this.loop,
                        this.context.state,
                    ]);
                return original.apply(this, args);
            };
        }
    });
    const cd = await p.context().newCDPSession(p);
    const wait = (n) => p.waitForTimeout(n),
        xy = (x, y) => ({ x: x * 0.52, y: 75.16 + y * 0.52 });
    const tap = async (x, y, ms = 220) => {
        const v = xy(x, y);
        await p.touchscreen.tap(v.x, v.y);
        await wait(ms);
    };
    const touch = (type, x, y) =>
        cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [xy(x, y)] });
    const status = () => p.evaluate(() => JSON.parse(localStorage.getItem('pindou.charm.02')));
    const clips = () => p.evaluate(() => window.clips);
    const dir = 'export/charm-test/';
    fs.mkdirSync(dir, { recursive: true });
    const snap = (name) => p.screenshot({ path: dir + name + '.png' });
    try {
        await p.goto(process.env.PINDOU_URL || 'http://127.0.0.1:7843/');
        await wait(3050);
        await tap(73, 75, 450);
        await snap('sound-settings');
        await tap(375, 316);
        await tap(375, 455);
        assert.equal((await status()).music, false);
        assert.equal((await status()).sound, false);
        console.log(await clips());
        await p.reload();
        await wait(2950);
        await tap(375, 1080);
        await tap(185, 1054, 700);
        assert.equal((await status()).drafts[0].turns.length, 1);
        assert(!(await clips()).some((c) => c[0] === 'start' && c[1] > 10), 'sound played with all audio off');
        await tap(662, 100);
        await tap(88, 100);
        await tap(375, 818);
        await tap(73, 75);
        await tap(375, 316);
        assert.equal((await status()).sound, false);
        await tap(375, 455);
        await tap(104, 148);
        await tap(375, 1080);
        await touch('touchStart', 185, 1054);
        await touch('touchMove', 195, 884);
        await wait(80);
        await snap('lift');
        await touch('touchMove', 348, 629);
        await wait(80);
        await snap('snap');
        await touch('touchEnd');
        await wait(700);
        assert.equal((await status()).drafts[0].turns.length, 1);
        await tap(662, 100, 220);
        await touch('touchStart', 185, 1054);
        await touch('touchMove', 16, 450);
        await touch('touchEnd');
        await wait(490);
        assert.equal((await status()).drafts[0].turns.length, 0);
        await tap(185, 1054, 98);
        await snap('arc');
        await tap(375, 1054, 1020);
        assert.equal((await status()).drafts[0].turns.length, 2);
        const out = await clips();
        console.log(out);
        assert.equal(out.filter((c) => c[0] === 'start' && c[2] && c[1] > 30000).length, 1);
        assert(out.some((c) => c[0] === 'start' && c[1] >= 140 && c[1] < 160 && c[3] === 'running'));
        assert.deepEqual(errors, []);
        console.log('Sound, silence, drag, cancel and buffered tap passed');
    } finally {
        await b.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
