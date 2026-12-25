import levels from '../../assets/resources/levels/levels.json';
import { check, start, moves, finished, colors, Level, Board, Move } from '../../assets/scripts/charm/Rules';
import { Solver } from '../../assets/scripts/charm/Solver';
import { pattern } from '../../assets/scripts/charm/Pattern';
const el = (id: string) => document.getElementById(id)! as HTMLInputElement;
const canvas = document.querySelector('canvas')!,
    ctx = canvas.getContext('2d')!;
let data: Level[] = levels,
    index = 0,
    part = 0,
    brush = '金',
    history: string[] = [],
    stack: Board[] = [],
    solver: Solver;
const current = () => data[index],
    round = () => current().rounds[part];
function remember() {
    history.push(JSON.stringify({ data, index, part }));
    if (history.length > 50) history.shift();
}
function checkAll(d: Level[]) {
    if (d.length !== 20) throw Error('需包含 20 关');
    d.forEach((l, i) => {
        if (!l.name || l.rounds.length !== (i < 10 ? 1 : 2)) throw Error('关卡格式有误 ' + (i + 1));
        l.rounds.forEach((r) => {
            check(r);
            if (!new Solver(r.slots).route(start(r))) throw Error('无解 ' + l.name);
        });
        pattern(l);
    });
}
function render() {
    const list = (name: string, items: string[], selected: number) => {
        el(name).replaceChildren(...items.map((v, i) => new Option(v, String(i), false, i === selected)));
    };
    list(
        'level',
        data.map((l, i) => i + 1 + ' · ' + l.name),
        index,
    );
    list(
        'round',
        current().rounds.map((_, i) => '阶段 ' + (i + 1)),
        part,
    );
    const fields = el('config');
    fields.replaceChildren();
    function input(title: string, value: string, change: (v: string) => void, wide = false) {
        const label = document.createElement('label'),
            box = document.createElement('input');
        label.textContent = title;
        if (wide) label.className = 'wide';
        box.value = value;
        box.onfocus = remember;
        box.oninput = () => {
            change(box.value.trim());
            validate();
        };
        label.append(box);
        fields.append(label);
    }
    input('作品名', current().name, (v) => (current().name = v), true);
    round().lanes.forEach((s, i) => input('供豆 ' + 'ABC'[i], s, (v) => (round().lanes[i] = v)));
    input('左区', round().paths[0], (s) => (round().paths[0] = s));
    input('右区', round().paths[1] || '', (s) => (round().paths = s ? [round().paths[0], s] : [round().paths[0]]));
    input('暂存格数', String(round().slots), (s) => (round().slots = Number(s)));
    paint();
    validate();
}
function paint() {
    const rows = current().art,
        w = 720 / rows[0].length,
        h = 720 / rows.length;
    ctx.fillStyle = '#f7eedb';
    ctx.fillRect(0, 0, 720, 720);
    rows.forEach((row, y) =>
        [...row].forEach((c, x) => {
            ctx.beginPath();
            ctx.arc(w * (x + 0.5), h * (y + 0.5), Math.min(w, h) * (c === '.' ? 0.07 : 0.37), 0, Math.PI * 2);
            ctx.strokeStyle = c === '.' ? '#d9cbb6' : '#' + colors[c];
            ctx.lineWidth = Math.min(w, h) * (c === '.' ? 0.065 : 0.24);
            ctx.stroke();
        }),
    );
}
function label(m: Move) {
    return 'ABC'[m.lane] + ' ' + m.drops.map((d) => d.color + (d.to < 0 ? '存' : d.to ? '右' : '左')).join(' → ');
}
function play(m: Move) {
    stack.push(m.next);
    sim();
}
function sim() {
    const b = stack.at(-1)!,
        box = el('sim');
    box.replaceChildren();
    const p = document.createElement('p');
    const route = solver.route(b);
    p.textContent =
        '目标 ' +
        b.paths.map((s) => s || '✓').join(' / ') +
        '　暂存 ' +
        (b.held || '空') +
        '　' +
        (finished(b) ? '完成' : route ? '可解' : '请撤回');
    box.append(p);
    const lanes = document.createElement('p');
    lanes.textContent = b.lanes.map((s, i) => 'ABC'[i] + ' ' + (s || '–')).join('　');
    box.append(lanes);
    for (const m of moves(b, round().slots)) {
        const btn = document.createElement('button');
        btn.textContent = label(m);
        btn.onclick = () => play(m);
        box.append(btn);
    }
    el('back').disabled = stack.length <= 1;
    el('solve').disabled = !route?.length;
    el('solve').onclick = () => {
        if (route?.length) play(route[0]);
    };
    el('route').textContent = route?.map(label).join('　·　') || '—';
}
function validate() {
    const report = el('report');
    report.className = '';
    try {
        const r = round();
        check(r);
        pattern(current());
        solver = new Solver(r.slots);
        const b = start(r),
            answer = solver.evaluate(b),
            s = solver.stats();
        if (!isFinite(answer.cost)) throw Error('该局无解');
        report.textContent =
            '可解　' +
            s.states +
            ' 个局面，' +
            s.forks +
            ' 处有多条可行分支，' +
            s.blocked +
            ' 处卡死，' +
            s.doomed +
            ' 处仍可动但无解。最少暂存 ' +
            answer.cost +
            ' 次，最大连锁 ' +
            answer.chain +
            ' 束。';
        stack = [b];
        sim();
    } catch (e) {
        report.className = 'bad';
        report.textContent = String(e);
        el('sim').replaceChildren();
        el('route').textContent = '—';
        el('solve').disabled = el('back').disabled = true;
        stack = [];
    }
}
for (const c of [...Object.keys(colors), '.']) {
    const btn = document.createElement('button');
    btn.textContent = c === '.' ? '空' : c;
    btn.style.background = c === '.' ? '#eee' : '#' + colors[c];
    if ('棕黑蓝紫红'.includes(c)) btn.style.color = '#fff';
    btn.onclick = () => {
        brush = c;
        el('color').textContent = '画笔　' + btn.textContent;
        document.querySelector('.active')?.classList.remove('active');
        btn.className = 'active';
    };
    el('palette').append(btn);
    if (c === brush) btn.click();
}
function stroke(e: PointerEvent) {
    const bounds = canvas.getBoundingClientRect(),
        rows = current().art;
    const x = Math.floor(((e.clientX - bounds.left - 10) / (bounds.width - 20)) * rows[0].length),
        y = Math.floor(((e.clientY - bounds.top - 10) / (bounds.height - 20)) * rows.length);
    if (!rows[y]?.[x]) return;
    rows[y] = rows[y].slice(0, x) + brush + rows[y].slice(x + 1);
    paint();
    validate();
}
canvas.onpointerdown = (e) => {
    remember();
    canvas.setPointerCapture(e.pointerId);
    stroke(e);
};
canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) stroke(e);
};
el('level').onchange = () => {
    index = +el('level').value;
    part = 0;
    render();
};
el('round').onchange = () => {
    part = +el('round').value;
    render();
};
el('undo').onclick = () => {
    if (history.length) {
        ({ data, index, part } = JSON.parse(history.pop()!));
        render();
    }
};
el('restart').onclick = validate;
el('back').onclick = () => {
    if (stack.length > 1) {
        stack.pop();
        sim();
    }
};
el('load').onclick = () => el('file').click();
el('file').onchange = async () => {
    try {
        const d = JSON.parse(await el('file').files![0].text());
        checkAll(d);
        remember();
        data = d;
        index = part = 0;
        render();
    } catch (e) {
        alert(String(e));
    }
};
el('save').onclick = () => {
    try {
        checkAll(data);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(
            new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }),
        );
        a.download = 'levels.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {
        alert(String(e));
    }
};
render();
