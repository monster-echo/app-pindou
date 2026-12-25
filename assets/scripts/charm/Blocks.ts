// Offsets are local to a piece's upper-left corner. Rows use the board stride.
export const shapes = [
    [0],
    [0, 1],
    [0, 8],
    [0, 1, 2],
    [0, 8, 16],
    [0, 1, 8, 9],
    [0, 8, 9],
    [1, 8, 9],
    [0, 1, 8],
    [0, 1, 9],
    [0, 1, 2, 3],
    [0, 8, 16, 24],
    [0, 1, 2, 8, 9, 10],
    [0, 1, 2, 9],
    [0, 8, 16, 17],
    [0, 1, 9, 10],
    [0, 1, 8, 9, 16, 17],
    [0, 1, 2, 3, 4],
    [0, 8, 16, 24, 32],
    [0, 1, 2, 8, 9, 10, 16, 17, 18],
];
export const hues = 'RTYPOWGDKBLCFNAVI';
export type Piece = { shape: number; color: string };
export type Hand = (Piece | null)[];
export type BlockSave = {
    grid: string;
    hand: Hand;
    filled: number;
    moves: number;
    seed: number;
    revived: boolean;
    collected?: Record<string, number>;
    streak?: number;
};
export type DropPlan = {
    placed: number[];
    removed: number[];
    lines: number;
    board: string;
    gain: number;
    parcels: { color: string; start: number; count: number }[];
    streak: number;
};
const piece = (shape: number, color: string): Piece => ({ shape, color });
const openers: [string[], Piece[], number, number][] = [
    [
        ['TT......', 'TT...P.Y', '.....P.Y', 'RR....TT', 'YYY...TT', '..R...TT', 'P.RR....', 'PPP.....'],
        [piece(3, 'R'), piece(5, 'T'), piece(7, 'P')],
        0,
        35,
    ],
    [
        ['TTY...YY', 'TTY...YY', '.....P..', 'RR...P..', 'RR....TT', '..TRR.TT', 'PPRR...P', 'P.R....P'],
        [piece(4, 'T'), piece(5, 'R'), piece(6, 'P')],
        0,
        18,
    ],
    [
        ['TT......', 'TT.....Y', '......YY', 'RR...PP.', 'YYR..TTT', 'YYR..TTT', '.RR.....', 'PPP.....'],
        [piece(8, 'P'), piece(5, 'R'), piece(4, 'T')],
        1,
        35,
    ],
    [
        ['RY.R..O.', 'YP.T..RP', 'P.RROY.T', 'TY.P..OT', 'RPP.RYTO', '..YRPY.Y', 'YPRR.RO.', 'RT.P.TP.'],
        [piece(0, 'P'), piece(12, 'R'), piece(6, 'T')],
        0,
        35,
    ],
    [
        ['TT.....P', 'TT...RPP', '..RR..P.', 'YYY.TTTT', 'PPR.YYTT', 'RRR.PPYY', 'PP.RR.TT', 'PPPRR.TT'],
        [piece(6, 'P'), piece(4, 'R'), piece(5, 'T')],
        1,
        27,
    ],
];
const lines = Array.from({ length: 16 }, (_, i) =>
    Array.from({ length: 8 }, (_, j) => (i < 8 ? i * 8 + j : j * 8 + i - 8)),
);
export const dimensions = shapes.map((s) => ({
    w: 1 + Math.max(...s.map((n) => n % 8)),
    h: 1 + Math.floor(Math.max(...s) / 8),
}));
export function fits(grid: string, shape: number, at: number) {
    const dim = dimensions[shape];
    return (
        !!dim &&
        Number.isInteger(at) &&
        at >= 0 &&
        (at % 8) + dim.w <= 8 &&
        Math.floor(at / 8) + dim.h <= 8 &&
        shapes[shape].every((d) => grid[at + d] === '.')
    );
}
function validPiece(p: Piece | null) {
    return (
        p === null ||
        (!!p &&
            Number.isInteger(p.shape) &&
            !!shapes[p.shape] &&
            typeof p.color === 'string' &&
            p.color.length === 1 &&
            hues.includes(p.color))
    );
}
export class Blocks {
    state: BlockSave;
    readonly hint: { slot: number; at: number };
    readonly goal: number;
    private readonly targets: Record<string, number> = {};
    readonly palette: string[];
    constructor(
        public index: number,
        public design: string,
        saved?: BlockSave,
        seed = Math.floor(Math.random() * 4294967296),
    ) {
        const goal = (this.goal = design.length);
        for (const c of design) this.targets[c] = (this.targets[c] || 0) + 1;
        this.palette = Object.keys(this.targets).sort((a, b) => this.targets[b] - this.targets[a]);
        const [rows, hand, slot, at] = openers[index % 5];
        const chapter = Math.floor(index / 5);
        // Mirror the board AND each shape as one opening. Later sets have a different spare piece.
        const transform = (i: number) =>
            (chapter & 1 ? 7 - (i % 8) : i % 8) +
            8 * (chapter & 2 ? 7 - Math.floor(i / 8) : Math.floor(i / 8));
        const opening = hand.map((p) => {
            const cells = shapes[p.shape].map(transform).sort((a, b) => a - b);
            const origin = Math.min(...cells.map((n) => n % 8)) + 8 * Math.floor(cells[0] / 8);
            const shape = shapes.findIndex((list) => list.join() === cells.map((n) => n - origin).join());
            return piece(shape < 0 ? p.shape : shape, p.color);
        });
        const first = shapes[hand[slot].shape].map((n) => transform(at + n));
        this.hint = {
            slot,
            at: Math.min(...first.map((i) => i % 8)) + Math.min(...first.map((i) => i - (i % 8))),
        };
        const initial = rows.join('').split('');
        // Leave the centre open after the cross clear on the three later, denser boards.
        if (chapter > 0 && index % 5 === 3) {
            for (const i of [18, 20, 21]) initial[i] = '.';
        }
        const swatches = index === 0 ? 'RTDOW' : this.palette.join('');
        const dye = (s: string) => swatches['RTYPO'.indexOf(s) % swatches.length];
        const grid = initial
            .map((_, i) => (initial[transform(i)] === '.' ? '.' : dye(initial[transform(i)])))
            .join('');
        if (chapter) opening[(slot + 1) % 3].shape = [0, 2, 10, 13][chapter];
        for (const p of opening) p.color = dye(p.color);

        if (
            saved &&
            (typeof saved.grid !== 'string' ||
                saved.grid.length !== 64 ||
                /[^RTYPOWGDKBLCFNAVI.]/.test(saved.grid) ||
                lines.some((row) => row.every((n) => saved.grid[n] !== '.')) ||
                !Array.isArray(saved.hand) ||
                saved.hand.length !== 3 ||
                !saved.hand.every(validPiece) ||
                !saved.hand.some(Boolean) ||
                !Number.isInteger(saved.filled) ||
                saved.filled < 0 ||
                saved.filled > goal ||
                !Number.isSafeInteger(saved.moves) ||
                saved.moves < 0 ||
                saved.seed >>> 0 !== saved.seed ||
                typeof saved.revived !== 'boolean')
        )
            throw Error('Invalid block draft');
        this.state = saved
            ? { ...saved, hand: saved.hand.slice() }
            : {
                  grid,
                  hand: opening,
                  moves: 0,
                  filled: 0,
                  seed,
                  revived: false,
              };
        const s = this.state;
        if (s.streak !== undefined && (!Number.isInteger(s.streak) || s.streak < 0 || s.streak > s.moves))
            throw Error('Bad streak');
        if (s.collected) {
            let total = 0;
            for (const [c, n] of Object.entries(s.collected)) {
                if (!this.palette.includes(c) || !Number.isInteger(n) || n < 0 || n > this.targets[c])
                    throw Error('Bad bead count');
                total += n;
            }
            if (total !== s.filled) throw Error('Bad progress');
        }
        if (saved && !s.collected) {
            // Version 07 dealt five generic colors. Keep each occupied cell and shape,
            // replacing only hues that have no destination in the current design.
            const available = this.palette.filter((c) => !'RTYPO'.includes(c));
            const substitutes = available.length ? available : this.palette;
            const map = (c: string) =>
                c === '.' || this.targets[c] ? c : substitutes[hues.indexOf(c) % substitutes.length];
            s.grid = Array.from(s.grid, map).join('');
            s.hand = s.hand.map((p) => p && piece(p.shape, map(p.color)));
        }
        if (!saved) {
            s.collected = {};
            s.streak = 0;
        }
    }
    // Version 07 revealed row-major pixels. Recreate these exact pixels when resuming.
    counts(): Record<string, number> {
        const s = this.state;
        if (s.collected) return s.collected;
        const legacy: Record<string, number> = {};
        for (const color of this.design.slice(0, s.filled)) legacy[color] = (legacy[color] || 0) + 1;
        return legacy;
    }
    private nextColor(reserved: string) {
        const counts = this.counts();
        const options = this.palette.filter((c) => this.targets[c] > (counts[c] || 0));
        if (!options.length) return this.palette[0];
        const weight = (c: string) =>
            Math.max(0, this.targets[c] - (counts[c] || 0) - 5 * (reserved.split(c).length - 1));
        const total = options.reduce((a, c) => a + weight(c), 0);
        if (!total) return options[this.random(options.length)];
        let roll = this.random(total);
        return options.find((c) => (roll -= weight(c)) < 0) || options[0];
    }
    get complete() {
        return this.state.filled === this.goal;
    }
    get stuck() {
        return !this.complete && !this.state.hand.some((p) => p && this.hasSpace(p.shape));
    }
    private hasSpace(shape: number) {
        for (let i = 0; i < 64; i++) if (fits(this.state.grid, shape, i)) return true;
        return false;
    }
    plan(slot: number, at: number): DropPlan | null {
        const { grid, hand } = this.state,
            p = hand[slot];
        if (!p || this.complete || !fits(grid, p.shape, at)) return null;
        const next = grid.split(''),
            placed = shapes[p.shape].map((d) => at + d);
        placed.forEach((i) => (next[i] = p.color));
        // Resolve both axes before clearing anything. An intersection is collected once.
        const full = lines.filter((row) => row.every((i) => next[i] !== '.'));
        const removed = Array.from(new Set<number>(([] as number[]).concat(...full)));
        const n = full.length;
        const streak = n ? (this.state.streak || 0) + 1 : 0;
        const counts = n ? { ...this.counts() } : {};
        let gain = 0;
        const budget = n > 4 ? 280 + 120 * (n - 4) : [0, 40, 100, 180, 280][n];
        const parcels = removed.map((i, j) => {
            const color = next[i],
                start = counts[color] || 0;
            next[i] = '.';
            const share =
                Math.floor((budget * (j + 1)) / removed.length) - Math.floor((budget * j) / removed.length);
            const count = Math.min(share, (this.targets[color] || 0) - start);
            counts[color] = start + count;
            gain += count;
            return { color, start, count };
        });
        return {
            placed,
            removed,
            lines: n,
            board: next.join(''),
            gain,
            parcels,
            streak,
        };
    }
    drop(slot: number, at: number) {
        const move = this.plan(slot, at);
        if (!move) return null;
        const s = this.state;
        s.grid = move.board;
        const counts = { ...this.counts() };
        for (const { color, start, count } of move.parcels) if (count) counts[color] = start + count;
        s.collected = counts;
        s.streak = move.streak;
        s.filled += move.gain;
        s.hand[slot] = null;
        s.moves++;
        if (!s.hand.some(Boolean)) this.deal();
        return move;
    }
    private random(n: number) {
        const s = this.state;
        s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
        return Math.floor((s.seed / 4294967296) * n);
    }
    private deal() {
        const stock = [1, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
        const pool = stock.slice(
            0,
            Math.min(stock.length, 15 + this.index + Math.floor(this.state.moves / 12)),
        );
        const available = pool.filter((shape) => this.hasSpace(shape));
        // A fresh hand always has a legal opener. Individual remaining pieces can still get trapped.
        const first = available.length ? available[this.random(available.length)] : 0;
        let reserved = this.state.grid;
        this.state.hand = [first, pool[this.random(pool.length)], pool[this.random(pool.length)]].map(
            (shape) => {
                const color = this.nextColor(reserved);
                reserved += color.repeat(shapes[shape].length);
                return piece(shape, color);
            },
        );
    }
    // Replace the unplayable hand only. Find a line fillable with up to three short straight pieces.
    // The exact same geometry is used for suggestions and touch drops.
    revive() {
        if (this.state.revived || !this.stuck) return false;
        const options = lines
            .map((line, i) => {
                const groups: number[][] = [];
                for (const cell of line) {
                    if (this.state.grid[cell] !== '.') continue;
                    const prev = groups[groups.length - 1];
                    if (prev && prev.length < 4 && cell - prev[prev.length - 1] === (i < 8 ? 1 : 8))
                        prev.push(cell);
                    else groups.push([cell]);
                }
                return groups.map((g) => (i < 8 ? [0, 0, 1, 3, 10] : [0, 0, 2, 4, 11])[g.length]);
            })
            .sort(
                (a, b) =>
                    a.length - b.length ||
                    a.reduce((s, n) => s + shapes[n].length, 0) - b.reduce((s, n) => s + shapes[n].length, 0),
            );
        const rescue = options[0].length <= 3 ? options[0].slice() : [0];
        while (rescue.length < 3) rescue.push(0);
        this.state.hand = rescue.map((shape) => piece(shape, this.nextColor(this.state.grid)));
        this.state.revived = true;
        return true;
    }
}
