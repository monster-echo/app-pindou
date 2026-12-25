import { Level, colors } from './Rules';
export interface Cell {
    x: number;
    y: number;
    color: string;
    part: number;
    side: number;
    step: number;
}
export function pattern(l: Level): Cell[] {
    const limit = l.blocks !== undefined || l.rounds[0]?.tubes ? 64 : 24;
    if (!l.art.length || !l.art[0] || l.art.length > limit || l.art[0].length > limit)
        throw Error('Invalid pattern size');
    const width = l.art[0].length,
        height = l.art.length,
        cells: Cell[] = [];
    l.art.forEach((row, y) => {
        if (row.length !== width) throw Error('Unequal row widths');
        Array.from(row).forEach((color, x) => {
            if (color === '.') {
                return;
            }
            if (!colors[color]) throw Error('Unknown bead ' + color);
            cells.push({ x, y, color, part: -1, side: -1, step: -1 });
        });
    });
    if (l.blocks !== undefined) return cells;
    if (l.rounds[0]?.tubes) {
        // Allocate the physical holes once. No ordering between colors in a tray.
        l.rounds.forEach((round, part) => {
            for (const color of Array.from(new Set(round.lanes.join('')))) {
                const pool = cells.filter((c) => c.part < 0 && c.color === color);
                if (pool.length < 4) throw Error(l.name + ' missing ' + color);
                const byPos = new Map(pool.map((c) => [c.y * (width + 1) + c.x, c]));
                const area = (c: Cell) =>
                    [0, 1, width + 1, width + 2].map((n) => byPos.get(c.y * (width + 1) + c.x + n));
                const origin = pool.find((c) => area(c).every(Boolean));
                const dist = (c: Cell) => (c.x - pool[0].x) ** 2 + (c.y - pool[0].y) ** 2;
                const patch = origin
                    ? area(origin)
                    : pool
                          .slice()
                          .sort((a, b) => dist(a) - dist(b))
                          .slice(0, 4);
                patch.forEach((c) => (c!.part = part));
            }
        });
        return cells;
    }
    // Reserve material for every later bundle. Grow each patch from the nearest free bead.
    const remaining: Record<string, number> = {};
    l.rounds.forEach((r) =>
        r.paths.forEach((p) => Array.from(p).forEach((c) => (remaining[c] = (remaining[c] || 0) + 1))),
    );
    l.rounds.forEach((r, part) =>
        r.paths.forEach((path, side) =>
            Array.from(path).forEach((color, step) => {
                const pool = cells.filter((c) => c.part < 0 && c.color === color);
                const n = Math.min(18, Math.floor(pool.length / remaining[color]--));
                if (!n) throw Error(l.name + ' missing ' + color);
                const anchor = {
                    x: width * (r.paths.length === 1 ? 0.46 : side ? 0.74 : 0.25),
                    y: height * (step === 0 ? 0.72 : step / path.length),
                };
                const distance = (a: { x: number; y: number }, b: Cell) =>
                    (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
                const seed = pool.reduce((a, b) => (distance(anchor, a) <= distance(anchor, b) ? a : b));
                pool.sort((a, b) => distance(seed, a) - distance(seed, b));
                pool.slice(0, n).forEach((c) => Object.assign(c, { part, side, step }));
            }),
        ),
    );
    return cells;
}
