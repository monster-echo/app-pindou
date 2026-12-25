const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('fs');
const { Run } = require('../../../.tmp/rules/Run');
const levels = require('./levels.json'),
    dir = 'export/tubes/';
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
        const snap = (name) => p.screenshot({ path: dir + name + '.png' });
        const wait = (n) => p.waitForTimeout(n),
            tap = async (x, y, ms = 125) => {
                await p.touchscreen.tap(x * 0.52, 75.16 + y * 0.52);
                await wait(ms);
            };
        const status = () => p.evaluate(() => JSON.parse(localStorage.getItem('pindou.charm.02')));
        await p.goto('http://127.0.0.1:7846/');
        await wait(3330);
        await tap(375, 1080, 550);
        for (let i = 0; i < levels.length; i++) {
            const run = new Run(levels[i]);
            while (run.stage === 'play') {
                if (run.board.lanes.join('') === run.round.lanes.join(''))
                    await snap('level-' + i + '-' + run.part);
                const a = run.advice.best;
                const to = a.drops[0].to;
                const choice = run.actions.findIndex((m) => m.lane === a.lane && m.drops[0].to === to);
                await tap(165 + 140 * a.lane, 1080);
                await tap(165 + 140 * to, 1070, 125);
                run.commit(choice);
                try {
                    await p.waitForFunction(
                        ([i, len]) =>
                            JSON.parse(localStorage.getItem('pindou.charm.02'))?.drafts[i]?.turns.length ===
                            len,
                        [i, run.history.length],
                        { timeout: 4500 },
                    );
                } catch (err) {
                    console.error(i, run.history.length, a, await status());
                    await snap('failed');
                    throw err;
                }
                assert.deepEqual((await status()).drafts[i].turns, run.save().turns);
                await wait(48);
            }
            await snap('press-' + i);
            await tap(375, 1190, 2400);
            await tap(375, 1163, 1070);
            await snap('done-' + i);
            assert.equal((await status()).completed, i + 1);
            console.log('Completed', levels[i].name, run.history.length);
            if (i + 1 < levels.length) await tap(375, 1050, 450);
        }
        assert.deepEqual(issues, []);
    } finally {
        await b.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
