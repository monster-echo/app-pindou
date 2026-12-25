const assert = require('node:assert/strict');
const { Run } = require('../../../.tmp/rules/Run');
const { Blocks, shapes, fits } = require('../../../.tmp/rules/Blocks');
const { snapCell } = require('../../../.tmp/rules/BlockSnap');
const { Progress } = require('../../../.tmp/rules/Progress');
const levels = require('../../../assets/resources/levels/blocks.json');
const { pattern } = require('../../../.tmp/rules/Pattern');
const empty = '.'.repeat(64);
assert(!fits(empty, 3, 6));
assert(!fits(empty, 4, 56));
assert(!fits(empty, 7, -1));
assert(fits(empty, 7, 54));
assert(fits(empty, 0, 63));
// Off-centre aim, release drift, blocked cells, and switching between neighbouring holes.
const gap = new Run(levels[0]).blocks.state.grid;
assert.equal(snapCell(gap, 3, 3.7, 4, -1), 35);
assert.equal(snapCell(gap, 3, 3.86, 4, -1), -1);
assert.equal(snapCell(gap, 3, 3.86, 4, 35), 35);
assert.equal(snapCell(gap, 3, 4, 4, 35), -1);
assert.equal(snapCell(empty, 5, -0.72, 2, -1), 16);
assert.equal(snapCell(empty, 5, 6.52, 6.51, -1), 54);
assert.equal(snapCell(empty, 0, -1, 3, -1), -1);
assert.equal(snapCell(empty, 0, 3.54, 2, 19), 19);
assert.equal(snapCell(empty, 0, 3.65, 2, 19), 20);
assert.equal(snapCell(empty, 0, 3.46, 2, 20), 20);
assert.equal(snapCell(empty, 0, 3, Infinity, 20), -1);
for (let shape = 0; shape < shapes.length; shape++)
    for (let at = 0; at < 64; at++)
        if (fits(empty, shape, at))
            assert.equal(snapCell(empty, shape, at % 8, Math.floor(at / 8), -1), at);
const legal = (b) =>
    b.state.hand.flatMap((p, slot) =>
        !p
            ? []
            : Array.from({ length: 64 }, (_, at) => ({ slot, at, move: b.plan(slot, at) })).filter(
                  (x) => x.move,
              ),
    );
function play(index, seed) {
    const l = levels[index],
        b = new Blocks(
            index,
            pattern(l)
                .map((c) => c.color)
                .join(''),
            undefined,
            seed,
        );
    assert.equal(b.state.grid.length, 64);
    const before = JSON.stringify(b.state);
    assert.equal(b.drop(1, 64), null);
    assert.equal(JSON.stringify(b.state), before);
    const m = b.drop(b.hint.slot, b.hint.at);
    assert.equal(m.lines, [1, 1, 2, 2, 3][index % 5]);
    assert.equal(m.removed.length, [8, 8, 16, 15, 24][index % 5]);
    assert(m.gain > 0 && m.gain <= [40, 40, 100, 100, 180][index % 5]);
    assert.equal(m.streak, 1);
    assert.equal(b.state.hand[b.hint.slot], null);
    if (index === 0) assert.equal(m.board.slice(32, 40), '........');
    for (let i = 0; i < 160 && !b.complete && !b.stuck; i++) {
        const possible = legal(b);
        const score = ({ move: m }) => {
            let edges = 0;
            for (const c of m.placed)
                for (const d of [-8, -1, 1, 8])
                    if (b.state.grid[c + d] !== '.' || (d === 1 && c % 8 === 7) || (d === -1 && c % 8 === 0))
                        edges++;
            return m.gain * 100 + edges + 2 * m.placed.length;
        };
        const a = possible.reduce((a, x) => (score(x) > score(a) ? x : a));
        const occupied = b.state.grid.replaceAll('.', '').length;
        const match = b.drop(a.slot, a.at);
        assert.equal(b.state.grid, match.board);
        assert.equal(b.state.grid.length, 64);
        assert.equal(
            b.state.grid.replaceAll('.', '').length,
            occupied + match.placed.length - match.removed.length,
        );
        assert(b.state.filled <= b.goal);
        assert.equal(
            Object.values(b.counts()).reduce((a, n) => a + n, 0),
            b.state.filled,
        );
        assert(
            match.parcels.every(
                ({ color, start, count }) => start + count <= b.design.split(color).length - 1,
            ),
        );
        if (b.complete) assert(b.palette.every((c) => b.counts()[c] === b.design.split(c).length - 1));
    }
    return b;
}
for (const l of levels) {
    const wins = [];
    for (let seed = 0; seed < 24; seed++) {
        const b = play(l.blocks, seed);
        if (b.complete) wins.push(b.state.moves);
        else if (b.stuck) {
            const old = b.state.grid;
            assert(b.revive());
            assert(!b.stuck);
            assert.equal(b.state.grid, old);
            assert(!b.revive());
        }
    }
    assert(wins.length >= 8, l.name);
    console.log(
        l.name,
        'no video, greedy clears',
        wins.length + '/24',
        'moves',
        Math.min(...wins),
        Math.max(...wins),
    );
}
const combo = new Blocks(0, 'R'.repeat(150) + 'T'.repeat(150));
combo.state.grid = 'RRRRRRR.TTTTTTT.RRRRRRR.' + '.'.repeat(40);
combo.state.hand = ['R', 'T', 'R'].map((color) => ({ shape: 0, color }));
for (let i = 0; i < 3; i++) {
    assert.equal(combo.drop(i, 7 + 8 * i).streak, i + 1);
    assert.equal(combo.drop(i, 64), null);
    assert.equal(combo.state.streak, i + 1);
}
assert.deepEqual(combo.counts(), { R: 80, T: 40 });
const resumed = new Blocks(0, combo.design, combo.state);
assert.equal(resumed.state.streak, 3);
assert.equal(resumed.drop(0, 0).streak, 0);
const bad = { shape: 5, color: 'T' };
const dead = {
    grid: 'R.T.P.O..T.O.P.R'.repeat(4),
    filled: 280,
    hand: [null, bad, bad],
    moves: 22,
    seed: 123,
    revived: false,
};
const snapshot = { blocks: dead, heat: [], peel: 0, turns: [] };
const level = levels[0];
const legacy = { ...dead, grid: dead.grid.replaceAll('O', 'Y'), hand: [null, bad, { shape: 5, color: 'Y' }] };
const upgraded = new Run(level, { ...snapshot, blocks: legacy }).blocks;
assert.equal(upgraded.state.grid.replace(/[^.]/g, 'x'), legacy.grid.replace(/[^.]/g, 'x'));
assert.equal(upgraded.state.filled, legacy.filled);
assert.equal(upgraded.state.hand[2].shape, 5);
assert(upgraded.palette.includes(upgraded.state.hand[2].color));
assert(!upgraded.state.grid.includes('Y'));
assert(legacy.grid.includes('Y'));
const run = new Run(level, snapshot);
assert(run.blocks.stuck);
assert(!run.beginRescue(1, 'test-1234'));
assert(run.beginRescue(0, 'test-1234'));
assert(!run.beginRescue(0, 'test-5678'));
assert(!run.settleRescue('wrong-token', true));
assert(!run.settleRescue('test-1234', false));
assert.deepEqual(run.save(), snapshot);
assert(run.beginRescue(0, 'test-2345'));
const restored = new Run(level, run.save());
assert(restored.settleRescue('test-2345', true));
assert(!restored.settleRescue('test-2345', true));
assert.equal(restored.blocks.state.filled, 280);
assert.equal(restored.blocks.state.grid, dead.grid);
assert(!restored.blocks.stuck);
assert(restored.blocks.state.hand.every((p) => p && shapes[p.shape].length === 1));
const once = new Run(level, { ...snapshot, blocks: { ...dead, revived: true } });
assert(!once.canRescue());
const almost = {
    ...dead,
    grid: 'RTPOYRT.'.concat(
        'T.P.R.Y.',
        '.T.P.R.Y',
        'T.P.R.Y.',
        '.T.P.R.Y',
        'T.P.R.Y.',
        '.T.P.R.Y',
        'T.P.R.Y.',
    ),
};
const near = new Blocks(0, level.art.join('').replaceAll('.', ''), almost);
assert(near.stuck && near.revive() && near.plan(0, 7).lines === 1);
restored.retryPart();
assert(!restored.blocks.state.revived && !restored.blocks.state.moves);
assert.throws(() => new Run(level, { ...snapshot, blocks: { ...dead, grid: 'T'.repeat(64) } }));
const data = new Map(),
    storage = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
let profile = new Progress(levels, storage);
assert.throws(() => profile.open(1));
const first = profile.open(0);
first.blocks.drop(0, 35);
profile.record(0, first);
profile = new Progress(levels, storage);
assert.deepEqual(profile.open(0).save(), first.save());
assert(!data.has('pindou.charm.02'));
console.log('Openers, crossings, invalid moves, draft restore and revive invariants passed');
