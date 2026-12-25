// An isolated QA server. Only the copied local preview can open a specific puzzle.
// No query switches, credentials or in-game shortcuts go in build/web-mobile.
const fs = require('node:fs'),
    path = require('node:path'),
    cp = require('node:child_process');
const base = path.resolve('build/web-mobile'),
    dir = path.resolve('.tmp/level-review');
fs.mkdirSync(dir, { recursive: true });
fs.cpSync(base, dir, { recursive: true });
const boot = path.join(dir, 'index.html');
const html = fs.readFileSync(boot, 'utf8');
if (!html.includes('<head>')) throw Error('Web template changed');
const fixture = `<script>
const testStage=Number(new URLSearchParams(location.search).get('stage'));
if([16,18,20].includes(testStage)){
 const index=testStage-1;
 localStorage.setItem('pindou.charm.02', JSON.stringify({completed:index,last:index,sound:true,symbols:false,lang:1,drafts:{},gold:true}));
 history.replaceState({},'',location.pathname);
}
</script>`;
fs.writeFileSync(boot, html.replace('<head>', '<head>' + fixture));
cp.execFileSync('python3', ['-m', 'http.server', '7844', '--bind', '127.0.0.1', '--directory', dir], {
    stdio: 'inherit',
});
