import { AudioClip, AudioSource, native, Node, resources, sys } from 'cc';
import { Profile } from '../charm/Progress';

const levels = {
    combo2: 0.4,
    combo3: 0.46,
    clasp: 0.54,
    stuck: 0.61,
    revive: 0.68,
    tap: 0.38,
    take: 0.31,
    land1: 0.56,
    land2: 0.56,
    land3: 0.54,
    clink: 0.39,
    scatter: 0.53,
    undo: 0.35,
    steam: 0.19,
    peel: 0.31,
    spark: 0.25,
    error: 0.43,
};
export type Cue = keyof typeof levels;

// Keep audio outside the redrawable table. Music resumes at its current position.
export class Feedback {
    private players = new Map<string, AudioSource>();
    private ready = false;
    private background = false;
    private ad = false;
    private lastImpact = 0;
    private lastSound = new Map<string, number>();
    constructor(
        private parent: Node,
        private profile: Profile,
    ) {
        for (const id of [...Object.keys(levels), 'atelier']) {
            const child = new Node(id);
            child.parent = parent;
            const player = child.addComponent(AudioSource);
            player.playOnAwake = false;
            player.loop = id === 'atelier';
            player.volume = player.loop ? 0.31 : levels[id as Cue];
            resources.load('audio/' + id, AudioClip, (err, clip) => {
                if (!child.isValid) return;
                if (err) {
                    console.warn('Audio unavailable', id);
                    return;
                }
                player.clip = clip;
                this.players.set(id, player);
                if (id === 'atelier') this.sync();
            });
        }
        parent.on(Node.EventType.TOUCH_START, this.unlock, this, true);
    }
    private unlock() {
        this.ready = true;
        this.sync();
    }
    hide(value: boolean) {
        this.background = value;
        this.sync();
    }
    mute(value: boolean) {
        this.ad = value;
        this.sync();
    }
    sync() {
        const active = this.ready && !this.ad && !this.background;
        for (const [id, p] of this.players) {
            if (id === 'atelier') {
                if (active && this.profile.music) {
                    if (!p.playing) p.play();
                } else if (p.playing) p.pause();
            } else if (!active || !this.profile.sound) p.stop();
        }
    }
    sound(id: Cue) {
        if (this.ad || this.background || !this.profile.sound) return;
        const now = Date.now(),
            player = this.players.get(id);
        if (!player || now - (this.lastSound.get(id) || 0) < (id === 'steam' ? 900 : 47)) return;
        this.lastSound.set(id, now);
        if (player.playing) player.stop();
        player.play();
    }
    impact(strong = false) {
        if (!sys.isNative || this.ad || this.background || !this.profile.haptics) return;
        const now = Date.now();
        if (now - this.lastImpact < 85) return;
        this.lastImpact = now;
        try {
            const kind = strong ? 'finish' : 'tick';
            if (sys.os === sys.OS.ANDROID)
                native.reflection.callStaticMethod(
                    'com/cocos/game/AppActivity',
                    'impact',
                    '(Ljava/lang/String;)V',
                    kind,
                );
            else if (sys.os === sys.OS.IOS)
                native.reflection.callStaticMethod('AppDelegate', 'impact:', kind);
        } catch {
            /* Optional on devices without a feedback engine. */
        }
    }
}
