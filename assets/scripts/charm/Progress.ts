import { Level } from './Rules';
import { Snapshot, Run } from './Run';
export interface Profile {
    completed: number;
    last: number;
    sound: boolean;
    music: boolean;
    haptics: boolean;
    symbols: boolean;
    lang: number;
    drafts: Record<number, Snapshot>;
    gold: boolean;
    cooldown?: number;
}
interface Store {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
}
const SAVE = 'pindou.charm.02';
export class Progress {
    profile: Profile = {
        completed: 0,
        last: 0,
        sound: true,
        music: true,
        haptics: true,
        symbols: false,
        lang: 0,
        drafts: {},
        gold: false,
    };
    warning = false;
    private key: string;
    private good = '';
    constructor(
        private levels: Level[],
        private storage: Store,
        lang = 0,
    ) {
        this.profile.lang = lang;
        this.key = levels[0]?.blocks !== undefined ? 'pindou.blocks.07' : SAVE;
        for (const name of [this.key, this.key + '.backup']) {
            try {
                const raw = storage.getItem(name);
                if (!raw) continue;
                const p = JSON.parse(raw) as Profile;
                if (
                    !Number.isInteger(p.completed) ||
                    p.completed < 0 ||
                    p.completed > levels.length ||
                    !Number.isInteger(p.last) ||
                    p.last < 0 ||
                    p.last >= levels.length ||
                    p.last > p.completed ||
                    ![0, 1, 2, 3].includes(p.lang) ||
                    ![p.sound, p.symbols, p.gold].every((v) => typeof v === 'boolean') ||
                    !p.drafts ||
                    typeof p.drafts !== 'object' ||
                    Array.isArray(p.drafts)
                )
                    throw Error('Invalid save');
                for (const id of Object.keys(p.drafts)) {
                    // Retired test layouts used different move indices. Keep earned slots.
                    const draft = p.drafts[+id] as Snapshot & { clasp?: boolean };
                    if (draft?.clasp === true) {
                        if (draft.extra) p.drafts[+id] = { turns: [], heat: [], peel: 0, extra: true };
                        else {
                            delete p.drafts[+id];
                            continue;
                        }
                    }
                    if (
                        +id > p.completed ||
                        !levels[+id] ||
                        !p.drafts[+id] ||
                        new Run(levels[+id], p.drafts[+id]).stage === 'done'
                    )
                        throw Error('Invalid draft');
                }
                if (typeof p.music !== 'boolean') p.music = p.sound;
                if (typeof p.haptics !== 'boolean') p.haptics = true;
                this.profile = p;
                this.good = raw;
                break;
            } catch {
                this.warning = true;
            }
        }
    }
    open(i: number) {
        if (!Number.isInteger(i) || !this.levels[i] || i > this.profile.completed) throw Error('Locked');
        this.profile.last = i;
        return new Run(this.levels[i], this.profile.drafts[i]);
    }
    record(i: number, run: Run) {
        const p = this.profile;
        if (i > p.completed || this.levels[i] !== run.level) throw Error('Wrong level');
        if (run.stage === 'done') {
            if (p.drafts[i] && p.cooldown) p.cooldown--;
            delete p.drafts[i];
            if (p.completed === i) {
                p.completed++;
                if (p.completed === 5) p.gold = true;
            }
            p.last = Math.min(p.completed, this.levels.length - 1);
        } else {
            p.drafts[i] = run.save();
            p.last = i;
        }
        this.flush();
    }
    flush() {
        try {
            const data = JSON.stringify(this.profile);
            if (this.good === data) return;
            if (this.good) this.storage.setItem(this.key + '.backup', this.good);
            this.storage.setItem(this.key, data);
            this.good = data;
        } catch {
            this.warning = true;
        }
    }
}
