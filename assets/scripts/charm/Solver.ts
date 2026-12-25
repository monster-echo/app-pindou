import { Board, Move, key, moves, finished } from './Rules';

interface Entry {
    best: Move | null;
    cost: number;
    branches: number;
    choices: number;
    chain: number;
}
export class Solver {
    private cache = new Map<string, Entry>();
    constructor(private slots: number) {}
    // Every edge consumes one supply item. Score by least parking, then strongest immediate chain.
    evaluate(b: Board): Entry {
        const id = key(b),
            known = this.cache.get(id);
        if (known) return known;
        const options = moves(b, this.slots);
        const answer: Entry = {
            best: null,
            cost: finished(b) ? 0 : Infinity,
            branches: options.length,
            choices: 0,
            chain: 0,
        };
        for (const m of options) {
            const child = this.evaluate(m.next);
            if (!isFinite(child.cost)) continue;
            const cost = child.cost + Number(m.drops[0].to < 0);
            answer.choices++;
            answer.chain = Math.max(answer.chain, child.chain, m.drops.length);
            if (
                cost < answer.cost ||
                (cost === answer.cost && answer.best && m.drops.length > answer.best.drops.length)
            ) {
                answer.cost = cost;
                answer.best = m;
            }
        }
        this.cache.set(id, answer);
        return answer;
    }
    route(b: Board): Move[] | null {
        if (!isFinite(this.evaluate(b).cost)) return null;
        const result: Move[] = [];
        while (!finished(b)) {
            const m = this.evaluate(b).best!;
            result.push(m);
            b = m.next;
        }
        return result;
    }
    stats() {
        const states = Array.from(this.cache.values());
        return {
            states: states.length,
            blocked: states.filter((s) => !s.branches && !isFinite(s.cost)).length,
            doomed: states.filter((s) => s.branches && !isFinite(s.cost)).length,
            forced: states.filter((s) => s.choices === 1).length,
            forks: states.filter((s) => s.choices > 1).length,
        };
    }
}
