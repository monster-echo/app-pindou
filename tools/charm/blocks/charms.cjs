// Sample the approved shelf of fuse beads into connected, playable 40x40 patterns.
const sharp = require('sharp');
const specs = [
    ['Snow Cone Penguin', 39, 99, 182, 236],
    ['Teacup Octopus', 212, 99, 360, 235],
    ['Coral Clownfish', 375, 110, 529, 237],
    ['Flower Turtle', 32, 294, 190, 405],
    ['Coastal Light', 209, 278, 358, 416],
    ['Berry Pup', 388, 273, 514, 416],
    ['Leaf Frog', 44, 450, 181, 594],
    ['Mushroom Hedgehog', 211, 456, 348, 595],
    ['Carrot Racer', 372, 456, 538, 594],
    ['Maple Fox', 33, 632, 189, 771],
    ['Moon Kitten', 207, 630, 360, 772],
    ['Space Bear', 392, 631, 514, 771],
    ['Ringed Planet', 33, 827, 193, 928],
    ['Blue Rocket', 214, 808, 352, 955],
    ['Wizard Owl', 384, 801, 514, 952],
];
const tones = {
    K: [46, 33, 39],
    D: [130, 73, 48],
    G: [233, 176, 73],
    Y: [252, 210, 68],
    C: [232, 198, 156],
    O: [237, 119, 34],
    R: [213, 56, 64],
    P: [249, 137, 158],
    W: [242, 238, 226],
    T: [102, 199, 165],
    L: [133, 186, 61],
    F: [53, 111, 69],
    B: [66, 139, 213],
    N: [50, 73, 128],
    A: [153, 207, 239],
    V: [137, 78, 172],
    I: [208, 159, 229],
};
const diff = (a, b) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0);
function pattern(data, size) {
    const art = Array(1600).fill('.'),
        key = Object.keys(tones);
    for (let i = 0; i < 1600; i++) {
        const [r, g, b] = data.subarray(i * 3, i * 3 + 3);
        if (r > 224 && g > 211 && b > 181 && r >= g && r - b >= 12 && r - b < 46 && g - b < 32) continue;
        let c = [r, g, b];
        if (Math.max(...c) - Math.min(...c) > 28) c = c.map((x) => x * 1.08);
        art[i] = key.reduce((a, k) => (diff(c, tones[a]) < diff(c, tones[k]) ? a : k));
    }
    // Remove disconnected bits of the photographic backdrop. Bridge diagonal seams.
    const groups = () => {
        const seen = new Set(),
            out = [];
        for (let i = 0; i < 1600; i++)
            if (!seen.has(i) && art[i] !== '.') {
                const q = [i];
                seen.add(i);
                for (const n of q)
                    for (const j of [n - 40, n + 40, n - 1, n + 1])
                        if (art[j] && art[j] !== '.' && !seen.has(j) && Math.abs((n % 40) - (j % 40)) < 2) {
                            q.push(j);
                            seen.add(j);
                        }
                out.push(q);
            }
        return out.sort((a, b) => b.length - a.length);
    };
    const [main, ...bits] = groups();
    for (const part of bits) {
        let d = 100,
            start,
            end;
        for (const a of part)
            for (const b of main) {
                const t = Math.abs((a % 40) - (b % 40)) + Math.abs(Math.floor(a / 40) - Math.floor(b / 40));
                if (t < d) {
                    d = t;
                    start = a;
                    end = b;
                }
            }
        if (d > 4 || part.length < 3) {
            for (const n of part) art[n] = '.';
            continue;
        }
        for (let n = start; n !== end; ) {
            n += n % 40 !== end % 40 ? Math.sign((end % 40) - (n % 40)) : Math.sign(end - n) * 40;
            if (art[n] === '.') art[n] = art[start];
        }
    }
    if (groups().length !== 1 || main.length < 200) throw Error('disjoint bead pattern ' + size);
    // Merge rare transition shades into their closest prominent color.
    const ranked = key.map((k) => [k, art.filter((c) => c === k).length]).sort((a, b) => b[1] - a[1]);
    const keep = ranked
        .filter(([, n]) => n >= 12)
        .slice(0, 9)
        .map(([k]) => k);
    const nearest = (c) =>
        keep.reduce((a, k) => (diff(tones[c], tones[a]) < diff(tones[c], tones[k]) ? a : k));
    return art
        .map((c) => (c === '.' ? c : nearest(c)))
        .join('')
        .match(/.{40}/g);
}
module.exports = async () => {
    const out = [];
    for (const [name, x, y, r, b] of specs) {
        const dim = (n) => Math.round(n * 2.72),
            w = r - x,
            h = b - y;
        const data = await sharp('docs/BeadBlocks-v2/charms.jpg')
            .extract({ left: dim(x), top: dim(y), width: dim(w), height: dim(h) })
            .resize(40, 40, { fit: 'contain', background: '#f6efdb' })
            .removeAlpha()
            .raw()
            .toBuffer();
        out.push({ name, art: pattern(data, name) });
    }
    return out;
};
