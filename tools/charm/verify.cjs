const assert = require('node:assert/strict'),
    fs = require('node:fs');
const { check, start, finished, moves, key } = require('../../.tmp/rules/Rules'),
    { Solver } = require('../../.tmp/rules/Solver');
const levels = require('../../assets/resources/levels/levels.json'),
    routes = require('./routes.json');
function play(r, steps, trace = true) {
    let b = start(r);
    for (const t of steps.split(' ')) {
        const [, park, abc, dir, chain] = t.match(/^(\+?)([ABC])([左右]?)(?:（([^）]+)）)?$/);
        const opts = moves(b, r.slots).filter(
            (m) =>
                m.lane === 'ABC'.indexOf(abc) &&
                (park ? m.drops[0].to === -1 : m.drops[0].to >= 0) &&
                (!dir || m.drops[0].to === '左右'.indexOf(dir)),
        );
        assert.equal(opts.length, 1, t + ' in ' + key(b) + ' ' + steps);
        if (trace)
            assert.equal(
                opts[0].drops
                    .slice(1)
                    .map((d) => d.color)
                    .join('、'),
                chain || '',
                steps + ' ' + t,
            );
        b = opts[0].next;
    }
    return b;
}
let i = 0,
    report = [];
assert.equal(levels.length, 20);
levels.forEach((l, id) =>
    l.rounds.forEach((r, j) => {
        check(r);
        const solver = new Solver(r.slots),
            b = start(r),
            solution = solver.route(b);
        assert(solution, 'No solution ' + l.name);
        assert(finished(solution.at(-1).next));
        try {
            assert(finished(play(r, routes[i])));
        } catch (err) {
            console.error(l.name, err.message);
            process.exitCode = 1;
        }
        i++;
        report.push({
            level: id + 1,
            part: j + 1,
            ...solver.stats(),
            parks: solver.evaluate(b).cost,
            maxChain: solver.evaluate(b).chain,
        });
    }),
);
assert.equal(i, 30);
const ten = levels[9].rounds[0],
    twenty = levels[19].rounds[1],
    s = new Solver(2);
assert(finished(play(ten, 'A右 +B +B B A（白、紫） A +C +C C（蓝、绿）')));
assert(s.route(play(ten, 'A右 +B +B')));
assert(!s.route(play(ten, 'A右 +A A')));
assert(!s.route(play(twenty, '+A A左')));
assert(s.route(play(twenty, '+A A右')));
assert.throws(() => check({ ...ten, lanes: ['金', '粉', '棕'] }));
console.table(report);
fs.writeFileSync('docs/CharmArcade-v2/solver.json', JSON.stringify(report, null, 2) + '\n');
const { Run } = require('../../.tmp/rules/Run'),
    { Progress } = require('../../.tmp/rules/Progress'),
    { pattern } = require('../../.tmp/rules/Pattern');
const db = new Map(),
    store = { getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v) };
let profile = new Progress(levels, store);
assert.throws(() => profile.open(1));
assert.equal(new Set(levels.map((l) => l.art.join())).size, 20);
for (const [id, level] of levels.entries()) {
    const cells = pattern(level);
    assert(cells.length > 50);
    let run = profile.open(id);
    while (run.stage === 'play') {
        const old = run.save(),
            best = run.advice.best,
            choice = run.actions.findIndex((a) => key(a.next) === key(best.next));
        run.commit(choice);
        run.undo();
        assert.deepEqual(run.save(), old);
        run.commit(choice);
        profile.record(id, run);
        run = new Progress(levels, store).open(id);
    }
    assert.equal(run.stage, 'press');
    for (let i = 0; i < 16; i++) run.heat.add(i);
    run.peel = 0.5;
    profile.record(id, run);
    run = new Progress(levels, store).open(id);
    assert.equal(run.stage, 'peel');
    run.peel = 1;
    profile.record(id, run);
    profile.record(id, run);
    assert.equal(profile.profile.completed, id + 1);
}
db.set('pindou.charm.02', '{');
const recovered = new Progress(levels, store);
assert(recovered.warning);
assert(recovered.profile.completed >= 19);
console.log('20 levels, 30 replays, undo, press, resume, lock and backup OK');
// Recover the last viable choice on the right-cat detour, even before the final slot fills.
const detour = new Run(levels[9]);
for (const [lane, to] of [
    [0, 1],
    [0, -1],
    [0, 1],
    [1, -1],
]) {
    detour.commit(detour.actions.findIndex((a) => a.lane === lane && a.drops[0].to === to));
}
assert.equal(detour.actions.length, 0);
detour.recover();
assert.equal(detour.history.length, 1);
assert.equal(key(detour.board), key(play(ten, 'A右')));
const dual = new Run(levels[19]);
while (!dual.part) dual.commit(dual.actions.findIndex((a) => key(a.next) === key(dual.advice.best.next)));
const fresh = dual.save();
dual.commit(0);
dual.retryPart();
assert.deepEqual(dual.save(), fresh);
dual.undo();
assert.equal(dual.part, 0);
const single = new Run(levels[0]);
assert.throws(() => single.commit(9));
assert.equal(single.history.length, 0);
assert.throws(() => new Run(levels[0], { turns: [], heat: [1], peel: 1 }));
const denied = new Progress(levels, {
    getItem: () => null,
    setItem() {
        throw Error('disk full');
    },
});
denied.flush();
assert(denied.warning);
console.log('Recovery, phase boundary, illegal input and unavailable storage OK');
