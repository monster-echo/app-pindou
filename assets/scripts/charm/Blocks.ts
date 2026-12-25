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
export const hues = 'RTYPO';
export type Piece = { shape: number; color: string };
export type Hand = (Piece | null)[];
export type BlockSave = {
    grid: string;
    hand: Hand;
    filled: number;
    moves: number;
    seed: number;
    revived: boolean;
};
export type DropPlan = { placed: number[]; removed: number[]; lines: number; board: string; gain: number };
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
    constructor(
        public index: number,
        public goal: number,
        saved?: BlockSave,
        seed = Math.floor(Math.random() * 4294967296),
    ) {
        const [rows, hand, slot, at] = openers[index];
        this.hint = { slot, at };
        if (
            saved &&
            (typeof saved.grid !== 'string' ||
                saved.grid.length !== 64 ||
                /[^RTYPO.]/.test(saved.grid) ||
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
                  grid: rows.join(''),
                  hand: hand.slice(),
                  moves: 0,
                  filled: 0,
                  seed,
                  revived: false,
              };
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
        const { grid, hand, filled } = this.state,
            p = hand[slot];
        if (!p || this.complete || !fits(grid, p.shape, at)) return null;
        const next = grid.split(''),
            placed = shapes[p.shape].map((d) => at + d);
        placed.forEach((i) => (next[i] = p.color));
        // Resolve both axes before clearing anything. An intersection is collected once.
        const full = lines.filter((row) => row.every((i) => next[i] !== '.'));
        const removed = Array.from(new Set<number>(([] as number[]).concat(...full)));
        removed.forEach((i) => (next[i] = '.'));
        const n = full.length;
        return {
            placed,
            removed,
            lines: n,
            board: next.join(''),
            gain: Math.min(this.goal - filled, n > 4 ? 280 + 120 * (n - 4) : [0, 40, 100, 180, 280][n]),
        };
    }
    drop(slot: number, at: number) {
        const move = this.plan(slot, at);
        if (!move) return null;
        const s = this.state;
        s.grid = move.board;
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
        this.state.hand = [first, pool[this.random(pool.length)], pool[this.random(pool.length)]].map(
            (shape) => piece(shape, hues[this.random(hues.length)]),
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
        this.state.hand = rescue.map((shape, i) => piece(shape, 'TRP'[i]));
        this.state.revived = true;
        return true;
    }
}
