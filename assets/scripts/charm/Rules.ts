import { pours, validateTubes } from './Tubes';
export interface Round {
    tubes?: boolean;
    lanes: string[];
    paths: string[];
    slots: number;
}
export interface Level {
    blocks?: number;
    name: string;
    rounds: Round[];
    art: string[];
}
export interface Board {
    tubes?: boolean;
    lanes: string[];
    paths: string[];
    held: string;
}
export interface Drop {
    from: number;
    to: number;
    color: string;
}
export interface Move {
    lane: number;
    drops: Drop[];
    next: Board;
}
export const colors: Record<string, string> = {
    金: 'F2AA43',
    黄: 'FFDF32',
    粉: 'FF8298',
    红: 'EB3440',
    白: 'FFFCED',
    绿: '6AAF41',
    棕: '9B512B',
    紫: '9961CA',
    薄: '43C6AD',
    蓝: '388BD9',
    黑: '452537',
    C: 'EEC291',
    F: '31784D',
    N: '354982',
    A: '98D7FA',
    V: '9653C3',
    I: 'D49EEE',
    R: 'F15250',
    T: '4ED9CC',
    P: 'FF97AD',
    W: 'FFFFFF',
    O: 'F7853C',
    G: 'FDB44B',
    D: '803F29',
    K: '442C2B',
    Y: 'FFDF53',
    B: '3C96BD',
    L: '83C34E',
};
export function start(r: Round): Board {
    return { ...(r.tubes ? { tubes: true } : {}), lanes: r.lanes.slice(), paths: r.paths.slice(), held: '' };
}
export function finished(b: Board) {
    return b.paths.every((p) => !p.length) && !b.held && !b.lanes.some(Boolean);
}
export function key(b: Board) {
    return b.lanes.join('/') + '|' + b.paths.join('/') + '|' + b.held;
}
export function check(r: Round) {
    if (r.tubes) {
        validateTubes(r);
        if (r.lanes.some((s) => Array.from(s).some((c) => !colors[c]))) throw Error('Unknown tube color');
        return;
    }
    const valid = (s: string) =>
        typeof s === 'string' && s.length > 0 && Array.from(s).every((c) => !!colors[c]);
    if (
        ![0, 1, 2].includes(r.slots) ||
        r.lanes.length !== 3 ||
        !r.paths.length ||
        r.paths.length > 2 ||
        !r.lanes.every((s) => valid(s) && s.length <= 4) ||
        !r.paths.every((s) => valid(s) && s.length <= 9)
    )
        throw Error('Invalid lanes, colors, targets or capacity');
    const sort = (s: string[]) => s.join('').split('').sort().join('');
    if (sort(r.paths) !== sort(r.lanes)) throw Error('Colors in supply and targets must match');
}

// One edge is a whole undoable turn. Lanes 0..2, held positions 3..5, target -1 parks.
export function moves(b: Board, slots: number): Move[] {
    if (b.tubes) return pours(b);
    const out: Move[] = [];
    const extra: Move[] = [];
    b.lanes.forEach((queue, lane) => {
        if (!queue) return;
        const lanes = b.lanes.slice();
        lanes[lane] = queue.slice(1);
        function feed(paths: string[], held: string, from: number, color: string, drops: Drop[]) {
            const options = paths.map((p, i) => (p[0] === color ? i : -1)).filter((i) => i >= 0);
            if (!options.length && from < 3 && held.length < slots) {
                // Keep original choice indices when the extra slot is granted.
                (held.length === 2 ? extra : out).push({
                    lane,
                    drops: [{ from, to: -1, color }],
                    next: { lanes, paths, held: held + color },
                });
            }
            for (const to of options) {
                const rest = paths.slice();
                rest[to] = rest[to].slice(1);
                const events = drops.concat({ from, to, color });
                const i = held.split('').findIndex((c) => rest.some((p) => p[0] === c));
                if (i < 0) out.push({ lane, drops: events, next: { lanes, paths: rest, held } });
                else feed(rest, held.slice(0, i) + held.slice(i + 1), i + 3, held[i], events);
            }
        }
        feed(b.paths, b.held, lane, queue[0], []);
    });
    return out.concat(extra);
}
