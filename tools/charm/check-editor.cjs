const { chromium } = require('playwright'),
    assert = require('node:assert/strict'),
    path = require('node:path'),
    fs = require('node:fs');
(async () => {
    fs.mkdirSync('export/charm-test', { recursive: true });
    const browser = await chromium.launch({ channel: process.env.PINDOU_BROWSER || 'chrome' });
    try {
        const page = await browser.newPage({ viewport: { width: 1190, height: 960 } });
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.goto(require('url').pathToFileURL(path.resolve('export/Pindou-Editor.html')).href);
        const report = page.locator('#report');
        assert.match(await report.innerText(), /^可解/);
        await page.selectOption('#level', '9');
        await page.click('#solve');
        assert.match(await page.innerText('#sim'), /可解/);
        await page.click('#back');
        await page.screenshot({ path: 'export/charm-test/editor.png' });
        await page.locator('#config input').nth(1).fill('黑');
        assert.match(await report.innerText(), /Error/);
        await page.click('#undo');
        assert.match(await report.innerText(), /^可解/);
        await page.click('#canvas', { position: { x: 24, y: 25 } });
        await page.click('#undo');
        const dl = page.waitForEvent('download', { timeout: 4000 });
        await page.click('#save');
        assert.deepEqual(
            JSON.parse(fs.readFileSync(await (await dl).path(), 'utf8')),
            require('../../assets/resources/levels/levels.json'),
        );
        assert.deepEqual(errors, []);
        console.log('Editor controls, invalid input, undo, download verified');
    } finally {
        await browser.close();
    }
})().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
