const assert = require('node:assert/strict');
const { Run } = require('../../../.tmp/rules/Run');
const { pattern } = require('../../../.tmp/rules/Pattern');
const { check, start, moves } = require('../../../.tmp/rules/Rules');
const { tubeRoute } = require('../../../.tmp/rules/Tubes');
const levels = require('./levels.json');
const first = start(levels[0].rounds[0]);
const action = (board, a, b) => moves(board, 0).find((m) => m.lane === a && m.drops[0].to === b);
assert.deepEqual(first.lanes, ['RRRT', 'TTT', 'R', '']);
assert.equal(action(first, 0, 2), undefined);
assert.equal(action(first, 2, 0), undefined);
const park = action(first, 0, 3);
assert.deepEqual(park.next.lanes, ['RRR', 'TTT', 'R', 'T']);
const redFirst = action(park.next, 2, 0);
assert.deepEqual(redFirst.next.lanes, ['', 'TTT', '', 'T']);
assert.deepEqual(action(redFirst.next, 1, 3).next.lanes, ['', '', '', '']);
const blueFirst = action(first, 0, 1);
assert.deepEqual(blueFirst.next.lanes, ['RRR', '', 'R', '']);
assert.deepEqual(action(blueFirst.next, 0, 2).next.lanes, ['', '', '', '']);
assert.equal(action(blueFirst.next, 0, 2).drops.length, 3);
assert.deepEqual(action({ ...first, lanes: ['RTT', 'RTT', '', ''] }, 0, 1).next.lanes, [
    'RT',
    'RTTT',
    '',
    '',
]);
let blocked = 0;
for (const level of levels) {
    const cells = pattern(level),
        run = new Run(level);
    let hits = 0;
    for (const [i, round] of level.rounds.entries()) {
        check(round);
        let board = start(round);
        const route = tubeRoute(board);
        assert(route);
        assert.equal(cells.filter((c) => c.part === i).length, round.lanes.join('').length);
        for (const color of new Set(round.lanes.join('')))
            assert.equal(cells.filter((c) => c.part === i && c.color === color).length, 4);
        for (const move of route) {
            const before = run.save(),
                idx = run.actions.findIndex(
                    (a) => a.lane === move.lane && a.drops[0].to === move.drops[0].to,
                );
            const bad = run.actions.findIndex((m) => !tubeRoute(m.next));
            if (bad >= 0) {
                run.commit(bad);
                run.recover();
                assert.deepEqual(run.save(), before);
                blocked++;
            }
            run.commit(idx);
            const saved = run.save();
            const restored = new Run(level, saved);
            assert.deepEqual(restored.board, run.board);
            run.undo();
            assert.deepEqual(run.save(), before);
            run.commit(idx);
            hits++;
        }
    }
    assert.equal(run.stage, 'press');
    console.log(level.name, cells.length, 'pegs', level.rounds.length, 'racks', hits, 'moves');
}
assert(blocked > 0);
console.log('Both color orders, parking, capacity, full runs, undo, reload and recovery OK', blocked);
