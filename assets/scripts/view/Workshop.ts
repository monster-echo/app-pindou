import { titleOf } from './BookWords';
import { BlockView } from './BlockView';
import { drawTubes } from './TubeView';
import { bindLane, scatter, Point } from './BeadMotion';
import { Label, EventTouch, Node, Sprite, tween, UIOpacity, UITransform, Vec3 } from 'cc';
import { RewardVideo } from './RewardVideo';
import { Run } from '../charm/Run';
import { Move } from '../charm/Rules';
import { pattern } from '../charm/Pattern';
import { Table, ink, milk, aqua } from './Table';
import { word, Word } from './Words';
import { drawPattern, location, charm } from './PatternView';

const laneX = (i: number) => 185 + 190 * i;
const targetX = (n: number, i: number) => (n === 1 ? 375 : 207 + 336 * i);
export interface Hooks {
    save: () => void;
    eligible: () => boolean;
    shown: () => void;
    mute: (value: boolean) => void;
    home: () => void;
    next: () => void;
    album: () => void;
    last: boolean;
}
export class Workshop {
    private selected = -1;
    private origin?: Point;
    private heads: Node[] = [];
    private held: Node[] = [];
    private queued = -1;
    private flying = false;
    private choices: number[] = [];
    private hint: Move | null = null;
    private busy = false;
    private pause = false;
    private cells: ReturnType<typeof pattern>;
    private revision = 0;
    private auto = false;
    private reward = new RewardVideo();
    private checking = false;
    private rewarded = false;
    private nextLoad = 0;
    private attempts = 0;
    // Bound retries per attempt even when the offline fallback remains open.
    private loadRevive() {
        const b = this.r.blocks;
        if (!b || b.complete || b.state.revived || this.r.pending || !this.hooks.eligible()) return;
        if (this.attempts >= 4 || Date.now() < this.nextLoad) return;
        if (this.reward.ready()) {
            this.nextLoad = Date.now() + 15000;
            return;
        }
        this.reward.load();
        this.nextLoad = Date.now() + [15000, 30000, 60000, 120000][this.attempts++];
    }
    private restart() {
        this.r.retryPart();
        this.attempts = 0;
        this.nextLoad = 0;
        this.pause = false;
        this.refresh();
        this.loadRevive();
    }
    private slotX(i: number) {
        return 375 + (i - (this.r.slots - 1) / 2) * 130;
    }
    private requestVideo() {
        const r = this.r;
        if (!this.hooks.eligible() || r.pending) return;
        if (!this.reward.ready()) {
            this.loadRevive();
            this.draw();
            return;
        }
        const token = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
        if (!r.beginRescue(this.id, token)) return;
        this.hooks.save();
        this.hooks.mute(true);
        this.draw();
        if (!this.reward.show(token)) this.finishVideo(false);
    }
    private finishVideo(earned: boolean) {
        const r = this.r;
        if (!r.pending) return;
        this.rewarded = r.settleRescue(r.pending, earned);
        this.hooks.mute(false);
        if (this.rewarded) {
            this.hooks.shown();
            if (!r.blocks) this.hint = r.advice.best;
        }
        this.hooks.save();
        this.draw();
    }
    pollVideo() {
        if (this.r.pending) {
            const result = this.reward.status(this.r.pending);
            if (result !== 'showing') this.finishVideo(result === 'earned');
        } else if (!this.pause) {
            if (this.r.blocks && Date.now() >= this.nextLoad) this.loadRevive();
            if (this.checking && this.reward.ready()) this.draw();
        }
    }
    constructor(
        private t: Table,
        private r: Run,
        private id: number,
        private lang: number,
        private hooks: Hooks,
    ) {
        this.cells = pattern(r.level);
        if (r.blocks) this.loadRevive();
        else if (
            !r.blocks &&
            id >= 5 &&
            r.stage === 'play' &&
            r.slots === 2 &&
            hooks.eligible() &&
            !r.pending
        )
            this.reward.load();
    }
    private txt(id: Word) {
        return word(id, this.lang);
    }
    private reset() {
        this.selected = -1;
        this.origin = undefined;
        this.flying = false;
        this.queued = -1;
        this.choices = [];
        this.hint = null;
        this.rewarded = false;
        this.busy = false;
        this.auto = false;
    }
    private refresh() {
        this.reset();
        this.hooks.save();
        this.draw();
    }
    private point(e: EventTouch) {
        const p = e.getUILocation();
        const v = this.t.root.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(p.x, p.y));
        return { x: 375 + v.x, y: 667 - v.y };
    }
    hide() {
        this.revision++;
        this.reset();
        if (!this.r.pending && !this.r.blocks?.stuck && this.r.stage !== 'done') this.pause = true;
    }
    reflowBlocks() {
        if (this.r.blocks && this.r.stage === 'play' && this.t.root.children.length) this.draw();
    }
    draw() {
        const { t, r } = this;
        this.revision++;
        this.busy = false;
        this.auto = false;
        this.checking = false;
        t.clear();
        if (r.blocks && r.stage === 'play') {
            const revision = this.revision;
            const offer = !this.pause && !r.pending && r.canRescue() && this.hooks.eligible();
            const ready = offer && this.reward.ready();
            this.checking = offer && !ready;
            const screen = new BlockView(t, r.blocks, r.level, this.lang, {
                save: this.hooks.save,
                home: this.hooks.home,
                allowed: () => revision === this.revision && !this.pause && !r.pending,
                pause: () => {
                    this.pause = true;
                    this.draw();
                },
                retry: () => this.restart(),
                request: () => this.requestVideo(),
                finish: () => {
                    if (r.blocks?.stuck) t.fx.sound('stuck');
                    this.draw();
                },
            });
            screen.draw(ready, !!r.pending, this.rewarded);
            this.rewarded = false;
            if (this.pause) this.dialog(true);
            return;
        }
        t.sprite('cream', 375, 667, 2600, 2600);
        if (!r.board.tubes) {
            t.sprite('stripes', 375, -340, 750, 652);
            t.sprite('lip', 375, 14, 750, 63);
            t.sprite('runnerL', 22, 525, 44, 321);
            t.sprite('runnerR', 727, 640, 46, 286);
        }
        if (r.stage === 'done') {
            this.finish();
            return;
        }
        t.sprite('pause', 88, 100, 122, 129);
        t.hit('Pause', 88, 100, 116, 125, () => {
            if (!this.busy) {
                this.reset();
                this.pause = true;
                this.draw();
            }
        });
        const title = this.txt('level') + ' ' + (this.id + 1) + (this.lang === 1 ? ' 关' : '');
        t.text(
            title + (r.level.rounds.length > 1 && !r.board.tubes ? '   ·   ' + (r.part + 1) + '/2' : ''),
            375,
            80,
            47,
            ink,
            420,
        );
        let cancelTube: (() => boolean) | undefined;
        const count = (a: { paths: string[]; lanes: string[] }) =>
            (r.board.tubes ? a.lanes : a.paths).join('').length;
        const total = r.level.rounds.reduce((n, item) => n + count(item), 0);
        const left =
            count(r.board) + r.level.rounds.slice(r.part + 1).reduce((n, item) => n + count(item), 0);
        const w = r.blocks ? 301 : (301 * (total - left)) / total;
        t.sprite('progress_track', 375, 132, 316, 27, 'FFEBCF', t.root, 120);
        if (w) t.sprite('progress_fill', 225 + w / 2, 131, w, 21);
        if (r.stage === 'play') {
            t.sprite('undo', 662, 100, 122, 129, 'FFFFFF', t.root, r.history.length ? 255 : 90);
            t.hit('Undo', 662, 100, 116, 125, () => {
                if (this.busy) return;
                if (cancelTube?.()) return;
                if (this.selected < 0) r.undo();
                this.refresh();
            });
        }
        if (r.board.tubes && r.stage === 'play') {
            const revision = this.revision;
            cancelTube = drawTubes(
                t,
                r,
                this.cells,
                (e) => this.point(e),
                () => this.pause || this.busy || revision !== this.revision,
                () => {
                    this.busy = true;
                },
                (choice) => {
                    if (revision !== this.revision) return;
                    r.commit(choice);
                    this.refresh();
                },
            );
            if (!this.id && !r.history.length) t.text(this.txt('sortTube'), 375, 1290, 30, ink, 676);
            if (this.pause || !isFinite(r.advice.cost)) this.dialog(this.pause);
            return;
        }
        t.sprite('button', 383, 570, 668, 669, '715133', t.root, 103);
        t.sprite('cream', 375, 555, 596, 605, 'F2EBEB');
        t.sprite('rimTop', 375, 257.5, 666, 65);
        t.sprite('rimLeft', 69, 550, 54, 522);
        t.sprite('rimRight', 680, 550, 56, 522);
        t.sprite('rimBaseL', 95, 848, 106, 76);
        t.sprite('rimBaseMid', 244, 848, 193, 76);
        t.sprite('rimBaseR', 524, 848, 368, 76);
        t.sprite('bed', 374, 550, 558, 542, 'FAF4F1', t.root, 252);
        const heat = drawPattern(t, r, this.cells);
        if (r.stage === 'play') this.supply();
        else if (r.stage === 'press') this.press(heat);
        else this.peel();
        if (r.pending) {
            this.busy = true;
            t.hit('AdShield', 375, 667, 1800, 2400, () => {});
            return;
        }
        if (this.pause || (r.stage === 'play' && !r.actions.length)) this.dialog(this.pause);
    }
    private options() {
        return this.r.actions
            .map((a, i) => ({ a, i }))
            .filter(
                ({ a }) => a.lane === this.selected && this.choices.every((v, k) => v === a.drops[k]?.to),
            );
    }
    private choose(side: number) {
        if (this.busy || this.selected < 0) return;
        const valid = this.options().filter(({ a }) => a.drops[this.choices.length]?.to === side);
        if (!valid.length) {
            this.reset();
            this.draw();
            return;
        }
        if (this.hint?.drops[this.choices.length]?.to !== side) this.hint = null;
        this.choices.push(side);
        if (valid.length === 1) this.perform(valid[0].i);
        else this.draw();
    }
    private select(lane: number, side?: number, origin?: Point) {
        if (this.busy) {
            if (this.flying && side === undefined && this.queued < 0) this.queued = lane;
            return;
        }
        this.origin = origin;
        if (this.selected === lane && side === undefined) {
            this.reset();
            this.draw();
            return;
        }
        if (this.hint?.lane !== lane) this.hint = null;
        this.selected = lane;
        this.choices = [];
        const opts = this.options();
        if (!opts.length) {
            this.t.fx.sound('error');
            this.t.fx.impact();
            this.reset();
            this.draw();
            return;
        }
        if (side !== undefined) {
            this.choose(side);
            return;
        }
        if (opts.length === 1 && opts[0].a.drops[0].to >= 0) this.perform(opts[0].i);
        else this.draw();
    }
    private supply() {
        const { t, r } = this,
            paths = r.board.paths,
            options = this.options();
        const parking = options[0]?.a.drops[0].to === -1;
        const active = options.length > 0;
        const focus = this.hint?.drops[this.choices.length]?.to;
        const selectedColor = options[0]?.a.drops[this.choices.length]?.color;
        const preview = paths.map((p, i) => p.slice(this.choices.filter((s) => s === i).length));
        const aim = (side: number) =>
            focus !== undefined
                ? focus === side
                : active
                  ? options.some((o) => o.a.drops[this.choices.length]?.to === side)
                  : focus === side;
        preview.forEach((p, i) => {
            const x = targetX(paths.length, i),
                w = paths.length === 1 ? 506 : 319;
            t.sprite('button', x, 203, w, 91, aim(i) ? 'FFCA61' : 'FFFAEC');
            if (!p) t.text('✓', x, 201, 40, '24857A', 80);
            const small = Math.min(35, (w - 100) / Math.max(1, p.length - 1));
            const start = x - ((p.length - 1) * small + 12) / 2;
            Array.from(p).forEach((c, k) => {
                const bead = t.bead(c, start + (k ? 16 + k * small : 0), 201, k ? small : 62);
                if (!k && aim(i)) t.pulse(bead);
            });
            t.hit('Target-' + i, x, 203, w, 102, () => this.choose(i));
        });
        t.hit('Field', 375, 554, 613, 580, () => {
            if (this.selected >= 0 && !this.busy) {
                this.reset();
                this.draw();
            }
        });
        if (active && !parking) {
            const used = r.board.paths.map((p, i) => r.round.paths[i].length - preview[i].length);
            preview.forEach((_, i) => {
                if (!options.some((o) => o.a.drops[this.choices.length]?.to === i)) return;
                const region = this.cells.filter(
                    (c) => c.part === r.part && c.side === i && c.step === used[i],
                );
                if (!region.length) return;
                const pt = location(r.level, region[0], 375, 558, 535);
                t.pulse(t.bead(selectedColor, pt.x, pt.y, 66));
                t.hit('Patch-' + i, pt.x, pt.y, 115, 115, () => this.choose(i));
            });
        }
        t.sprite('counter', 375, 1475, 2500, 1142);
        t.sprite('button', 380, 1135, 622, 480, '315C58', t.root, 137);
        t.sprite('button', 375, 1122, 622, 484, 'BD967B');
        t.sprite('button', 375, 1116, 616, 482, 'FFF9E3');
        this.held = [];
        this.heads = [];
        for (let i = 0; i < r.slots; i++) {
            const x = this.slotX(i),
                c = r.board.held[i];
            t.sprite('well', x, 932, 122, 112, i === 2 ? '79E0CB' : 'FFFFFF');
            if (c) this.held[i] = t.bead(c, x, 931, 81);
            else if (parking || focus === -1)
                t.pulse(t.bead(selectedColor || this.hint!.drops[0].color, x, 931, 72, t.root, 116));
            t.hit('Park-' + i, x, 932, 123, 116, () => {
                if (!c && parking) this.choose(-1);
            });
        }
        r.board.lanes.forEach((lane, i) => {
            const x = laneX(i),
                suggest = this.hint?.lane === i || this.selected === i;
            t.sprite('slot', x, 1138, 114, 276, suggest ? 'FFDE8F' : 'FFFFFF');
            Array.from(lane).forEach((c, k) => {
                const bead = t.bead(c, x, 1054 + k * 61, k === 0 ? 87 : 58, t.root, k ? 223 : 255);
                if (!k) this.heads[i] = bead;
                if (!k && (suggest || (this.id === 0 && !r.history.length && i === 0))) t.pulse(bead);
            });
            if (!lane) return;
            const supply = t.node('Lane-' + i, x, 1140, 162, 278);
            bindLane(
                t,
                supply,
                this.heads[i],
                x,
                lane[0],
                (e) => this.point(e),
                () => this.busy && !this.flying,
                () => {
                    const sides = new Set(r.actions.filter((a) => a.lane === i).map((a) => a.drops[0].to));
                    const snaps = this.cells
                        .filter(
                            (c) =>
                                c.part === r.part &&
                                sides.has(c.side) &&
                                c.step === r.round.paths[c.side].length - paths[c.side].length,
                        )
                        .map((c) => ({ ...location(r.level, c, 375, 558, 535), side: c.side }));
                    for (const side of sides) {
                        if (side >= 0) snaps.push({ x: targetX(paths.length, side), y: 203, d: 65, side });
                        else
                            for (let j = r.board.held.length; j < r.slots; j++)
                                snaps.push({ x: this.slotX(j), y: 931, d: 76, side });
                    }
                    return snaps;
                },
                (side, origin) => this.select(i, side, origin),
            );
        });
        const help = active
            ? parking
                ? 'park'
                : 'choose'
            : this.rewarded
              ? 'saved'
              : this.id === 0 && !r.history.length
                ? 'first'
                : this.id === 2 && !r.history.length
                  ? 'slot'
                  : null;
        if (!help && r.level.rounds.length === 2) t.text(r.level.name, 327, 1301, 26, ink, 427);
        if (help) t.text(this.txt(help), 327, 1301, 26, ink, 427);
        t.sprite('lamp', 632, 1290, 110, 110);
        t.hit('Hint', 632, 1290, 126, 124, () => {
            if (this.busy) return;
            this.reset();
            if (!isFinite(r.advice.cost)) {
                r.recover();
                this.hooks.save();
            }
            if (!r.blocks) this.hint = r.advice.best;
            this.draw();
        });
    }
    private perform(index: number) {
        const { r, t } = this,
            choice = r.actions[index],
            rev = this.revision;
        this.busy = true;
        this.flying = true;
        const held = this.held.slice();
        const used = r.board.paths.map((p, i) => r.round.paths[i].length - p.length);
        let delay = 0;
        for (const ev of choice.drops) {
            const source = ev.from < 3 ? this.heads[ev.from] : held.splice(ev.from - 3, 1)[0];
            const from =
                ev.from < 3
                    ? this.origin || { x: laneX(ev.from), y: 1054 }
                    : { x: source.position.x + 375, y: 931 };
            tween(source)
                .delay(delay)
                .call(() => {
                    source.active = false;
                })
                .start();
            const step = used[ev.to];
            const points =
                ev.to < 0
                    ? [{ x: this.slotX(r.board.held.length), y: 931, d: 76 }]
                    : this.cells
                          .filter((c) => c.part === r.part && c.side === ev.to && c.step === step)
                          .map((c) => location(r.level, c, 375, 558, 535));
            if (ev.to >= 0) used[ev.to]++;
            delay += scatter(t, ev.color, from, points, delay, r.history.length + ev.from, ev.to < 0) + 0.032;
        }
        delay += 0.075;
        const timer = t.node('Turn', 0, 0, 1, 1);
        tween(timer)
            .delay(delay)
            .call(() => {
                if (rev !== this.revision) return;
                const q = this.queued,
                    part = r.part;
                r.commit(index);
                this.refresh();
                if (r.part !== part || r.stage === 'press') {
                    t.fx.sound('clink');
                    t.sparkle(375, 555, 247, 10);
                } else if (q >= 0 && r.stage === 'play' && r.actions.some((a) => a.lane === q))
                    this.select(q);
            })
            .start();
    }
    private dialog(paused: boolean) {
        const { t, r } = this;
        t.sprite('cream', 375, 667, 1800, 2400, '47302A', t.root, 167);
        t.hit('Shield', 375, 667, 1800, 2400, () => {});
        const eligible = !paused && this.id >= 5 && this.hooks.eligible() && r.canRescue();
        const available = eligible && this.reward.ready();
        this.checking = eligible && !available;
        t.sprite(r.blocks ? 'porcelain' : 'card', 375, available ? 720 : 665, 657, available ? 911 : 801);
        if (available)
            t.button('ExtraSlot', this.txt('video'), 375, 1064, 550, 110, '72D7C3', () =>
                this.requestVideo(),
            );
        t.text(this.txt(paused ? 'pause' : 'stuck'), 375, 409, 55);
        t.button('Continue', this.txt(paused ? 'resume' : 'recover'), 375, 541, 493, 113, 'FF866C', () => {
            if (!paused) r.recover();
            this.pause = false;
            this.refresh();
        });
        t.button('Retry', this.txt('retry'), 375, 680, 493, 110, aqua, () => {
            this.restart();
        });
        t.button('Home', this.txt('home'), 375, 818, 493, 110, 'FFD788', this.hooks.home);
        if (!paused)
            t.button('UndoNow', this.txt('undo'), 375, 940, 380, 91, 'FFE9C7', () => {
                r.undo();
                this.refresh();
            });
    }
    private press(heat: { node: Node; index: number }[]) {
        const { r, t } = this;
        t.text(this.txt('press'), 375, 199, 46);
        t.sprite('paper', 375, 558, 575, 575, 'FFFFFF', t.root, 81);
        const iron = t.sprite('iron', 375, 756, 213, 213);
        const status = t.text('', 375, 966, 48);
        const steam = (x: number, y: number) => {
            for (let i = 0; i < 3; i++) {
                const puff = t.sprite(
                    'dot',
                    x - 54 + 33 * i,
                    y - 90,
                    31 + i * 5,
                    37 + i * 6,
                    'FFFFFF',
                    t.root,
                    128,
                );
                tween(puff)
                    .by(0.49, {
                        position: new Vec3(i * 18 - 27, 87 + i * 11, 0),
                        scale: new Vec3(0.84, 0.65, 0),
                    })
                    .call(() => {
                        puff.destroy();
                    })
                    .start();
                tween(puff.getComponent(UIOpacity)!).to(0.46, { opacity: 0 }).start();
            }
        };
        const update = (x: number, y: number) => {
            x = Math.max(94, Math.min(x, 656));
            y = Math.max(282, Math.min(y, 837));
            iron.setPosition(x - 375, 667 - y + 45);
            const before = r.heat.size;
            for (let i = 0; i < 16; i++) {
                const cx = 375 + ((i % 4) - 1.5) * 134,
                    cy = 558 + (Math.floor(i / 4) - 1.5) * 134;
                if (Math.hypot(cx - x, cy - y) < 132) r.heat.add(i);
            }
            if (r.heat.size === before) return;
            t.fx.sound('steam');
            if (Math.floor(before / 3) !== Math.floor(r.heat.size / 3)) {
                steam(x, y);
                t.fx.impact();
            }
            for (const h of heat)
                if (r.heat.has(h.index)) h.node.getComponent(Sprite)!.spriteFrame = t.frames.fused;
            status.getComponent(Label)!.string = Math.round((r.heat.size / 16) * 100) + '%';
            this.hooks.save();
            if (r.stage === 'peel') {
                t.fx.sound('undo');
                this.refresh();
            }
        };
        status.getComponent(Label)!.string = Math.round((r.heat.size / 16) * 100) + '%';
        const area = t.node('IronPad', 375, 555, 649, 653);
        let previous: Point | undefined;
        const drag = (e: EventTouch) => {
            if (!this.auto && !this.pause && r.stage === 'press') {
                const p = this.point(e);
                const a = previous || p;
                const steps = Math.max(1, Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) / 54));
                for (let i = 1; i <= steps && r.stage === 'press'; i++)
                    update(a.x + ((p.x - a.x) * i) / steps, a.y + ((p.y - a.y) * i) / steps);
                previous = p;
            }
        };
        area.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            previous = undefined;
            drag(e);
        });
        area.on(Node.EventType.TOUCH_MOVE, drag);
        t.text(this.txt('iron'), 375, 1050, 33);
        t.button('Auto', this.txt('auto'), 375, 1192, 381, 125, aqua, () => {
            if (this.auto) return;
            this.auto = true;
            const path = tween(iron);
            for (let i = 0; i < 16; i++) {
                const row = Math.floor(i / 4),
                    col = row % 2 ? 3 - (i % 4) : i % 4;
                if (r.heat.has(row * 4 + col)) continue;
                const x = 375 + (col - 1.5) * 134,
                    y = 558 + (row - 1.5) * 134;
                path.to(0.105, { position: new Vec3(x - 375, 667 - y + 45) }).call(() => update(x, y));
            }
            path.start();
        });
    }
    private peel() {
        const { r, t } = this;
        t.text(this.txt('peel'), 375, 199, 46);
        const paper = t.sprite('paper', 375, 558, 566, 566, 'FFFFFF', t.root, 207);
        const fold = t.sprite('button', 375, 828, 551, 32, 'FFEFC9');
        const lift = (amount: number) => {
            if (!this.busy && amount > r.peel && r.peel === 0) t.fx.sound('peel');
            r.peel = Math.min(1, Math.max(amount, r.peel));
            paper.setScale(1, 1 - r.peel, 1);
            paper.setPosition(0, 109 + 283 * r.peel);
            fold.setPosition(0, 667 - 828 + 555 * r.peel);
            fold.setScale(1, 0.56 + 0.8 * Math.sin(r.peel * Math.PI), 1);
            this.hooks.save();
            if (r.peel >= 1) {
                t.fx.impact(true);
                t.fx.sound(r.blocks ? 'clasp' : 'spark');
                this.refresh();
            }
        };
        lift(r.peel);
        const pad = t.node('Paper', 375, 558, 627, 630);
        let grab = 0;
        pad.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            grab = this.point(e).y + r.peel * 566;
        });
        pad.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (!this.busy) {
                const v = (grab - this.point(e).y) / 566;
                lift(v > 0.93 ? 1 : v);
            }
        });

        t.text(this.txt('corner'), 375, 982, 36);
        t.button('Peel', this.txt('peel'), 375, 1163, 381, 129, 'FF876C', () => {
            if (this.busy) return;
            this.busy = true;

            t.fx.sound('peel');
            tween(fold)
                .to(0.48, { position: new Vec3(0, 394, 0) }, { easing: 'sineInOut' })
                .start();
            tween(paper)
                .to(
                    0.48,
                    { scale: new Vec3(1, 0.001, 1), position: new Vec3(0, 392) },
                    { easing: 'sineInOut' },
                )
                .call(() => lift(1))
                .start();
        });
    }
    private finish() {
        const { t, r, id } = this;
        t.sprite('mint', 375, 1488, 2500, 1120);
        t.text(
            this.hooks.last
                ? this.txt('done')
                : r.blocks
                  ? titleOf(id, this.lang, r.level.name)
                  : r.level.name,
            375,
            175,
            63,
            ink,
            655,
        );
        t.sprite('button', 377, 599, 679, 677, 'AC8060');
        t.sprite('button', 375, 586, 676, 679, 'FFFEF7');
        t.sprite('button', 375, 580, 630, 631, 'FFE6BF');
        t.sprite('button', 375, 581, 617, 619, 'FFF6E2');
        t.sprite('ring', 375, 345, 114, 114);
        const root = t.node('Hook', 375, 390, 1, 1);
        const art = charm(t, r.level, 375, 639, 464);
        const mid = Math.floor(r.level.art[0].length / 2);
        const top = r.level.art.findIndex((row) => row[mid] !== '.');
        const chain = Math.max(
            42,
            260 +
                ((Math.max(0, top) - (r.level.art.length - 1) / 2) * 464) /
                    Math.max(r.level.art.length, r.level.art[0].length),
        );
        const pieces = Math.ceil(chain / 73);
        for (let i = 0; i < pieces; i++)
            t.sprite(
                'chain',
                375,
                667 + ((i + 0.5) * chain) / pieces,
                29,
                chain / pieces + 3,
                'FFFFFF',
                root,
            );
        art.parent = root;
        art.setPosition(0, -249);
        t.sprite('ring', 375, 667 + chain - 6, 42, 42, 'FFDA98', root);

        t.sparkle(375, 559, 268, 16);
        tween(root)
            .to(0.23, { angle: 5 }, { easing: 'sineOut' })
            .to(0.33, { angle: -3 }, { easing: 'sineInOut' })
            .to(0.29, { angle: 0 })
            .start();
        root.setScale(0.7, 0.7, 1);
        tween(root)
            .to(0.48, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
            .start();
        if (!this.hooks.last)
            t.button('Next', this.txt('next') + '   ▸', 375, 1055, 470, 133, 'FF866C', this.hooks.next);
        t.button('Album', this.txt('album'), 214, 1219, 280, 110, 'FFDD92', this.hooks.album);
        t.button('Home', this.txt('home'), 536, 1219, 280, 110, 'FFEFD5', this.hooks.home);
    }
}
