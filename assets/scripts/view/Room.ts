import { showcase } from './Showcase';
import { preferences } from './Preferences';
import { sys, Node, tween, Tween } from 'cc';
import { Table, ink, milk, aqua } from './Table';
import { Level } from '../charm/Rules';
import { charm } from './PatternView';
import { Profile } from '../charm/Progress';
import { Word, word } from './Words';

export class Room {
    constructor(
        private t: Table,
        private list: Level[],
        private p: Profile,
    ) {}
    private label(k: Word) {
        return word(k, this.p.lang);
    }
    private room() {
        const t = this.t;
        t.sprite('mint', 375, 667, 2600, 2600);
        t.sprite('topEdge', 375, -340, 750, 684);
        t.sprite('top', 375, 63, 750, 126.5);
        t.sprite('roof', 375, 291, 750, 332);
        t.sprite('diner', 375, 693, 545, 474);
        if (this.p.gold) t.sprite('ring', 375, 410, 111, 111, 'FFCF68');
        t.sprite('wallL', 54, 693, 109, 474);
        t.sprite('wallR', 696, 693, 109, 474);
        t.sprite('shelf', 375, 966, 750, 76);
        t.sprite('tile', 375, 1486, 750, 980);
        t.sprite('counter', 375, 996, 750, 18);
    }
    home(go: (i: number) => void, show: (page: string) => void) {
        const t = this.t,
            i = this.p.last;
        this.room();
        const l = this.list[i],
            dim = 429;
        const hinge = t.node('Hinge', 375, 453, 1, 1);
        const hero = charm(t, l, 375, 723, dim);
        hero.parent = hinge;
        hero.setPosition(0, -270);
        const top = l.art.findIndex((row) => row[Math.floor(row.length / 2)] !== '.');
        const endpoint =
            723 +
            (((top < 0 ? 0 : top) - (l.art.length - 1) / 2) * dim) / Math.max(l.art.length, l.art[0].length);
        const length = endpoint - 445;
        const count = Math.max(1, Math.round(length / 72));
        for (let n = 0; n < count; n++)
            t.sprite(
                'chain',
                375,
                667 + (length / count) * (n + 0.5),
                31,
                length / count + 1,
                this.p.gold ? 'FFDE93' : 'FFFFFF',
                hinge,
            );
        const swing = () => {
            Tween.stopAllByTarget(hinge);
            tween(hinge)
                .to(0.23, { angle: 8 }, { easing: 'sineOut' })
                .to(0.36, { angle: -6 }, { easing: 'sineInOut' })
                .to(0.28, { angle: 3 }, { easing: 'sineInOut' })
                .to(0.24, { angle: 0 })
                .start();
        };
        hinge.angle = -3.6;
        tween(hinge)
            .repeatForever(
                tween<Node>()
                    .to(1.72, { angle: 3.6 }, { easing: 'sineInOut' })
                    .to(1.72, { angle: -3.6 }, { easing: 'sineInOut' }),
            )
            .start();
        t.hit('Swing', 375, 722, 465, 388, swing);
        t.hit('Settings', 73, 75, 120, 125, () => show('settings'));
        const play = t.node('PlayFace', 375, 1080, 440, 155);
        t.sprite('coral', 375, 667, 440, 155, 'FFFFFF', play);
        t.text(
            this.p.drafts[i] ? this.label('resume') : this.label('play') + ' ' + (i + 1) + '  ▸',
            375,
            662,
            60,
            milk,
            340,
            play,
        );
        const start = t.hit('Play', 375, 1080, 426, 143, () => go(i));
        start.on(Node.EventType.TOUCH_START, () => play.setScale(0.956, 0.956, 1));
        start.on(Node.EventType.TOUCH_CANCEL, () => play.setScale(1, 1, 1));
        t.button('Album', this.label('album'), 201, 1237, 303, 116, aqua, () => show('album'));
        t.button('Levels', this.label('levels'), 549, 1237, 303, 116, aqua, () => show('levels'));
    }
    page(
        page: string,
        group: number,
        go: (i: number) => void,
        show: (p: string, g?: number) => void,
        change: () => void,
    ) {
        const t = this.t;
        if (this.list[0].blocks !== undefined && page !== 'display') {
            if (page === 'album' || page === 'levels')
                showcase(t, this.list, this.p, page === 'album', group, go, show);
            else preferences(t, this.p, page, show, change);
            return;
        }
        if (page === 'display') {
            this.room();
            t.sprite('rail', 375, 514, 546, 23);
            for (let i = 0; i < 5; i++) {
                const x = 166 + 104 * i,
                    len = i % 2 ? 182 : 76;
                const hinge = t.node('Hook', x, 514, 1, 1);
                t.sprite('ring', 375, 675, 50, 50, this.p.gold ? 'FFD173' : 'FFFFFF', hinge);
                t.sprite('chain', 375, 691 + len / 2, 18, len, 'FFFFFF', hinge);
                const art = charm(t, this.list[group * 5 + i], x, 560 + len, 118);
                art.parent = hinge;
                art.setPosition(0, -76 - len);
                const sway = () => {
                    Tween.stopAllByTarget(hinge);
                    tween(hinge)
                        .to(0.22, { angle: 13 }, { easing: 'sineOut' })
                        .to(0.33, { angle: -9 }, { easing: 'sineInOut' })
                        .to(0.27, { angle: 4 })
                        .to(0.3, { angle: 0 })
                        .start();
                };
                t.hit('Swing-' + i, x, 590 + len, 113, 130, sway);
                sway();
            }
            t.button('Return', this.label('album'), 375, 1081, 378, 122, 'FFA389', () =>
                show('album', group),
            );
            t.button('Home', this.label('home'), 375, 1230, 319, 109, aqua, () => show('home'));
            return;
        }
        t.sprite('mint', 375, 667, 2600, 2600);
        t.sprite('card', 375, 665, 738, 1270);
        t.sprite('circle', 104, 148, 90, 90);
        t.sprite('icon_back', 104, 148, 54, 54);
        t.hit('Back', 104, 148, 110, 110, () => show('home'));
        t.text(this.label(page as Word), 405, 148, 53, ink, 432);
        if (page === 'settings') {
            const toggle = (key: 'music' | 'sound' | 'symbols' | 'haptics', y: number) =>
                t.button(
                    key,
                    this.label(key) + '   ' + this.label(this.p[key] ? 'on' : 'off'),
                    375,
                    y,
                    515,
                    111,
                    this.p[key] ? aqua : 'F2DCBC',
                    () => {
                        this.p[key] = !this.p[key];
                        if (key === 'haptics') t.fx.impact();
                        if (key === 'sound') t.fx.sound('take');
                        change();
                    },
                );
            toggle('music', 316);
            toggle('sound', 455);
            toggle('symbols', 594);
            if (sys.isNative) toggle('haptics', 733);
            const languageY = sys.isNative ? 872 : 733;
            t.button(
                'Language',
                ['English', '简体中文', '日本語', '한국어'][this.p.lang],
                375,
                languageY,
                515,
                111,
                aqua,
                () => {
                    this.p.lang = (this.p.lang + 1) % 4;
                    change();
                },
            );
            if (this.p.completed >= 5)
                t.button(
                    'Clasp',
                    this.label(this.p.gold ? 'gold' : 'silver'),
                    375,
                    languageY + 139,
                    515,
                    111,
                    'FFD278',
                    () => {
                        this.p.gold = !this.p.gold;
                        change();
                    },
                );
            t.text('Pindou   /   NORTHEND GAMES', 375, 1150, 26);
            return;
        }
        const album = page === 'album';
        const pages = Math.ceil(this.list.length / 5),
            inGroup = Math.min(5, this.list.length - group * 5);
        const section = this.label(
            this.list[0].blocks !== undefined ? 'collection' : group === 3 ? 'garden' : 'diner',
        );
        if (album && this.p.completed >= (group + 1) * 5)
            t.button('Display', section + '   ›', 375, 254, 448, 84, aqua, () => show('display', group));
        else
            t.text(
                section +
                    '   ·   ' +
                    Math.min(inGroup, Math.max(0, this.p.completed - group * 5)) +
                    ' / ' +
                    inGroup,
                375,
                247,
                34,
            );
        for (let j = 0; j < inGroup; j++) {
            const id = group * 5 + j,
                x = j === 4 ? 375 : 218 + (j % 2) * 315,
                y = 413 + Math.floor(j / 2) * 264;
            const done = id < this.p.completed,
                locked = id > this.p.completed || (album && !done);
            t.sprite('card', x, y, 277, 259, locked ? 'E5DDCE' : done ? 'BEEEDC' : 'FFD584');
            if (!locked) {
                charm(t, this.list[id], x, y - 12, 149);
                if (done) t.sprite('ring', x, y - 88, 48, 48, this.p.gold ? 'FFD16F' : 'FFFFFF');
            } else t.text(album ? '?' : String(id + 1), x, y - 24, 64, '95887C', 150);
            t.text(
                locked
                    ? this.label('unlock') + ' ' + (album ? id + 1 : id)
                    : album
                      ? this.list[id].name
                      : (done ? '✓  ' : '') + String(id + 1),
                x,
                y + 84,
                29,
                ink,
                219,
            );
            let tile: Node;
            tile = t.hit('Tile-' + id, x, y, 250, 245, () => {
                if (!locked) {
                    t.fx.sound('tap');
                    go(id);
                } else {
                    t.fx.sound('error');
                    t.fx.impact();
                    tween(tile.parent!.children[tile.getSiblingIndex() - 1])
                        .by(0.06, { angle: 4 })
                        .by(0.12, { angle: -8 })
                        .by(0.06, { angle: 4 })
                        .start();
                }
            });
        }
        if (group) t.button('Prev', '‹', 159, 1160, 131, 96, aqua, () => show(page, group - 1));
        if (group + 1 < pages) t.button('More', '›', 591, 1160, 131, 96, aqua, () => show(page, group + 1));
        if (pages > 1) t.text(group + 1 + '  /  ' + pages, 375, 1160, 33);
    }
}
