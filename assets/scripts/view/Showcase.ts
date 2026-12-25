import { tween, Label, Tween } from 'cc';
import { Level } from '../charm/Rules';
import { Profile } from '../charm/Progress';
import { Table, ink } from './Table';
import { word } from './Words';
import { titleOf, chapterOf } from './BookWords';

export function pageHeader(t: Table, title: string, back: () => void) {
    t.sprite('bbDesk', 375, 667, 2600, 2600);
    t.sprite('circle', 71, 74, 82, 82);
    t.sprite('icon_back', 71, 74, 48, 48);
    t.hit('Back', 71, 74, 118, 118, back);
    t.text(title, 375, 72, 53, ink, 488);
}
export function showcase(
    t: Table,
    list: Level[],
    p: Profile,
    album: boolean,
    group: number,
    go: (i: number) => void,
    show: (page: string, group?: number) => void,
) {
    const page = album ? 'album' : 'levels',
        done = Math.max(0, Math.min(5, p.completed - group * 5));
    pageHeader(t, word(page, p.lang), () => show('home'));
    t.text(
        chapterOf(group, p.lang) + '    ' + done + '/5' + (album && done === 5 ? '   ›' : ''),
        375,
        150,
        34,
    );
    if (album && done === 5) t.hit('Display', 375, 150, 450, 80, () => show('display', group));
    t.sprite('cabinet', 375, 709, 667, 1035);
    t.sprite('valance', 375, 268, 649, 92);
    for (let j = 0; j < 5; j++) {
        const i = group * 5 + j,
            l = list[i];
        if (!l) break;
        const x = j === 4 ? 375 : j % 2 ? 515 : 235,
            y = [353, 650, 949][Math.floor(j / 2)];
        const won = i < p.completed,
            locked = i > p.completed || (album && !won);
        const n = t.node('Peg' + i, x, y, 1, 1);
        const top = l.art.findIndex((s) => s.replace(/\./g, '').length > 0);
        const size = j === 4 ? 166 : 194;
        t.sprite('peg', 375, 667, 59, 74, p.gold ? 'FFEFAB' : 'FFFFFF', n);
        const cy = 667 + 29 + size * (0.5 - top / 40);
        t.sprite('sil' + i, 377, cy + 5, size + 3, size + 3, '65340E', n, 65);
        t.sprite(
            (locked ? 'sil' : 'work') + i,
            375,
            cy,
            size,
            size,
            locked ? 'BF905D' : 'FFFFFF',
            n,
            locked ? 235 : 255,
        );
        if (locked) t.sprite('bolt', 375, cy, 39, 49, 'FFFFFF', n);
        else if (!won) t.pulse(t.sprite('dot', 375, cy + size * 0.47, 18, 18, 'E75337', n));
        const name = album
            ? titleOf(i, p.lang, l.name)
            : word('level', p.lang) + ' ' + (i + 1) + (p.lang === 1 ? ' 关' : '');
        const label = t.text(name, x, y + (j === 4 ? 212 : 237), 29, ink, 259);
        const sway = (v: number) => {
            Tween.stopAllByTarget(n);
            n.angle = 0;
            tween(n)
                .to(0.11, { angle: v })
                .to(0.2, { angle: -v * 0.6 })
                .to(0.16, { angle: 0 })
                .start();
        };
        if (won) sway(3);
        t.hit('Tile-' + i, x, y + 110, 262, 277, () => {
            if (locked) {
                t.fx.sound('error');
                t.fx.impact();
                sway(8);
                const text = label.getComponent(Label);
                if (text) {
                    text.string = word('unlock', p.lang) + ' ' + (album ? i + 1 : i);
                    Tween.stopAllByTarget(label);
                    tween(label)
                        .delay(1.3)
                        .call(() => {
                            if (label.activeInHierarchy) text.string = name;
                        })
                        .start();
                }
            } else if (album) {
                t.fx.sound('clasp');
                sway(14);
                t.sparkle(x, y + 96, 123, 7);
            } else {
                t.fx.sound('tap');
                go(i);
            }
        });
    }
    const total = Math.ceil(list.length / 5);
    t.text(group + 1 + ' / ' + total, 375, 1282, 34);
    for (const d of [-1, 1]) {
        const active = group + d >= 0 && group + d < total;
        t.sprite(
            'icon_back',
            375 + 98 * d,
            1282,
            48,
            48,
            active ? '318E80' : 'C2A382',
            t.root,
            active ? 255 : 95,
        ).setScale(-d, 1, 1);
        if (active)
            t.hit('Page' + d, 375 + 98 * d, 1282, 99, 99, () => {
                t.fx.sound('tap');
                show(page, group + d);
            });
    }
}
