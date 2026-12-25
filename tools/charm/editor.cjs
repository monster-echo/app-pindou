const fs = require('fs'),
    esbuild = require('esbuild');
const source = esbuild.buildSync({
    entryPoints: ['tools/charm/desk.ts'],
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
}).outputFiles[0].text;
fs.mkdirSync('export', { recursive: true });
fs.writeFileSync(
    'export/Pindou-Editor.html',
    fs
        .readFileSync('tools/charm/desk.html', 'utf8')
        .replace('<!-- bundle -->', () => '<script>' + source + '</script>'),
);
console.log('export/Pindou-Editor.html');
