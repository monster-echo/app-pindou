// Build the same Cocos scene with only the approved tube examples.
// The shipping level list, build/web-mobile and its localStorage stay untouched.
const fs = require('node:fs'),
    path = require('node:path'),
    cp = require('node:child_process');
const dir = path.resolve('.tmp/tube-review');
fs.mkdirSync(dir + '/tools', { recursive: true });
for (const name of [
    'settings',
    'assets',
    'tsconfig.json',
    'package.json',
    'build-config.web.json',
    'tools/build-web.mjs',
])
    fs.cpSync(name, path.join(dir, name), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'levels.json'), path.join(dir, 'assets/resources/levels/levels.json'));
cp.execFileSync(process.execPath, ['tools/build-web.mjs'], { cwd: dir, stdio: 'inherit' });
