import { EventTouch, Node, tween, Tween, UIOpacity, UITransform, Vec3 } from 'cc';
import { Blocks, dimensions, hues, Piece, shapes } from '../charm/Blocks';
import { pattern } from '../charm/Pattern';
import { Level } from '../charm/Rules';
import { Table, ink, milk } from './Table';
import { word, Word } from './Words';
import { center, CharmFill, dealMotion, position, zoom } from './BlockMotion';

type Actions = {
    pause: () => void;
    home: () => void;
    retry: () => void;
    request: () => void;
    save: () => void;
    finish: () => void;
    allowed: () => boolean;
};
type Point = { x: number; y: number };
type Drag = { id: number; slot: number; node: Node; origin: Point; at: number; moving: boolean };
const trayX = (slot: number) => 165 + 210 * slot;

const pad = 68;
const atCell = (s: number, i: number) => {
    const p = center(i),
        d = dimensions[s];
    return { x: p.x + 37.5 * (d.w - 1), y: p.y + 39.25 * (d.h - 1) };
};
export class BlockView {
    private get trayY() {
        return 1213 + this.t.extraHeight * 0.42;
    }
    private pieces: (Node | null)[] = Array(3).fill(null);
    private beads: (Node | null)[] = Array(64).fill(null);
    private guides: Node[] = [];
    private drag?: Drag;
    private busy = false;
    private selected = -1;
    private hero!: CharmFill;
    private read = (key: Word) => word(key, this.lang);
    constructor(
        private t: Table,
        private blocks: Blocks,
        private level: Level,
        private lang: number,
        private actions: Actions,
    ) {}
    draw(ad: boolean, pending: boolean, redeal: boolean) {
        const { t, blocks: b } = this;
        const dead = b.stuck,
            top = t.extraHeight * 0.77;
        t.sprite('bbDesk', 375, 667, 2000, 2400);
        t.sprite('bbCloth', 47, 208, 95, 192);
        t.sprite('bbPause', 71, 52 - top, 86, 86);
        t.text(
            this.read('level') + ' ' + (b.index + 1) + (this.lang === 1 ? ' 关' : ''),
            375,
            40 - top,
            45,
            ink,
            450,
        );
        t.sprite('button', 381, 757, 680, 695, '89542F', t.root, 110);
        t.sprite('bbGrid', 375, 742, 667, 695);
        for (let i = 0; i < 64; i++) if (b.state.grid[i] !== '.') this.put(i, b.state.grid[i]);
        t.sprite('button', 378, this.trayY + 13, 700, 200, '955522', t.root, 92);
        t.sprite('bbTray', 375, this.trayY, 696, 203);
        this.deal(b.state.moves === 0 || redeal);
        if (dead) {
            t.sprite('pixel', 375, 667, 2800, 2800, '2D1A11', t.root, 143);
            t.sprite('modal', 375, 673, 593, 515);
        }
        this.hero = new CharmFill(t, this.level, pattern(this.level), b.counts(), this.lang, dead);
        if (dead) {
            this.failure(ad, pending);
            return;
        }
        if (redeal) {
            t.sparkle(375, this.trayY, 242, 12);
            t.fx.sound('revive');
        }
        this.hint();
        t.hit('Pause', 71, 52 - top, 126, 102, () => {
            if (!this.busy && !this.drag) this.actions.pause();
        });
        const bottom = 1334 + t.extraHeight;
        const input = t.node('BlockInput', 375, (274 + bottom) / 2, 750, bottom - 274);
        input.on(Node.EventType.TOUCH_START, this.start, this);
        input.on(Node.EventType.TOUCH_MOVE, this.move, this);
        input.on(Node.EventType.TOUCH_END, this.end, this);
        input.on(Node.EventType.TOUCH_CANCEL, this.cancel, this);
    }
    private button(
        name: string,
        y: number,
        title: string,
        primary: boolean,
        action: () => void,
        video = false,
    ) {
        const t = this.t;
        const button = t.node(name, 375, y, 469, primary ? 92 : 80);

        t.sprite(
            primary ? (video ? 'emerald' : 'again') : 'pearl',
            375,
            667,
            490,
            primary ? 94 : 88,
            'FFFFFF',
            button,
        );
        if (video) t.sprite('bbVideo', this.lang === 1 ? 261 : 202, 667, 45, 36, 'FFFFFF', button);
        t.text(
            title,
            video ? 405 : 375,
            664,
            primary ? 37 : 31,
            primary ? milk : ink,
            video ? 336 : 399,
            button,
        );
        button.on(Node.EventType.TOUCH_START, () => button.setScale(0.96, 0.96, 1));
        button.on(Node.EventType.TOUCH_CANCEL, () => button.setScale(1, 1, 1));
        button.on(Node.EventType.TOUCH_END, () => {
            button.setScale(1, 1, 1);
            if (!button.activeInHierarchy || !this.actions.allowed()) return;
            t.fx.sound('tap');
            action();
        });
    }
    private failure(ad: boolean, pending: boolean) {
        const { t } = this;
        t.text(this.read('out'), 375, 572, 56, ink, 492);
        if (pending) {
            t.text('…', 375, 725, 52);
            return;
        }
        t.text(
            this.read(ad ? 'keep' : this.blocks.state.revived ? 'used' : 'noVideo'),
            375,
            641,
            29,
            ink,
            518,
        );
        if (ad) {
            t.sprite('cottage', 609, 477, 62, 62);
            t.hit('Exit', 609, 477, 87, 87, this.actions.home);
            this.button('Revive', 741, this.read('revive'), true, this.actions.request, true);
            this.button('Restart', 852, this.read('startOver'), false, this.actions.retry);
        } else {
            this.button('Restart', 741, this.read('startOver'), true, this.actions.retry);
            this.button('Exit', 852, this.read('returnHome'), false, this.actions.home);
        }
    }
    private bead(c: string, x: number, y: number, d: number, parent: Node) {
        const n = this.t.sprite('tone' + c, x, y, d, d, 'FFFFFF', parent);
        if (this.t.symbols)
            this.t.text(
                String(hues.indexOf(c) + 1),
                375,
                666,
                d * 0.42,
                'WYCGA'.includes(c) ? ink : milk,
                d,
                n,
            );
        return n;
    }
    private put(i: number, c: string) {
        const { x, y } = center(i);
        const n = this.bead(c, x, y, pad, this.t.root);
        this.beads[i] = n;
        return n;
    }
    private group(p: Piece, slot: number) {
        const d = dimensions[p.shape],
            pitch = Math.min(55, 170 / d.w, 146 / d.h);
        const n = this.t.node('Piece' + slot, trayX(slot), this.trayY, 195, 185);
        for (const off of shapes[p.shape]) {
            const dx = (off % 8) - (d.w - 1) / 2,
                dy = Math.floor(off / 8) - (d.h - 1) / 2;
            this.bead(p.color, 375 + pitch * dx, 667 + pitch * dy, pitch * 1.045, n);
        }
        return n;
    }
    private deal(animate: boolean) {
        this.blocks.state.hand.forEach((p, i) => {
            if (!p) return;
            const n = (this.pieces[i] = this.group(p, i));
            if (animate) dealMotion(n, i);
        });
    }
    private unmark() {
        for (const g of this.guides) {
            g.active = false;
            g.destroy();
        }
        this.guides = [];
    }
    private mark(i: number, alpha: number) {
        const { x, y } = center(i);
        const n = this.t.sprite('bbHint', x, y, 73, 76, 'FFFFFF', this.t.root, alpha);
        this.guides.push(n);
        return n;
    }
    private hint() {
        const b = this.blocks;
        if (b.state.moves || this.selected >= 0) return;
        const piece = b.state.hand[b.hint.slot]!;
        if (!piece) return;
        for (const offset of shapes[piece.shape]) {
            const n = this.mark(b.hint.at + offset, 240);
            const op = n.getComponent(UIOpacity)!;
            tween(op)
                .repeatForever(tween<UIOpacity>().to(0.67, { opacity: 118 }).to(0.5, { opacity: 250 }))
                .start();
        }
    }
    private point(e: EventTouch) {
        const p = e.getUILocation(),
            q = this.t.root.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
        return { x: q.x + 375, y: 667 - q.y };
    }
    private start(e: EventTouch) {
        if (this.busy || this.drag || !this.actions.allowed()) return;
        const origin = this.point(e);
        const onTray = origin.y >= 1098;
        const slot = onTray ? Math.min(2, Math.max(0, Math.round((origin.x - 165) / 210))) : this.selected;
        const node = this.pieces[slot];
        if (!node) return;
        if (this.selected >= 0 && this.selected !== slot) this.resetPiece(this.selected);
        this.selected = -1;
        this.unmark();
        this.drag = { id: e.getID(), node, slot, origin, at: -1, moving: !onTray };
        Tween.stopAllByTarget(node);
        node.setSiblingIndex(this.t.root.children.length - 1);
        this.t.fx.sound('take');
        if (onTray)
            tween(node)
                .to(0.09, { position: position(trayX(slot), this.trayY - 28), scale: zoom(1.12) })
                .start();
        else this.preview(this.drag, origin);
    }
    private move(e: EventTouch) {
        const d = this.drag;
        if (!d || e.getID() !== d.id) return;
        const p = this.point(e);
        if (!d.moving && Math.hypot(d.origin.x - p.x, d.origin.y - p.y) < 10) return;
        d.moving = true;
        this.preview(d, p);
    }
    private preview(d: Drag, p: Point) {
        const b = this.blocks,
            piece = b.state.hand[d.slot]!,
            size = dimensions[piece.shape];
        const pitch = Math.min(55, 170 / size.w, 146 / size.h);
        // Lift a dragged piece ahead of the fingertip. A second tap on the board targets the exact cell.
        const y = p.y - (d.origin.y >= 1098 ? 92 : 0);
        const col = Math.round((p.x - 112.5) / 75 - (size.w - 1) / 2 + 0.015);
        const row = Math.round((y - 465) / 78.5 - (size.h - 1) / 2 + 0.015);
        const at = col < 0 || col > 7 || row < 0 || row > 7 ? -1 : row * 8 + col;
        const plan = b.plan(d.slot, at);
        const dest = plan ? atCell(piece.shape, at) : { x: p.x, y };
        Tween.stopAllByTarget(d.node);
        d.node.setPosition(position(dest.x, dest.y));
        d.node.setScale(72 / pitch, 75 / pitch, 1);
        if (d.at === (plan ? at : -1)) return;
        this.unmark();
        d.at = plan ? at : -1;
        if (plan) {
            for (const i of plan.removed) if (!plan.placed.includes(i)) this.mark(i, 111);
            for (const i of plan.placed) this.mark(i, 245);
            d.node.setSiblingIndex(this.t.root.children.length - 1);
            this.t.fx.impact();
        }
    }
    private resetPiece(slot: number) {
        const n = this.pieces[slot]!;
        Tween.stopAllByTarget(n);
        tween(n)
            .to(0.145, { position: position(trayX(slot), this.trayY), scale: zoom(1) }, { easing: 'quadOut' })
            .start();
    }
    private cancel(e: EventTouch) {
        const d = this.drag;
        if (!d || d.id !== e.getID()) return;
        this.drag = undefined;
        this.unmark();
        this.resetPiece(d.slot);
        this.hint();
    }
    private end(e: EventTouch) {
        const d = this.drag;
        if (!d || e.getID() !== d.id || !this.actions.allowed()) return;
        const p = this.point(e);
        if (!d.moving && Math.hypot(d.origin.x - p.x, d.origin.y - p.y) < 10) {
            this.selected = d.slot;
            this.drag = undefined;
            return;
        }
        this.preview(d, p);
        const b = this.blocks,
            piece = b.state.hand[d.slot]!;
        const move = b.drop(d.slot, d.at);
        if (!move) {
            if (p.y < 1098) this.t.fx.sound('error');
            this.cancel(e);
            return;
        }
        this.drag = undefined;
        this.unmark();
        this.actions.save();
        this.pieces[d.slot] = null;
        d.node.active = false;
        d.node.destroy();
        const t = this.t;
        t.fx.sound((['land1', 'land2', 'land3'] as const)[b.state.moves % 3]);
        t.fx.impact();
        for (const i of move.placed) {
            const node = this.put(i, piece.color);
            node.setScale(1.08, 1.08, 1);
            if (!move.removed.includes(i))
                tween(node)
                    .to(0.07, { scale: zoom(0.94) })
                    .to(0.07, { scale: zoom(1) })
                    .start();
        }
        const after = () => {
            if (!this.actions.allowed()) return;
            if (b.complete || b.stuck) {
                this.actions.finish();
                return;
            }
            this.busy = false;
            if (this.pieces.every((p) => !p)) this.deal(true);
        };
        this.busy = true;
        if (move.lines) this.hero.clear(move, this.beads, after);
        else if (b.stuck)
            tween(this.t.node('Settle', 375, 667, 1, 1))
                .delay(0.19)
                .call(after)
                .start();
        else after();
    }
}
