import { Node, UIOpacity, Sprite, tween } from 'cc';
import { Run } from '../charm/Run';
import { Cell, pattern } from '../charm/Pattern';
import { Level } from '../charm/Rules';
import { Table } from './Table';

export function location(l: Level, c: Cell, x: number, y: number, size: number) {
    const d = size / Math.max(l.art.length, l.art[0].length);
    return { x: x + (c.x - (l.art[0].length - 1) / 2) * d, y: y + (c.y - (l.art.length - 1) / 2) * d, d };
}
export function charm(t: Table, l: Level, x: number, y: number, size: number) {
    const n = t.node('Charm-' + l.name, x, y, size, size);
    const cells = pattern(l);
    if (size >= 400) {
        for (const c of cells) {
            const p = location(l, c, 375, 667, size);
            t.sprite('dot', p.x + 4, p.y + 8, p.d * 1.2, p.d * 1.2, '4A200E', n, 65);
        }
    }
    for (const c of cells) {
        const p = location(l, c, 375, 667, size);
        t.bead(c.color, p.x, p.y, p.d * 1.08, n);
    }
    return n;
}
export function drawPattern(t: Table, r: Run, cells: Cell[]) {
    const active: Node[][] = [[], []],
        heated: { node: Node; index: number }[] = [];
    const playing = r.stage === 'play';
    const pressing = r.stage === 'press';
    const used = r.board.paths.map((path, i) => r.round.paths[i].length - path.length);
    for (const c of cells) {
        const p = location(r.level, c, 375, 558, 535);
        const current = playing && c.part === r.part && c.step === used[c.side];
        const missing = playing && (c.part > r.part || (c.part === r.part && c.step >= used[c.side]));
        const index =
            Math.min(3, Math.floor((c.y * 4) / r.level.art.length)) * 4 +
            Math.min(3, Math.floor((c.x * 4) / r.level.art[0].length));
        if (current) t.sprite('dot', p.x, p.y, p.d * 1.29, p.d * 1.29, 'FFCB57', t.root, 167);
        if (!missing && playing)
            t.sprite('dot', p.x + 1, p.y + 3, p.d * 1.12, p.d * 1.15, '5F3016', t.root, 110);
        const n = t.bead(
            c.color,
            p.x,
            p.y,
            p.d * (current ? 0.84 : 1.08),
            t.root,
            missing ? (current ? 138 : 76) : 255,
            r.heat.has(index),
        );
        if (current) active[c.side].push(n);
        if (pressing) heated.push({ node: n, index });
    }
    for (const group of active)
        if (group.length) {
            const opacity = group.map((n) => n.getComponent(UIOpacity)!);
            for (const o of opacity)
                tween(o)
                    .repeatForever(tween<UIOpacity>().to(0.45, { opacity: 232 }).to(0.45, { opacity: 70 }))
                    .start();
        }
    return heated;
}
