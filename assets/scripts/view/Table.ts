import { Feedback } from './Feedback';
import {
    Color,
    ImageAsset,
    Label,
    Layers,
    Node,
    Rect,
    Sprite,
    SpriteFrame,
    UITransform,
    UIOpacity,
    Vec3,
    tween,
    Tween,
    Size,
} from 'cc';
import { colors } from '../charm/Rules';

type Frames = Record<string, number[]>;
export const ink = '593124',
    milk = 'FFF8DE',
    aqua = '53C8BE';
export function tint(hex: string) {
    return new Color().fromHEX('#' + hex);
}
export class Table {
    frames: Record<string, SpriteFrame> = {};
    root: Node;
    symbols = false;
    extraHeight = 0;
    constructor(
        parent: Node,
        image: ImageAsset,
        atlas: Frames,
        public fx: Feedback,
    ) {
        this.root = this.node('Charm', 375, 667, 750, 1334, parent);
        this.addAtlas(image,atlas);
    }
    addAtlas(image: ImageAsset, atlas: Frames) {
        const texture = SpriteFrame.createWithImage(image).texture;
        for (const id of Object.keys(atlas)) {
            const [x, y, w, h, border] = atlas[id],
                sf = new SpriteFrame();
            sf.texture = texture;
            sf.rect = new Rect(x, y, w, h);
            sf.originalSize = new Size(w, h);
            if (border) sf.insetTop = sf.insetBottom = sf.insetLeft = sf.insetRight = border;
            this.frames[id] = sf;
        }
    }
    clear() {
        for (const c of this.root.children.slice()) {
            Tween.stopAllByTarget(c);
            const opacity = c.getComponent(UIOpacity);
            if (opacity) Tween.stopAllByTarget(opacity);
            c.active = false;
            c.removeFromParent();
            c.destroy();
        }
    }
    node(name: string, x: number, y: number, w: number, h: number, parent = this.root) {
        const n = new Node(name);
        n.layer = Layers.Enum.UI_2D;
        n.parent = parent;
        n.addComponent(UITransform).setContentSize(w, h);
        n.setPosition(x - 375, 667 - y);
        return n;
    }
    sprite(
        id: string,
        x: number,
        y: number,
        w: number,
        h: number,
        color = 'FFFFFF',
        parent = this.root,
        alpha = 255,
    ) {
        const n = this.node(id, x, y, w, h, parent),
            sp = n.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.spriteFrame = this.frames[id];
        if (sp.spriteFrame.insetTop) sp.type = Sprite.Type.SLICED;
        sp.color = tint(color);
        if (alpha !== 255) n.addComponent(UIOpacity).opacity = alpha;
        return n;
    }
    text(value: string, x: number, y: number, size = 36, color = ink, w = 550, parent = this.root) {
        const n = this.node('Label', x, y, w, size * 1.45, parent),
            l = n.addComponent(Label);
        l.fontFamily = 'Arial';
        l.isBold = true;
        l.fontSize = size;
        l.lineHeight = Math.ceil(size * 1.23);
        l.horizontalAlign = Label.HorizontalAlign.CENTER;
        l.verticalAlign = Label.VerticalAlign.CENTER;
        l.overflow = Label.Overflow.SHRINK;
        l.enableWrapText = false;
        l.color = tint(color);
        l.string = value;
        return n;
    }
    bead(c: string, x: number, y: number, d: number, parent = this.root, alpha = 255, fused = false) {
        const n = this.sprite(fused ? 'fused' : 'bead', x, y, d, d, colors[c], parent, alpha);
        if (d >= 46 && !fused) {
            this.sprite('gloss', 375, 665, d * 0.94, d * 0.94, 'FFF9ED', n, 39);
            this.sprite('dot', 375 - d * 0.21, 667 - d * 0.27, d * 0.185, d * 0.1, 'FFFFFF', n, 158).angle = 28;
        }
        if (d >= 35 && this.symbols)
            this.text(
                '123456789AB123456789AB'[Object.keys(colors).indexOf(c)],
                375,
                667,
                Math.round(d * 0.45),
                ['棕', '黑', '紫', '蓝', '红'].includes(c) ? milk : ink,
                d,
                n,
            );
        return n;
    }
    hit(name: string, x: number, y: number, w: number, h: number, fn: () => void) {
        const n = this.node(name, x, y, w, h);
        n.on(Node.EventType.TOUCH_END, () => {
            if (n.activeInHierarchy) {
                if (['Play', 'Settings', 'Back', 'Pause', 'Hint'].includes(name)) this.fx.sound('tap');
                if (name.startsWith('Swing')) this.fx.sound('clink');
                if (name === 'Undo') this.fx.sound('undo');
                fn();
            }
        });
        return n;
    }
    button(name: string, label: string, x: number, y: number, w = 330, h = 102, color = aqua, fn = () => {}) {
        const n = this.node(name, x, y, w, h);
        this.sprite('button', 375, 672, w, h, color === aqua ? '319F9C' : 'D59B72', n);
        this.sprite('button', 375, 663, w, h, color, n);
        this.sprite('button', 375, 661 - h * 0.25, w - 32, h * 0.32, 'FFFDEA', n, 44);
        this.text(label, 375, 658, Math.min(42, h * 0.39), ink, w - 38, n);
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => {
            n.setScale(1, 1, 1);
            if (n.activeInHierarchy) {
                if (name !== 'sound') this.fx.sound('tap');
                fn();
            }
        });
        return n;
    }
    // Short highlights made from the same reflective detail used on the beads.
    sparkle(x: number, y: number, radius: number, count: number) {
        for (let i = 0; i < count; i++) {
            const angle = ((i + 0.36) * Math.PI * 2) / count;
            const dx = Math.cos(angle) * radius,
                dy = Math.sin(angle) * radius;
            const light = this.node('Glint', x + dx * 0.55, y + dy * 0.55, 1, 1);
            const width = i % 2 ? 16 : 23;
            this.sprite('dot', 375, 667, width * 1.45, width * 0.33, 'FFF4A8', light);
            this.sprite('dot', 375, 667, width * 0.33, width * 1.6, 'FFFFFF', light);
            light.setScale(0.01, 0.01, 1);
            tween(light)
                .delay(i * 0.014)
                .to(0.095, { scale: new Vec3(1, 1, 1), angle: 17 })
                .by(
                    0.24,
                    { position: new Vec3(dx * 0.6, -dy * 0.6, 0), angle: 33, scale: new Vec3(-0.99, -0.99, 0) },
                    { easing: 'quadOut' },
                )
                .call(() => {
                    light.destroy();
                })
                .start();
        }
    }
    pulse(n: Node) {
        tween(n)
            .repeatForever(
                tween<Node>()
                    .to(0.38, { scale: new Vec3(1.11, 1.11, 1) })
                    .to(0.38, { scale: new Vec3(1, 1, 1) }),
            )
            .start();
    }
}
