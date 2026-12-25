import type { Board, Move, Round } from './Rules';

export const depth = 4;
export function validateTubes(round: Round) {
    const all = round.lanes.join('');
    if (
        !all ||
        round.slots ||
        round.paths.length ||
        round.lanes.length !== 4 ||
        round.lanes.some((s) => s.length > depth || (s.length === depth && new Set(s).size === 1)) ||
        Array.from(new Set(all)).some((c) => all.split(c).length !== depth + 1)
    ) {
        throw Error('Each tube puzzle needs four beads of each color and four open tubes');
    }
}

// Strings run from the base to the mouth. One tap transfers only the exposed run.
export function pours(board: Board): Move[] {
    const result: Move[] = [];
    board.lanes.forEach((source, lane) => {
        if (!source) return;
        const color = source[source.length - 1];
        let exposed = 1;
        while (source[source.length - 1 - exposed] === color) exposed++;
        board.lanes.forEach((target, to) => {
            if (lane === to || target.length >= depth || (target && !target.endsWith(color))) return;
            const amount = Math.min(exposed, depth - target.length);
            const lanes = board.lanes.slice();
            lanes[lane] = source.slice(0, -amount);
            lanes[to] += color.repeat(amount);
            const clear = lanes[to] === color.repeat(depth);
            if (clear) lanes[to] = '';
            result.push({
                lane,
                drops: Array.from({ length: amount }, () => ({ from: lane, to, color })),
                next: { ...board, lanes },
            });
        });
    });
    return result;
}

// Unlike the old queue, moving between tubes can revisit a position.
export function tubeRoute(board: Board): Move[] | null {
    const key = (b: Board) => b.lanes.slice().sort().join('/');
    const visited = new Set([key(board)]);
    const queue = [{ board, path: [] as Move[] }];
    for (let i = 0; i < queue.length; i++) {
        const state = queue[i];
        if (!state.board.lanes.some(Boolean)) return state.path;
        for (const action of pours(state.board)) {
            const id = key(action.next);
            if (visited.has(id)) continue;
            visited.add(id);
            queue.push({ board: action.next, path: [...state.path, action] });
        }
    }
    return null;
}
