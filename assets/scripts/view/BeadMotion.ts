import { EventTouch, Node, tween, Vec3 } from 'cc';
import { Table } from './Table';

export type Point = { x: number; y: number };
type Snap = Point & { side: number };
const pos = (x: number, y: number) => new Vec3(x - 375, 667 - y, 0);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// Keep the hit area fixed while the visible bead lifts above the finger.
export function bindLane(
    t: Table,
    supply: Node,
    head: Node,
    x: number,
    color: string,
    point: (event: EventTouch) => Point,
    blocked: () => boolean,
    targets: () => Snap[],
    select: (side?: number, origin?: Point) => void,
) {
    let start: Point | null = null,
        moving: Node | null = null,
        shadow: Node | null = null,
        halo: Node | null = null;
    let snaps: Snap[] = [],
        near: Snap | undefined,
        origin: Point | undefined;
    let finger: number | null = null;
    const clear = () => {
        if (moving) head.active = true;
        moving?.destroy();
        shadow?.destroy();
        halo?.destroy();
        moving = shadow = halo = null;
        start = null;
        finger = null;
        near = origin = undefined;
        head.setScale(1, 1, 1);
    };
    supply.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
        if (blocked() || start) return;
        finger = e.getID();
        start = point(e);
        head.setScale(0.93, 0.91, 1);
        t.fx.sound('take');
    });
    function move(e: EventTouch) {
        if (!start || blocked() || finger !== e.getID()) return;
        const p = point(e);
        if (!moving && distance(p, start) < 18) return;
        if (!moving) {
            head.active = false;
            snaps = targets();
            shadow = t.sprite('dot', 0, 0, 95, 51, '5B3219', t.root, 57);
            halo = t.sprite('dot', 0, 0, 106, 106, 'FFDF73', t.root, 192);
            moving = t.bead(color, x, 1054, 93);
        }
        const lifted = { x: p.x, y: p.y - 84 };
        let hit: Snap | undefined,
            best = Infinity;
        for (const a of snaps) {
            const onLabel = a.y === 203;
            const d =
                onLabel && Math.abs(p.y - a.y) < 62 && Math.abs(p.x - a.x) < 158
                    ? 0
                    : a.side === -1
                      ? distance(p, a)
                      : Math.min(distance(p, a), distance(lifted, a) + 14);
            if (d < best && d < (a.side === -1 ? 85 : onLabel ? 65 : 125)) {
                best = d;
                hit = a;
            }
        }
        if (hit && near?.side !== hit.side) {
            t.fx.sound('tap');
            t.fx.impact();
        }
        near = hit;
        halo!.active = !!hit;
        if (hit) halo!.setPosition(pos(hit.x, hit.y));
        origin = hit ? { x: hit.x * 0.78 + p.x * 0.22, y: hit.y * 0.78 + lifted.y * 0.22 } : lifted;
        moving.setPosition(pos(origin.x, origin.y));
        shadow!.setPosition(pos(origin.x + 6, origin.y + 46));
    }
    supply.on(Node.EventType.TOUCH_MOVE, move);
    function release(e: EventTouch) {
        if (!start || finger !== e.getID()) return;
        if (blocked() || e.simulate) {
            clear();
            return;
        }
        move(e);
        const p = point(e),
            tap = !moving,
            snap = near,
            from = origin;
        clear();
        if (tap && Math.abs(p.x - x) < 92 && p.y >= 985) select();
        else if (snap) select(snap.side, from);
        else {
            head.setScale(0.69, 0.69, 1);
            tween(head)
                .to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
                .start();
        }
    }
    supply.on(Node.EventType.TOUCH_END, release);
    // Cocos delivers a drag outside the hit rectangle as a non-simulated cancel.
    supply.on(Node.EventType.TOUCH_CANCEL, release);
}

export function scatter(
    t: Table,
    color: string,
    from: Point,
    points: (Point & { d: number })[],
    delay: number,
    variant: number,
    park: boolean,
) {
    const step = Math.min(0.012, 0.133 / Math.max(1, points.length - 1));
    const travel = park ? 0.155 : Math.min(0.244, 0.14 + distance(from, points[0]) / 5700);
    const last = points.length - 1;
    points.forEach((p, j) => {
        const fly = t.bead(color, from.x, from.y, p.d * 1.09);
        fly.setScale(0.001, 0.001, 1);
        const dx = p.x - from.x,
            dy = p.y - from.y,
            bend = (from.x < 375 ? 1 : -1) * Math.min(74, Math.abs(dy) * 0.13);
        tween(fly)
            .delay(delay + j * step)
            .call(() => fly.setScale(1, 1, 1))
            .to(
                travel,
                { position: pos(p.x, p.y) },
                {
                    onUpdate: (n, ratio) => {
                        const u = ratio!,
                            arc = 4 * u * (1 - u);
                        fly.setPosition(pos(from.x + u * dx + bend * arc, from.y + u * dy - arc * 56));
                        fly.setScale(1 + arc * 0.26, 1 + arc * 0.15, 1);
                        fly.angle = arc * 19;
                    },
                },
            )
            .call(() => {
                if (!j) {
                    t.fx.sound(
                        park ? 'land3' : variant % 3 === 0 ? 'land1' : variant % 3 === 1 ? 'land2' : 'land3',
                    );
                    t.fx.impact();
                }
                if (j === last && last >= 7) t.fx.sound(variant % 3 === 1 ? 'land3' : 'land2');
            })
            .to(0.041, { scale: new Vec3(1.22, 0.86, 1) })
            .to(0.071, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
            .start();
    });
    return travel + last * step;
}
