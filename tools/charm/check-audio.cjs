// Cocos native tinysndfile expects canonical 16-bit RIFF files without LIST metadata.
const fs = require('node:fs'),
    assert = require('node:assert/strict');
const files = [
    'atelier',
    'combo2',
    'combo3',
    'clasp',
    'stuck',
    'revive',
    'take',
    'tap',
    'clink',
    'scatter',
    'land1',
    'land2',
    'land3',
    'undo',
    'error',
    'steam',
    'peel',
    'spark',
];
for (const name of files) {
    const file = 'assets/resources/audio/' + name + '.wav',
        data = fs.readFileSync(file);
    assert(fs.existsSync(file + '.meta'));
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', name);
    assert.equal(data.readUInt32LE(4), data.length - 8);
    assert.equal(data.toString('ascii', 8, 16), 'WAVEfmt ');
    assert.equal(data.readUInt16LE(20), 1);
    assert.equal(data.readUInt16LE(34), 16);
    assert.equal(data.toString('ascii', 36, 40), 'data', name);
    assert.equal(data.readUInt32LE(40), data.length - 44);
    const seconds = (data.length - 44) / data.readUInt32LE(28);
    assert(name === 'atelier' ? seconds > 30 && seconds < 35 : seconds > 0.06 && seconds < 3);
    let peak = 0;
    for (let i = 44; i < data.length; i += 2) peak = Math.max(peak, Math.abs(data.readInt16LE(i)));
    assert(peak > 1000 && peak < 32767, name);
}
console.log('Native WAV headers, duration and sample peaks OK', files.length);
