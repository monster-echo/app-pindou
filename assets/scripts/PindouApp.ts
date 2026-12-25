import {
    _decorator,
    Component,
    ImageAsset,
    JsonAsset,
    resources,
    view,
    screen,
    sys,
    ResolutionPolicy,
    game,
    Game,
    UITransform,
    dynamicAtlasManager,
    native,
    Label,
    Node,
} from 'cc';
import { RewardVideo } from './view/RewardVideo';
import { Feedback } from './view/Feedback';
import { Level } from './charm/Rules';
import { Progress } from './charm/Progress';
import { Table } from './view/Table';
import { Room } from './view/Room';
import { Workshop } from './view/Workshop';
import { word } from './view/Words';
const { ccclass } = _decorator;
@ccclass('PindouApp')
export class PindouApp extends Component {
    private table!: Table;
    private progress!: Progress;
    private levels!: Level[];
    private workshop: Workshop | null = null;
    private feedback!: Feedback;
    protected async start() {
        dynamicAtlasManager.enabled = false;
        try {
            const json = (path: string) =>
                new Promise<any>((ok, fail) =>
                    resources.load(path, JsonAsset, (err, asset) => (err ? fail(err) : ok(asset.json))),
                );
            const [legacy, frames, image, blocks, blockFrames, blockImage, shop, shopImage] =
                await Promise.all([
                    json('levels/levels'),
                    json('charm/frames'),
                    new Promise<ImageAsset>((ok, fail) =>
                        resources.load('charm/sheet', ImageAsset, (err, img) => (err ? fail(err) : ok(img))),
                    ),
                    json('levels/blocks'),
                    json('charm/blocks'),
                    new Promise<ImageAsset>((ok, fail) =>
                        resources.load('charm/blocks', ImageAsset, (err, img) => (err ? fail(err) : ok(img))),
                    ),
                    json('charm/atelier'),
                    new Promise<ImageAsset>((ok, fail) =>
                        resources.load('charm/atelier', ImageAsset, (err, img) =>
                            err ? fail(err) : ok(img),
                        ),
                    ),
                ]);
            const levels = legacy[0]?.rounds[0]?.tubes ? legacy : blocks;
            this.levels = levels;
            this.progress = new Progress(
                levels,
                sys.localStorage,
                Math.max(0, ['en', 'zh', 'ja', 'ko'].indexOf(sys.language)),
            );
            this.feedback = new Feedback(this.node, this.progress.profile);
            this.table = new Table(this.node, image, frames, this.feedback);
            this.table.addAtlas(blockImage, blockFrames);
            this.table.addAtlas(shopImage, shop);
            this.resize();
            this.show('home');
            this.scheduleOnce(() => new RewardVideo().consent(), 0.25);
            this.schedule(() => this.workshop?.pollVideo(), 0.35);
            view.on('canvas-resize', this.queueLayout, this);
            this.queueLayout();
            game.on(Game.EVENT_HIDE, this.hide, this);
            game.on(Game.EVENT_SHOW, this.resume, this);
            if (sys.isNative && sys.os === sys.OS.IOS)
                this.scheduleOnce(() => {
                    try {
                        native.reflection.callStaticMethod('AppDelegate', 'hideLaunchOverlay:', 'ready');
                    } catch {}
                }, 0.05);
        } catch (e) {
            console.error('Charm load failed', e);
            const n = new Node('Retry');
            n.parent = this.node;
            n.layer = this.node.layer;
            n.addComponent(Label).string = 'Tap to reload';
            n.on(Node.EventType.TOUCH_END, () => game.restart());
        }
    }
    // Window and OS insets can settle on different frames, especially in split view.
    private queueLayout() {
        this.unschedule(this.reflow);
        this.scheduleOnce(this.reflow, 0.08);
    }
    private reflow() {
        const previous = this.table.extraHeight;
        this.resize();
        // The header, charm and tray have their own offsets inside the scaled root.
        if (previous !== this.table.extraHeight) this.workshop?.reflowBlocks();
    }
    private resize() {
        const win = screen.windowSize;
        if (win.width <= 0 || win.height <= 0) return;
        view.setDesignResolutionSize(
            750,
            1334,
            win.width / win.height < 750 / 1334
                ? ResolutionPolicy.FIXED_WIDTH
                : ResolutionPolicy.FIXED_HEIGHT,
        );
        const vis = view.getVisibleSize(),
            rect = sys.getSafeAreaRect(false);
        if (sys.isNative && sys.os === sys.OS.ANDROID) {
            try {
                const inset = (method: string) =>
                    native.reflection.callStaticMethod('com/cocos/game/AppActivity', method, '()I') /
                    view.getScaleY();
                // Intersect with the gesture-safe band, without counting a cutout twice.
                const bottom = Math.max(rect.y, inset('homeGestureInset'));
                const top = Math.min(rect.y + rect.height, vis.height - inset('topGestureInset'));
                if (top > bottom) {
                    rect.height = top - bottom;
                    rect.y = bottom;
                }
            } catch {
                // Older native hosts expose only the engine's cutout rectangle.
            }
        }
        if (rect.width <= 0 || rect.height <= 0) return;
        (this.node.getComponent(UITransform) || this.node.addComponent(UITransform)).setContentSize(vis);
        const scale = Math.min(1, rect.width / 750, rect.height / 1334);
        this.table.extraHeight = Math.min(108, Math.max(0, (rect.height / scale - 1334) / 2));
        this.table.root.setScale(scale, scale, 1);
        this.table.root.setPosition(
            rect.x + rect.width / 2 - vis.width / 2,
            rect.y + rect.height / 2 - vis.height / 2,
        );
    }
    private show = (
        page: string,
        group = Math.min(
            Math.floor((this.levels.length - 1) / 5),
            Math.floor(this.progress.profile.completed / 5),
        ),
    ) => {
        this.workshop = null;
        const t = this.table,
            p = this.progress.profile;
        t.clear();
        t.symbols = p.symbols;
        const room = new Room(t, this.levels, p);
        if (page === 'home') room.home(this.open, this.show);
        else
            room.page(page, group, this.open, this.show, () => {
                this.progress.flush();
                this.feedback.sync();
                this.show(page, group);
            });
        if (this.progress.warning) t.text(word('error', p.lang), 375, 985, 26);
    };
    private open = (i: number) => {
        const run = this.progress.open(i);
        this.workshop = new Workshop(this.table, run, i, this.progress.profile.lang, {
            save: () => this.progress.record(i, run),
            eligible: () => !this.progress.warning && (!!run.blocks || !this.progress.profile.cooldown),
            shown: () => {
                if (!run.blocks) this.progress.profile.cooldown = 4;
            },
            mute: (value) => this.feedback.mute(value),
            home: () => this.show('home'),
            next: () => this.open(i + 1),
            last: i === this.levels.length - 1,
            album: () => this.show('album', Math.floor(i / 5)),
        });
        this.workshop.draw();
    };
    private hide() {
        this.feedback.hide(true);
        this.workshop?.hide();
        if (this.workshop) this.table.clear();
        this.progress.flush();
    }
    private resume() {
        this.feedback.hide(false);
        this.resize();
        this.workshop?.draw();
        this.queueLayout();
    }
    protected onDestroy() {
        view.off('canvas-resize', this.queueLayout, this);
        game.off(Game.EVENT_HIDE, this.hide, this);
        game.off(Game.EVENT_SHOW, this.resume, this);
    }
}
