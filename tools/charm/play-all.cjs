const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('node:fs');
const { Run } = require('../../.tmp/rules/Run'),
    levels = require('../../assets/resources/levels/levels.json'),
    routes = require('./routes.json');
const url = process.env.PINDOU_URL || 'http://127.0.0.1:7843';
(async () => {
    const browser = await chromium.launch({
        channel: process.env.PINDOU_BROWSER || 'chrome',
        args: ['--enable-unsafe-swiftshader'],
    });
    const first = Number(process.env.FROM || 1) - 1,
        last = Number(process.env.TO || 20);
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'zh-CN' });
    const dir = 'export/charm-test/';
    fs.mkdirSync(dir, { recursive: true });
    const errors = [];
    page.on('pageerror', (e) => {
        console.error(e);
        errors.push(e.message);
    });
    page.on('console', (e) => {
        if (e.type() === 'error' && !e.text().includes('404')) errors.push(e.text());
    });
    const snap = (name) => page.screenshot({ path: dir + name + '.png' });
    const tap = async (x, y) => {
        await page.touchscreen.tap(x * 0.52, 75.16 + y * 0.52);
        await page.waitForTimeout(78);
    };
    const saved = async (id, count, mode) =>
        page.waitForFunction(
            ([i, n, m]) => {
                const p = JSON.parse(localStorage.getItem('pindou.charm.02'));
                if (!p) return false;
                if (m === 'done') return p.completed === i + 1;
                const d = p.drafts[i];
                return !!d && (m === 'heat' ? d.heat.length === 16 : d.turns.length === n);
            },
            [id, count, mode],
            { timeout: 5500 },
        );
    try {
        if (first)
            await page.addInitScript((first) => {
                localStorage.setItem(
                    'pindou.charm.02',
                    JSON.stringify({
                        completed: first,
                        last: first,
                        sound: false,
                        symbols: false,
                        lang: 1,
                        drafts: {},
                        gold: true,
                    }),
                );
            }, first);
        await page.goto(url);
        await page.waitForTimeout(3200);
        await tap(375, 1080);
        let route = levels.slice(0, first).reduce((n, l) => n + l.rounds.length, 0);
        for (const [id, l] of levels.entries()) {
            if (id < first || id >= last) continue;
            const run = new Run(l);
            await snap('play-' + (id + 1));
            for (const round of l.rounds) {
                for (const step of routes[route++].split(' ')) {
                    const [, park, abc, dir] = step.match(/^(\+?)([ABC])([左右]?)/);
                    const lane = 'ABC'.indexOf(abc),
                        opts = run.actions.map((a, i) => ({ a, i })).filter((m) => m.a.lane === lane);
                    const choice = opts.find((m) => !dir || m.a.drops[0].to === '左右'.indexOf(dir));
                    await tap(185 + 190 * lane, 1054);
                    if (park) await tap(310 + 130 * run.board.held.length, 932);
                    else if (opts.length > 1) await tap(207 + 336 * choice.a.drops[0].to, 203);
                    run.commit(choice.i);
                    try {
                        await saved(id, run.history.length, 'step');
                    } catch (e) {
                        throw Error('Failed ' + (id + 1) + ' ' + step + ' #' + run.history.length + ' ' + e);
                    }
                    if (id === 19 && run.part === 1 && run.board.held === '白' && run.board.lanes[0].length === 3)
                        await snap('tulips');
                }
            }
            await tap(375, 1192);
            await saved(id, 0, 'heat');
            await tap(375, 1163);
            await saved(id, 0, 'done');
            console.log('OK', id + 1, l.name, run.history.length);
            if (id + 1 < last) await tap(375, 1055);
        }
        await snap('done-' + last);
        await tap(214, 1219);
        await snap('album-' + last);
        if (last % 5 === 0) {
            await tap(375, 254);
            await page.waitForTimeout(500);
            await snap('display-' + last);
        }
        assert.deepEqual(errors, []);
        console.log('CLEARED', first + 1, last);
    } catch (e) {
        await snap('failure');
        throw e;
    } finally {
        await browser.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
