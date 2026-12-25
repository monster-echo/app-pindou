import { Node, Sprite, tween, Vec3 } from 'cc';
import { DropPlan } from '../charm/Blocks';
import { Cell } from '../charm/Pattern';
import { Level, colors } from '../charm/Rules';
import { Table, tint } from './Table';
import { location } from './PatternView';

export const center = (i: number) => ({ x: 112.5 + 75 * (i % 8), y: 465 + 78.5 * Math.floor(i / 8) });
export const position = (x: number, y: number) => new Vec3(x - 375, 667 - y, 0);
export const zoom = (v: number) => new Vec3(v, v, 1);
export function dealMotion(n: Node, i: number) {
    n.setScale(0.08, 0.08, 1);
    tween(n)
        .delay(0.035 * i)
        .to(0.2, { scale: zoom(1) }, { easing: 'backOut' })
        .start();
}

export class CharmFill {
    private pieces: Sprite[] = [];
    private count = 0;
    private bar: Node;
    private charm: Node;
    private coords: { x: number; y: number; d: number }[] = [];
    constructor(
        private t: Table,
        level: Level,
        private cells: Cell[],
        filled: number,
        dialog: boolean,
    ) {
        const extra = t.extraHeight * 0.77;
        t.sprite('bbProgress', 375, 82 - extra, 302, 10, 'B08762', t.root, 106);
        this.bar = t.sprite('bbProgress', 375, 82 - extra, 302, 10, 'FF7367');
        const y = dialog ? 417 : 250 - extra / 2;
        this.charm = t.node('WorkInProgress', 375, y, 296, 296);
        const size = dialog ? 299 : 294 + extra;
        const top = Math.min(...cells.map((c) => c.y));
        const anchor =
            cells.find((c) => c.y === top && Math.abs(c.x - level.art[0].length / 2) < 5) || cells[0];
        const ring = location(level, anchor, 375, 667, size);
        t.sprite('bbEye', ring.x, ring.y - 11, 33, 32, 'FFFFFF', this.charm);
        for (const c of cells) {
            const p = location(level, c, 375, 667, size);
            this.coords.push({ x: p.x, y: y + p.y - 667, d: p.d });
            const n = t.sprite('pixel', p.x, p.y, p.d * 1.03, p.d * 1.03, colors[c.color], this.charm);
            const sp = n.getComponent(Sprite)!;
            // The matte underlay shows the complete design even on an untouched board.
            const col = tint(colors[c.color]);
            col.a = c.color === 'W' ? 228 : dialog ? 207 : 143;
            sp.color = col;
            this.pieces.push(sp);
        }
        this.fill(filled);
    }
    private fill(end: number) {
        while (this.count < end) {
            const i = this.count++,
                sp = this.pieces[i];
            sp.spriteFrame = this.t.frames.bbMini;
            sp.color = tint(colors[this.cells[i].color]);
            sp.node.setScale(1.01, 1.01, 1);
        }
        const f = this.count / this.cells.length;
        this.bar.active = f > 0;
        this.bar.setScale(f, 1, 1);
        this.bar.setPosition((f - 1) * 151, this.bar.position.y);
    }
    // Tie each visible arrival to an incremental reveal, independent of rendering frame rate.
    clear(move: DropPlan, nodes: (Node | null)[], complete: () => void) {
        const t = this.t,
            start = this.count;
        const n = move.removed.length;
        const tracks = move.removed.map((index, i) => {
            const a = center(index),
                target = start + Math.floor(((i + 0.5) * move.gain) / n),
                b = this.coords[target];
            const old = nodes[index]!;
            nodes[index] = null;
            const fly = t.sprite(old.name, a.x, a.y, 21, 21);
            fly.active = false;
            return { old, fly, a, b, delay: 0.095 + (0.19 * i) / n };
        });
        const clock = t.node('BeadCascade', 375, 667, 1, 1);
        let played = false,
            landed = false;
        tween(clock)
            .to(
                0.64,
                { angle: 1 },
                {
                    onUpdate: (_, u) => {
                        const time = (u || 0) * 0.64;
                        if (!played && time > 0.09) {
                            played = true;
                            t.fx.sound('scatter');
                            t.fx.impact(move.lines > 1);
                        }
                        let arrivals = 0;
                        for (const { old, fly, a, b, delay } of tracks) {
                            const p = Math.max(0, Math.min(1, (time - delay) / 0.32));
                            if (time < delay) {
                                const scale = 1 + 0.1 * Math.sin((Math.PI * time) / delay);
                                old.setScale(scale, scale, 1);
                                continue;
                            }
                            old.active = false;
                            fly.active = p < 1;
                            if (p >= 1) {
                                arrivals++;
                                continue;
                            }
                            const k = 1 - p;
                            const arc = Math.min(115, Math.abs(a.y - b.y) * 0.24);
                            fly.setPosition(
                                k * a.x + p * b.x + Math.sin(Math.PI * p) * (a.x < 375 ? -arc : arc) - 375,
                                667 - (a.y * k * k + b.y * (1 - k * k)),
                            );
                            const scale = 0.48 + 2.52 * k * k * k;
                            fly.setScale(scale, scale, 1);
                            fly.angle = p * 180;
                        }
                        if (arrivals && !landed) {
                            landed = true;
                            t.fx.sound('clink');
                        }
                        this.fill(start + Math.round((move.gain * arrivals) / n));
                    },
                },
            )
            .call(() => {
                this.fill(start + move.gain);
                for (const { old, fly } of tracks) {
                    old.destroy();
                    fly.destroy();
                }
                clock.destroy();
                if (move.lines > 1) {
                    t.fx.sound('spark');
                    t.sparkle(375, 229, 136, 10);
                }
                tween(this.charm)
                    .to(0.075, { scale: zoom(1.045) })
                    .to(0.12, { scale: zoom(1) })
                    .start();
                complete();
            })
            .start();
    }
}
