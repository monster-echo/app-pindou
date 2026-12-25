// Exercise every distinct base-game position. No ad SDK or network required.
const assert = require('node:assert/strict');
const { Run } = require('../../.tmp/rules/Run'),
    { Solver } = require('../../.tmp/rules/Solver');
const { start, key, moves, finished } = require('../../.tmp/rules/Rules');
const levels = require('../../assets/resources/levels/levels.json');
const summary = { blocked: 0, rescuable: 0, fullButPlayable: 0, rounds: 0 };
for (const [i, level] of levels.entries()) {
    const run = new Run(level);
    for (const [part, round] of level.rounds.entries()) {
        const seen = new Set(),
            three = new Solver(3);
        summary.rounds++;
        function walk(b, seq) {
            if (seen.has(key(b))) return;
            seen.add(key(b));
            const opts = moves(b, round.slots);
            if (round.slots === 2) assert.deepEqual(moves(b, 3).slice(0, opts.length), opts);
            for (const m of opts) {
                assert.equal(m.next.lanes.join('').length, b.lanes.join('').length - 1);
                assert.equal(m.drops.filter((d) => d.from < 3).length, 1);
            }
            if (i >= 5 && b.held.length === 2 && opts.length) {
                summary.fullButPlayable++;
                assert(!new Run(level, { turns: seq, heat: [], peel: 0 }).canRescue());
            }
            if (!opts.length && !finished(b)) {
                const draft = { turns: seq, heat: [], peel: 0 },
                    test = new Run(level, draft);
                assert.equal(key(test.board), key(b));
                const token = 'test-123456';
                const allowed = i >= 5 && !!three.route(b);
                if (i >= 5) summary.blocked++;
                assert.equal(test.beginRescue(i, token), allowed);
                if (allowed) {
                    summary.rescuable++;
                    assert(!test.beginRescue(i, 'second-id'));
                    assert(!test.settleRescue('wrong-request', true));
                    const resumed = new Run(level, test.save());
                    assert(!test.settleRescue(token, false));
                    assert.equal(test.slots, 2);
                    assert(resumed.settleRescue(token, true));
                    assert(!resumed.settleRescue(token, true));
                    assert.equal(resumed.slots, 3);
                    const live = new Run(level, resumed.save());
                    assert.equal(key(live.board), key(b));
                    assert.equal(live.slots, 3);
                    assert(live.advice.best);
                    while (live.stage === 'play')
                        live.commit(live.actions.findIndex((m) => key(m.next) === key(live.advice.best.next)));
                    assert.equal(new Run(level, live.save()).stage, 'press');
                }
                test.recover();
                assert(test.advice.best);
            }
            opts.forEach((m, n) => {
                walk(m.next, seq.concat(n));
            });
        }
        walk(start(round), run.save().turns);
        while (run.part === part && run.stage === 'play')
            run.commit(run.actions.findIndex((m) => key(m.next) === key(run.advice.best.next)));
    }
}
assert.deepEqual(summary, { blocked: 138, rescuable: 127, fullButPlayable: 519, rounds: 30 });
console.log('Single bundle and rescue checks', JSON.stringify(summary));

// Only drafts from the retired test layout must restart.
const { Progress } = require('../../.tmp/rules/Progress');
const oldDraft = { turns: [0], heat: [], peel: 0 };
const profile = {
    completed: 19,
    last: 15,
    sound: true,
    symbols: false,
    lang: 1,
    gold: true,
    drafts: {
        0: oldDraft,
        15: { ...oldDraft, clasp: true },
        17: { ...oldDraft, clasp: true, extra: true },
        19: { ...oldDraft, clasp: true },
    },
};
const progress = new Progress(levels, { getItem: () => JSON.stringify(profile), setItem: () => {} });
assert.equal(progress.profile.completed, 19);
assert.equal(progress.open(0).history.length, 1);
for (const level of [15, 17, 19]) assert.equal(progress.open(level).history.length, 0);

assert.equal(progress.open(17).slots, 3);

const muted = new Progress(levels, {
    getItem: () => JSON.stringify({ ...profile, sound: false }),
    setItem: () => {},
});
assert.equal(muted.profile.music, false);
assert.equal(muted.profile.sound, false);
assert.equal(muted.profile.haptics, true);
const separate = new Progress(levels, {
    getItem: () => JSON.stringify({ ...profile, sound: false, music: true, haptics: false }),
    setItem: () => {},
});
assert.equal(separate.profile.music, true);
assert.equal(separate.profile.sound, false);
assert.equal(separate.profile.haptics, false);
