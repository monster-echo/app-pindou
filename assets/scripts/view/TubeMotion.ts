import { Node, tween, Tween, Vec3 } from 'cc';
import { Table } from './Table';
import { Point } from './BeadMotion';

export const tubeX = (i: number) => 165 + i * 140;
const pitch = 60;
export const layerY = (row: number) => 1172 - row * pitch;
const hover = 876; // The lowest edge of a 64-unit bead must clear the rim at 912.
const position = (x: number, y: number) => new Vec3(x - 375, 667 - y, 0);
const smooth = (u: number) => u * u * (3 - 2 * u);

export function liftStack(stack: Node[], tube: number, count: number) {
    stack.forEach((n, j) => {
        Tween.stopAllByTarget(n);
        const lifted = j >= stack.length - count;
        const y = lifted ? hover + (stack.length - 1 - j) * pitch : layerY(j);
        const distance = Math.abs(667 - n.position.y - y);
        if (distance < 0.1) return;
        tween(n)
            .to(
                0.072 + distance * 0.00028,
                { position: position(tubeX(tube), y) },
                { easing: lifted ? 'quadOut' : 'quadInOut' },
            )
            .start();
    });
}

type Seat = Point & { d: number };

// All beads in the stream use the same clock. A slow frame cannot start a clear
// ahead of the last landing or let a second bead jump past the first.
export function transfer(
    t: Table,
    moving: Node[],
    from: number,
    to: number,
    occupied: number,
    done: () => void,
) {
    const a = tubeX(from),
        b = tubeX(to);
    const distance = Math.abs(b - a);
    const rise = Math.max(0, 667 - moving[0].position.y - hover);
    const lift = rise > 1 ? 0.045 + rise * 0.0003 : 0;
    const span = 0.14 + distance * 0.00024;
    const height = 25 + distance * 0.038;
    const spacing = distance === 140 ? 0.123 : 0.104;
    const speed = (4 * height) / span,
        gravity = 11400;
    const tracks = moving.map((n, i) => {
        Tween.stopAllByTarget(n);
        const stop = layerY(occupied + i);
        const fall = (Math.sqrt(speed * speed + 2 * gravity * (stop - hover)) - speed) / gravity;
        const launch = lift + i * spacing;
        return { n, stop, launch, impact: launch + span + fall, landed: false };
    });
    const settle = 0.094;
    const duration = tracks[tracks.length - 1].impact + settle;
    tween(moving[0])
        .update(duration, (_, ratio) => {
            const now = ratio * duration;
            tracks.forEach((track, i) => {
                const { n, stop, launch, impact } = track;
                if (now < lift) {
                    n.setPosition(position(a, hover + i * pitch + rise * (1 - now / lift) ** 2));
                } else if (now < launch) {
                    n.setPosition(position(a, hover + (pitch * (launch - now)) / spacing));
                } else if (now < launch + span) {
                    const u = (now - launch) / span;
                    n.setPosition(position(a + (b - a) * smooth(u), hover - 4 * height * u * (1 - u)));
                    n.angle = -Math.sign(b - a) * 7 * Math.sin(2 * Math.PI * u);
                } else if (now < impact) {
                    const dt = now - launch - span;
                    n.angle = 0;
                    n.setPosition(position(b, hover + speed * dt + 0.5 * gravity * dt * dt));
                } else {
                    if (!track.landed) {
                        track.landed = true;
                        t.fx.sound(i % 2 ? 'land2' : 'land1');
                        t.fx.impact();
                    }
                    n.angle = 0;
                    const u = Math.min(1, (now - impact) / settle);
                    const squash = 0.08 * Math.cos(Math.PI * 2 * u) * (1 - u) ** 2;
                    const rebound = 7 * Math.sin(Math.PI * u) * (1 - u);
                    n.setScale(1 + squash, 1 - squash, 1);
                    n.setPosition(position(b, stop + 32 * squash - rebound));
                }
            });
        })
        .call(done)
        .start();
}

// Rise through the mouth before changing from the side-view sprite to the
// overhead peg sprite. Match the size at the hand-off and land one by one.
export function fillPatch(
    t: Table,
    stack: Node[],
    tube: number,
    color: string,
    targets: Seat[],
    done: () => void,
) {
    const x = tubeX(tube);
    const gap = 0.057,
        exit = 0.139,
        travel = 0.265,
        settle = 0.084;
    const duration = exit + gap * (stack.length - 1) + travel + settle;
    const tracks = stack
        .slice()
        .reverse()
        .map((n, i) => {
            const p = targets[i];
            const fly = t.bead(color, x, hover, p.d * 1.055);
            fly.active = false;
            return { n, p, fly, landed: false };
        });
    t.fx.sound('clink');
    t.sparkle(x, layerY(stack.length - 1), 45, 5);
    tween(t.node('Fill', 375, 667, 1, 1))
        .update(duration, (_, ratio) => {
            const now = duration * ratio;
            tracks.forEach(({ n, fly, p }, i) => {
                const start = exit + i * gap;
                if (now < start) {
                    const u = now / start;
                    const y = layerY(stack.length - 1 - i);
                    n.setPosition(position(x, y + (hover - y) * u * u));
                    const s = 1 - 0.67 * smooth(Math.max(0, (u - 0.62) / 0.38));
                    n.setScale(s, s, 1);
                    return;
                }
                n.active = false;
                fly.active = true;
                const u = Math.min(1, (now - start) / travel);
                const size = 1 + 0.74 * (1 - u);
                const arc = 4 * u * (1 - u);
                fly.setPosition(position(x + (p.x - x) * smooth(u), hover + (p.y - hover) * u - arc * 41));
                fly.setScale(size, size, 1);
                if (u >= 1) {
                    if (!tracks[i].landed) {
                        tracks[i].landed = true;
                        t.fx.sound(i % 2 ? 'land2' : 'land3');
                        if (i === 0) t.fx.impact();
                    }
                    const v = Math.min(1, (now - start - travel) / settle);
                    const s = 1 + 0.19 * Math.sin(Math.PI * v);
                    fly.setScale(s, s, 1);
                }
            });
        })
        .call(done)
        .start();
}
