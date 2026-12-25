import { EventTouch, Node, tween, Tween, Vec3 } from 'cc';
import { Run } from '../charm/Run';
import { colors, Move } from '../charm/Rules';
import { Cell } from '../charm/Pattern';
import { Table, ink } from './Table';
import { location } from './PatternView';
import { Point } from './BeadMotion';
import { fillPatch, layerY, liftStack, transfer, tubeX } from './TubeMotion';

const seat = (cell: Cell, r: Run) => location(r.level, cell, 375, 505, 660);

export function drawTubes(
    t: Table,
    r: Run,
    cells: Cell[],
    point: (e: EventTouch) => Point,
    blocked: () => boolean,
    lock: () => void,
    commit: (i: number) => void,
) {
    const lanes = r.board.lanes,
        actions = r.actions;
    const nodes: Node[][] = lanes.map(() => []);
    const holes = new Map<Cell, Node>();
    const rings: Node[] = [];
    let source = -1;
    t.sprite('card', 375, 512, 697, 698, 'A8D6C2');
    t.sprite('card', 375, 506, 690, 691, 'C5EFDA');
    for (const x of [210, 540])
        for (const y of [340, 670]) t.sprite('clearBoard', x, y, 330, 330, 'FFFFFF', t.root, 154);
    for (const c of cells) {
        const p = seat(c, r);
        const empty = c.part > r.part || (c.part === r.part && lanes.some((s) => s.includes(c.color)));
        if (empty) {
            const spot = t.sprite('pixel', p.x, p.y, p.d, p.d, 'FFFFFF');
            t.sprite(
                'pixel',
                375,
                667,
                p.d - 2.5,
                p.d - 2.5,
                colors[c.color],
                spot,
                c.part === r.part ? 180 : 62,
            );
            t.sprite('dot', 375, 667, 6, 6, 'FFFFFF', spot, 185);
            if (c.part === r.part) holes.set(c, spot);
        } else t.bead(c.color, p.x, p.y, p.d * 1.055);
    }
    t.sprite('button', 375, 1075, 648, 347, 'BE9068', t.root, 119);
    t.sprite('button', 375, 1066, 646, 348, 'FFFBEC');
    function bead(color: string, x: number, y: number) {
        const n = t.sprite(
            color === 'T' ? 'tubeTop' : color === 'R' ? 'tubeRed' : 'tubeBody',
            x,
            y,
            92,
            64,
            color === 'T' || color === 'R' ? 'FFFFFF' : colors[color],
        );
        if (color !== 'T' && color !== 'R') {
            t.sprite('dot', 351, 660, 10, 5, 'FFFFFF', n, 180).angle = 35;
            t.sprite('dot', 394, 658, 6, 16, 'FFFFFF', n, 59);
        }
        if (t.symbols)
            t.text(
                '123456789AB'[Object.keys(colors).indexOf(color) - 11],
                375,
                672,
                26,
                'KDRB'.includes(color) ? 'FFFDE6' : ink,
                55,
                n,
            );
        return n;
    }
    // Draw every glass back before any bead, irrespective of pour direction.
    for (let i = 0; i < lanes.length; i++) {
        t.sprite('glass', tubeX(i), 1060, 140, 305);
        const ring = t.sprite('dot', tubeX(i), 1216, 82, 13, '39CDBD');
        ring.active = false;
        rings.push(ring);
    }
    for (let i = 0; i < lanes.length; i++) {
        for (const color of lanes[i]) nodes[i].push(bead(color, tubeX(i), layerY(nodes[i].length)));
    }
    // The tube interior stays behind the beads. Only a narrow lip crosses their path.
    const rims = t.node('TubeRims', 375, 667, 750, 1334);
    for (let i = 0; i < lanes.length; i++) {
        t.sprite('tubeLip', tubeX(i), 927, 140, 39, 'FFFFFF', rims, 119);
    }
    const runLength = (s: string) => {
        let n = 0;
        while (n < s.length && s[s.length - n - 1] === s[s.length - 1]) n++;
        return n;
    };
    function choose(i: number) {
        source = i;
        const group = i < 0 ? '' : lanes[i],
            color = group[group.length - 1];
        nodes.forEach((stack, k) => liftStack(stack, k, k === i ? runLength(group) : 0));
        rings.forEach((n, k) => (n.active = actions.some((a) => a.lane === i && a.drops[0].to === k)));
        holes.forEach((spot, c) => {
            Tween.stopAllByTarget(spot);
            spot.setScale(1, 1, 1);
            if (color === c.color) {
                spot.setSiblingIndex(t.root.children.length - 1);
                spot.setScale(1.22, 1.22, 1);
                tween(spot)
                    .repeatForever(
                        tween<Node>()
                            .to(0.34, { scale: new Vec3(1.48, 1.48, 1) })
                            .to(0.34, { scale: new Vec3(1.22, 1.22, 1) }),
                    )
                    .start();
            }
        });
        if (i >= 0) t.fx.sound('take');
    }
    function pour(action: Move) {
        lock();
        const { color, to } = action.drops[0],
            from = action.lane;
        const moving = nodes[from].splice(-action.drops.length).reverse();
        // Preserve the arrival order even when pouring from right to left.
        for (const bead of moving) bead.setSiblingIndex(rims.getSiblingIndex() - 1);
        const occupied = nodes[to].length;
        nodes[to].push(...moving);
        rings.forEach((n) => (n.active = false));
        const finish = () => commit(actions.indexOf(action));
        transfer(t, moving, from, to, occupied, () => {
            if (action.next.lanes[to]) return finish();
            const targets = Array.from(holes.keys())
                .filter((c) => c.color === color)
                .map((c) => seat(c, r));
            fillPatch(t, nodes[to], to, color, targets, finish);
        });
    }
    const pad = t.node('Tubes', 375, 1060, 670, 452);
    const index = (p: Point) =>
        p.x < 95 || p.x >= 655 || p.y < 865 || p.y > 1290 ? -1 : Math.floor((p.x - 95) / 140);
    let finger: number | undefined,
        start: Point,
        origin = -1,
        drag = false;
    pad.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
        if (blocked() || finger !== undefined) return;
        finger = e.getID();
        start = point(e);
        origin = index(start);
        drag = false;
    });
    pad.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
        if (blocked() || e.getID() !== finger || drag) return;
        const p = point(e);
        if (Math.hypot(p.x - start.x, p.y - start.y) > 18) {
            drag = true;
            if (lanes[origin]) choose(origin);
        }
    });
    const end = (e: EventTouch) => {
        if (finger !== e.getID()) return;
        finger = undefined;
        if (blocked()) return;
        const to = index(point(e));
        if (e.simulate || to < 0 || to === source || (drag && !lanes[origin])) {
            choose(-1);
            return;
        }
        const action = actions.find((a) => a.lane === source && a.drops[0].to === to);
        if (action) pour(action);
        else if (!drag && lanes[to]) choose(to);
        else {
            choose(-1);
            t.fx.sound('error');
        }
    };
    pad.on(Node.EventType.TOUCH_END, end);
    pad.on(Node.EventType.TOUCH_CANCEL, end);
    t.hit('CancelTube', 375, 510, 700, 655, () => {
        if (!blocked()) choose(-1);
    });
    return () => {
        if (source < 0) return false;
        choose(-1);
        return true;
    };
}
