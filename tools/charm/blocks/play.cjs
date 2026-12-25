// Browser-only integration test. Ad receipts are injected in an intercepted response, never shipped.
const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    fs = require('fs');
const { Run } = require('../../../.tmp/rules/Run'),
    { dimensions } = require('../../../.tmp/rules/Blocks');
const levels = require('../../../assets/resources/levels/blocks.json'),
    dir = 'export/blocks/';
const url = process.env.PINDOU_URL || 'http://127.0.0.1:7847/';
fs.mkdirSync(dir, { recursive: true });
const key = 'pindou.blocks.07';
async function exercise(browser, mode, width = 390, height = 844) {
    const p = await browser.newPage({ viewport: { width, height }, hasTouch: true, locale: 'zh-CN' });
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('response', (r) => {
        if (r.status() >= 400) console.log('HTTP', r.status(), r.url().split('/').slice(-2).join('/'));
    });
    const save = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const wait = (ms) => p.waitForTimeout(ms);
    const snap = (n) => p.screenshot({ path: dir + n + '.png' });
    const z = Math.min(width / 750, height / 1334);
    const point = (x, y) => ({ x: width / 2 + (x - 375) * z, y: height / 2 + (y - 667) * z });
    const tap = async (x, y, ms = 115) => {
        const a = point(x, y);
        await p.touchscreen.tap(a.x, a.y);
        await wait(ms);
    };
    const start = async () => {
        await wait(3000);
        await tap(375, 1080, 530);
    };
    if (mode === 'video' || mode === 'retry')
        await p.route('**/assets/main/index.js', async (route) => {
            const response = await route.fetch(),
                source = await response.text(),
                needle = "if (!sys.isNative) return '';";
            assert(source.includes(needle));
            await route.fulfill({
                response,
                body: source.replace(needle, 'if (!sys.isNative) return window.fixture(op,token);'),
            });
        });
    const dead = ['video', 'retry', 'offline'].includes(mode);
    const index = mode.startsWith('opening') ? Number(mode.slice('opening'.length)) - 1 : 0;
    const r = new Run(levels[index]);
    r.blocks.state.seed = 8;
    if (dead)
        Object.assign(r.blocks.state, {
            moves: 22,
            filled: 520,
            grid: 'T.R.P.O..R.P.T.O'.repeat(4),
            hand: [null, { shape: 5, color: 'T' }, { shape: 7, color: 'P' }],
        });
    if (dead) delete r.blocks.state.collected;
    await p.addInitScript(
        ({ draft, key, index, mode }) => {
            window.cues = [];
            const play = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
                window.cues.push([this.buffer?.duration, this.loop]);
                return play.apply(this, args);
            };
            if (!localStorage.getItem(key))
                localStorage.setItem(
                    key,
                    JSON.stringify({
                        completed: index,
                        last: index,
                        lang: 1,
                        music: true,
                        sound: true,
                        symbols: false,
                        haptics: true,
                        drafts: { [index]: draft },
                        gold: false,
                    }),
                );
            window.shows = 0;
            window.loads = 0;
            window.result = 'showing';
            window.fixture = (op, token) => {
                if (op === 'load') window.loads++;
                if (op === 'ready') return mode === 'retry' && window.loads < 2 ? '' : 'yes';
                if (op === 'show') {
                    window.shows++;
                    window.receipt = token;
                }
                if (op === 'status') return token === window.receipt ? window.result : 'closed';
                return 'ok';
            };
        },
        { draft: r.save(), key, index, mode },
    );
    try {
        await p.goto(url);
        await start();
        await snap(mode);
        if (index > 0) {
            const { slot, at } = r.blocks.hint;
            const dim = dimensions[r.blocks.state.hand[slot].shape];
            await tap(165 + 210 * slot, 1240);
            await tap(
                112.5 + 75 * ((at % 8) + (dim.w - 1) / 2),
                465 + 78.5 * (Math.floor(at / 8) + (dim.h - 1) / 2),
                830,
            );
            r.blocks.drop(slot, at);
            assert.deepEqual((await save()).drafts[index], r.save());
            await snap(mode + '-clear');
        } else if (mode === 'retry') {
            assert.equal(await p.evaluate(() => window.loads), 1);
            await p.evaluate(() => {
                const now = Date.now.bind(Date);
                Date.now = () => now() + 16000;
            });
            await wait(850);
            assert.equal(await p.evaluate(() => window.loads), 2);
            await tap(375, 741);
            assert.equal(await p.evaluate(() => window.shows), 1);
        } else if (mode === 'video') {
            await tap(375, 741);
            await tap(375, 741);
            assert.equal(await p.evaluate(() => window.shows), 1);
            assert((await save()).drafts[0].pending);
            await p.evaluate(() => (window.result = 'closed'));
            await wait(750);
            assert.deepEqual((await save()).drafts[0], r.save());
            await p.evaluate(() => (window.result = 'showing'));
            await tap(375, 741);
            await p.evaluate(() => (window.result = 'earned'));
            await wait(1050);
            const result = (await save()).drafts[0];
            assert.equal(result.blocks.grid, r.blocks.state.grid);
            assert.equal(result.blocks.filled, 520);
            assert(!new Run(levels[0], result).blocks.stuck);
            assert(result.blocks.revived && !result.pending);
            await snap('retained');
            await p.reload();
            await start();
            assert.deepEqual((await save()).drafts[0], result);
            await tap(165, 1240);
            await tap(188, 465);
            assert.equal((await save()).drafts[0].blocks.moves, 23);
        } else if (mode === 'offline') {
            await tap(375, 735, 470);
            assert.equal((await save()).drafts[0].blocks.filled, 0);
            await snap('restart');
        } else {
            const cd = await p.context().newCDPSession(p);
            const touch = (type, x, y) =>
                cd.send('Input.dispatchTouchEvent', {
                    type,
                    touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [point(x, y)],
                });
            // The first three-bead gap is centered at (412.5, 779), with a 92-unit finger lift.
            // Aiming a full cell to the right must still reject the blocked placement.
            await touch('touchStart', 165, 1240);
            await touch('touchMove', 488, 871);
            await touch('touchEnd');
            await wait(210);
            assert.equal((await save()).drafts[0].blocks.moves, 0);
            await touch('touchStart', 165, 1240);
            await touch('touchMove', 464, 871);
            await wait(110);
            await snap('preview');
            await touch('touchCancel');
            await wait(210);
            assert.equal((await save()).drafts[0].blocks.moves, 0);
            await touch('touchStart', 165, 1240);
            for (let k = 1; k <= 8; k++) {
                await touch('touchMove', 165 + 37 * k, 1240 - 46 * k);
                await wait(25);
            }
            // Approach 0.69 cells off center, then drift to 0.85 cells on release.
            await touch('touchMove', 464, 871);
            await wait(90);
            await touch('touchMove', 476, 871);
            await wait(55);
            await touch('touchEnd');
            await wait(240);
            await snap('flight');
            await wait(530);
            r.blocks.drop(0, 35);
            assert.deepEqual((await save()).drafts[0], r.save());
            await snap('placed');
            await tap(662, 100);
            assert.deepEqual((await save()).drafts[0], r.save());
            await tap(70, 0, 280);
            await snap('paused');
            await tap(375, 541, 230);
            const played = await p.evaluate(() => window.cues);
            console.log('Audio buffer starts', played.slice(0, 12));
            assert(played.some(([d]) => d > 30));
            assert(played.some(([d]) => Math.abs(d - 0.44) < 0.002));
            if (mode === 'play') await playThrough(p, r, save, tap, snap, wait);
        }
        assert.deepEqual(errors, []);
        console.log(mode, 'OK');
    } catch (e) {
        await snap('failed-' + mode);
        console.error(errors, await save());
        throw e;
    } finally {
        await p.close();
    }
}
async function playThrough(p, r, save, tap, snap, wait) {
    const b = r.blocks;
    while (!b.complete) {
        let best = null;
        b.state.hand.forEach((piece, slot) => {
            for (let at = 0; at < 64; at++) {
                const move = b.plan(slot, at);
                if (!move) continue;
                let score = move.gain * 100 + move.placed.length * 2;
                for (const c of move.placed)
                    for (const d of [-8, -1, 1, 8])
                        if (
                            b.state.grid[c + d] !== '.' ||
                            (d === 1 && c % 8 === 7) ||
                            (d === -1 && c % 8 === 0)
                        )
                            score++;
                if (!best || score > best.score) best = { piece, slot, at, score, move };
            }
        });
        assert(best, 'seed unexpectedly stuck');
        const { slot, at, piece } = best,
            dim = dimensions[piece.shape];
        await tap(165 + 210 * slot, 1240, 60);
        await tap(
            112.5 + 75 * ((at % 8) + (dim.w - 1) / 2),
            465 + 78.5 * (Math.floor(at / 8) + (dim.h - 1) / 2),
            best.move.lines ? 790 : 105,
        );
        b.drop(slot, at);
        assert.deepEqual((await save()).drafts[0], r.save());
        if (b.state.moves === 21) await snap('half');
    }
    await wait(320);
    await snap('press');
    await tap(375, 1192, 2400);
    await tap(375, 1163, 1200);
    await snap('done');
    assert.equal((await save()).completed, 1);
    await tap(375, 1055, 520);
    await snap('level2');
    console.log('Cleared, pressed, peeled, unlocked', b.state.moves);
}
async function safeArea(browser) {
    const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        locale: 'zh-CN',
        deviceScaleFactor: 2,
    });
    const errors = [];
    p.on('pageerror', (error) => errors.push(error.message));
    try {
        await p.goto(url);
        await p.waitForTimeout(3000);
        await p.touchscreen.tap(195, 637);
        await p.waitForTimeout(500);
        // Use the same CSS variables that Cocos reads from env(safe-area-inset-*).
        // Resize a running game both ways. A fresh page would mask stale header offsets.
        for (const [width, height, top, bottom, left, right] of [
            [917, 955, 0, 0, 0, 0],
            [375, 667, 24, 24, 0, 0],
            [393, 852, 59, 34, 0, 0],
            [390, 844, 48, 28, 32, 0],
        ]) {
            await p.evaluate(
                (edges) => {
                    for (const [name, n] of Object.entries(edges))
                        document.documentElement.style.setProperty('--safe-' + name, n + 'px');
                },
                { top, bottom, left, right },
            );
            await p.setViewportSize({ width, height });
            await p.waitForTimeout(550);
            const w = width - left - right,
                h = height - top - bottom;
            const z = Math.min(w / 750, h / 1334);
            const extra = Math.min(108, Math.max(0, (h / z - 1334) / 2));
            const tap = (x, y) =>
                p.touchscreen.tap(left + w / 2 + (x - 375) * z, top + h / 2 + (y - 667) * z);
            const path = dir + 'safe-' + width + '.png';
            await p.screenshot({ path, scale: 'css' });
            await tap(71, 52 - 0.77 * extra);
            await p.waitForTimeout(210);
            // The pause overlay dims the desk. A clipped or stale hit target leaves it bright.
            const pixel = await require('sharp')(await p.screenshot({ scale: 'css' }))
                .extract({ left: Math.round(left + w / 2), top: top + 5, width: 1, height: 1 })
                .raw()
                .toBuffer();
            assert(pixel[0] < 200, 'pause target missed at ' + width);
            await tap(375, 541);
            await p.waitForTimeout(410);
            if (width === 390) {
                await p.touchscreen.tap(left + w * 0.22, height - 5);
                await tap(412, 779);
                const moves = () =>
                    p.evaluate((k) => JSON.parse(localStorage.getItem(k)).drafts[0].blocks.moves, key);
                assert.equal(await moves(), 0, 'home gesture selected a piece');
                await tap(165, 1213 + 0.42 * extra);
                await tap(412, 779);
                await p.waitForTimeout(550);
                assert.equal(await moves(), 1, 'tray or board touch offset');
            }
        }
        assert.deepEqual(errors, []);
        console.log('safeArea OK');
    } finally {
        await p.close();
    }
}
(async () => {
    const browser = await chromium.launch({
        channel: process.env.PINDOU_BROWSER || 'chrome',
        args: ['--enable-unsafe-swiftshader'],
    });
    try {
        for (const mode of process.argv.length > 2
            ? process.argv.slice(2)
            : ['video', 'retry', 'offline', 'opening2', 'opening3', 'opening4', 'opening5', 'play', 'safe'])
            if (mode === 'safe') await safeArea(browser);
            else await exercise(browser, mode, ...(mode === 'offline' ? [768, 1024] : []));
    } finally {
        await browser.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
