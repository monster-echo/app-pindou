import { Label, sys, UITransform } from 'cc';
import { RewardVideo } from './RewardVideo';
import { Profile } from '../charm/Progress';
import { Table, ink } from './Table';
import { book } from './BookWords';
import { word } from './Words';
import { pageHeader } from './Showcase';
const address = 'rwecho@live.com';
const write = () => sys.openURL('mailto:' + address + '?subject=Pindou%20feedback');
export function preferences(
    t: Table,
    p: Profile,
    page: string,
    show: (page: string) => void,
    change: () => void,
) {
    const lang = p.lang,
        back = () => show('settings');
    if (page === 'terms' || page === 'privacy' || page === 'feedback') {
        pageHeader(t, book[page][lang], back);
        t.sprite('porcelain', 375, 655, 678, 994);
        const body =
            page === 'feedback'
                ? book.contact[lang]
                : book[page === 'terms' ? 'termsBody' : 'privacyBody'][lang];
        t.text('Pindou    /    NORTHEND GAMES', 375, 256, 30, ink, 550);
        const text = t.text(body, 375, 634, 31, ink, 546);
        text.getComponent(UITransform)!.setContentSize(546, 642);
        const l = text.getComponent(Label)!;
        l.horizontalAlign = Label.HorizontalAlign.LEFT;
        l.verticalAlign = Label.VerticalAlign.TOP;
        l.enableWrapText = true;
        l.lineHeight = 45;
        const suffix = ['', '-zh-Hans', '-ja', '-ko'][lang] || '';
        const url = 'https://auth.zhongbei.tech/legal/pindou/' + (page === 'feedback' ? 'support' : page) + suffix;
        const video = new RewardVideo();
        const options = page === 'privacy' && video.needsOptions();
        const label = options ? book.options[lang] : address;
        t.text(label, 375, 1030, 34, '247E71');
        t.hit(options ? 'PrivacyOptions' : 'Email', 375, 1030, 510, 90, options ? () => video.options() : write);
        if (page === 'feedback') {
            t.text(book.support[lang], 375, 900, 32, '247E71');
            t.hit('Support', 375, 900, 510, 90, () => sys.openURL(url));
            t.button('Contact', book.write[lang], 375, 1240, 400, 102, '73D9BB', write);
        } else {
            t.button('ReadOnline', book.full[lang], 375, 1240, 480, 102, '73D9BB', () => sys.openURL(url));
        }
        return;
    }
    pageHeader(t, word('settings', lang), () => show('home'));
    t.sprite('bbCloth', 43, 198, 86, 172);
    t.sprite('porcelain', 375, 551, 665, 615);
    t.sprite('bbEye', 613, 75, 35, 35);
    t.sprite('work0', 609, 180, 218, 218);
    const setting = (key: string, y: number, title: string, action: () => void, value?: boolean) => {
        t.sprite('ico' + key, 126, y, 64, 64);
        const n = t.text(title, 325, y, 36, ink, 290);
        n.getComponent(Label)!.horizontalAlign = Label.HorizontalAlign.LEFT;
        if (value !== undefined) t.sprite(value ? 'switchOn' : 'switchOff', 600, y, 114, 66);
        else t.text('›', 644, y - 3, 50, 'AD8967', 52);
        t.hit(key, 375, y, 584, 98, () => {
            if (key !== 'sound') t.fx.sound('tap');
            action();
        });
    };
    const options = ['music', 'sound', 'haptics', 'symbols'] as const;
    const visible = options.filter((k) => k !== 'haptics' || sys.isNative);
    const spacing = 548 / (visible.length + 1);
    visible.forEach((k, i) => {
        const y = 277 + (i + 0.5) * spacing;
        setting(
            k,
            y,
            word(k, lang),
            () => {
                p[k] = !p[k];
                change();
                if (k === 'sound') t.fx.sound('take');
                if (k === 'haptics') t.fx.impact();
            },
            p[k],
        );
        t.sprite('hairline', 375, y + spacing / 2, 555, 4);
    });
    const y = 825 - spacing / 2;
    setting('language', y, book.language[lang], () => {
        p.lang = (lang + 1) % 4;
        change();
    });
    t.text(['English', '简体中文', '日本語', '한국어'][lang], 537, y, 32, '8A6048', 170);
    const store = sys.isNative && (sys.os === sys.OS.IOS || sys.os === sys.OS.ANDROID);
    const rows = 1 + Number(store) + Number(p.completed >= 5);
    t.sprite('ivory', 375, 1032, 665, rows * 100 + 55);
    let row = 1032 - (rows - 1) * 50;
    setting('feedback', row, book.feedback[lang], () => show('feedback'));
    if (store) {
        t.sprite('hairline', 375, row + 50, 555, 4);
        setting('rating', (row += 100), book.rating[lang], () =>
            sys.openURL(
                sys.os === sys.OS.IOS
                    ? 'https://apps.apple.com/app/id6828691501?action=write-review'
                    : 'https://play.google.com/store/apps/details?id=tech.zhongbei.pindou',
            ),
        );
    }
    if (p.completed >= 5) {
        t.sprite('hairline', 375, row + 50, 555, 4);
        t.sprite('ring', 126, row + 100, 52, 52, p.gold ? 'FFDA75' : 'FFFFFF');
        t
            .text(word(p.gold ? 'gold' : 'silver', lang), 318, row + 100, 35, ink, 280)
            .getComponent(Label)!.horizontalAlign = Label.HorizontalAlign.LEFT;
        t.sprite(p.gold ? 'switchOn' : 'switchOff', 600, row + 100, 114, 66);
        t.hit('Clasp', 375, row + 100, 584, 96, () => {
            p.gold = !p.gold;
            t.fx.sound('clasp');
            change();
        });
    }
    t.text('|', 375, 1263, 27, 'B39971', 24);
    for (const k of ['privacy', 'terms'] as const) {
        const x = k === 'privacy' ? 218 : 532;
        t.text(book[k][lang], x, 1263, 30, '754A34', 280);
        t.hit(k, x, 1263, 287, 102, () => {
            t.fx.sound('tap');
            show(k);
        });
    }
}
