import { Blocks, BlockSave } from './Blocks';
import { tubeRoute } from './Tubes';
import { Board, Level, Move, start, moves, finished } from './Rules';
import { Solver } from './Solver';
export type Stage = 'play' | 'press' | 'peel' | 'done';
export interface Snapshot {
    blocks?: BlockSave;
    turns: number[];
    extra?: boolean;
    pending?: string;
    heat: number[];
    peel: number;
}
export class Run {
    blocks?: Blocks;
    part = 0;
    board: Board;
    history: { part: number; board: Board; choice: number }[] = [];
    heat = new Set<number>();
    peel = 0;
    private extra = false;
    pending?: string;
    private solvers: Solver[];
    constructor(
        public level: Level,
        saved?: Snapshot,
    ) {
        if (level.blocks !== undefined) {
            if (saved && (!saved.blocks || saved.extra)) throw Error('Invalid puzzle save');
            this.blocks = new Blocks(
                level.blocks,
                level.art.join('').replace(/\./g, '').length,
                saved?.blocks,
            );
            if (saved?.pending && (this.blocks.state.revived || !this.blocks.stuck))
                throw Error('Invalid revive');
            this.board = { held: '', lanes: [], paths: [] };
        } else this.board = start(level.rounds[0]);
        this.extra = saved?.extra === true;
        this.pending = saved?.pending;
        if (this.pending && (!/^[a-z0-9-]{8,64}$/.test(this.pending) || this.extra))
            throw Error('Invalid request');
        this.solvers = level.rounds.map((r) => new Solver(this.capacity(r.slots)));
        if (saved) {
            if (
                (this.blocks && saved.turns?.length) ||
                !Array.isArray(saved.turns) ||
                (!this.board.tubes && saved.turns.length > 24)
            )
                throw Error('Invalid turn log');
            for (const choice of saved.turns) this.commit(choice);
            if (
                !Array.isArray(saved.heat) ||
                saved.heat.some((v) => !Number.isInteger(v) || v < 0 || v >= 16) ||
                (saved.heat.length && (this.blocks ? !this.blocks.complete : !finished(this.board))) ||
                !(saved.peel >= 0 && saved.peel <= 1)
            )
                throw Error('Invalid press');
            this.heat = new Set(saved.heat);
            if (saved.peel && this.heat.size < 16) throw Error('Early peel');
            this.peel = saved.peel;
        }
    }
    get stage(): Stage {
        return (this.blocks ? !this.blocks.complete : !finished(this.board))
            ? 'play'
            : this.heat.size < 16
              ? 'press'
              : this.peel < 1
                ? 'peel'
                : 'done';
    }
    get round() {
        return this.level.rounds[this.part];
    }
    private capacity(base: number) {
        return base === 2 && this.extra ? 3 : base;
    }
    get slots() {
        return this.capacity(this.round.slots);
    }
    get actions() {
        return moves(this.board, this.slots);
    }
    get advice() {
        if (this.board.tubes) {
            const path = tubeRoute(this.board);
            return { best: path?.[0] || null, cost: path ? path.length : Infinity };
        }
        return this.solvers[this.part].evaluate(this.board);
    }
    canRescue() {
        if (this.blocks) return !this.blocks.state.revived && this.blocks.stuck;
        return (
            this.stage === 'play' &&
            this.slots === 2 &&
            !this.actions.length &&
            this.board.held.length === 2 &&
            !!new Solver(3).route(this.board)
        );
    }
    beginRescue(levelIndex: number, request: string) {
        if (
            !/^[a-z0-9-]{8,64}$/.test(request) ||
            (this.blocks ? this.blocks.index !== levelIndex : levelIndex < 5) ||
            this.pending ||
            !this.canRescue()
        )
            return false;
        this.pending = request;
        return true;
    }
    settleRescue(request: string, earned: boolean) {
        if (!request || request !== this.pending) return false;
        this.pending = undefined;
        if (!earned || !this.canRescue()) return false;
        if (this.blocks) return this.blocks.revive();
        this.extra = true;
        this.solvers = this.level.rounds.map((r) => new Solver(this.capacity(r.slots)));
        return true;
    }
    save(): Snapshot {
        return {
            ...(this.blocks
                ? { blocks: { ...this.blocks.state, hand: this.blocks.state.hand.slice() } }
                : {}),
            ...(this.extra ? { extra: true } : {}),
            ...(this.pending ? { pending: this.pending } : {}),
            turns: this.history.map((t) => t.choice),
            heat: Array.from(this.heat),
            peel: this.peel,
        };
    }
    commit(choice: number): Move {
        const action = this.actions[choice];
        if (!Number.isInteger(choice) || !action || this.stage !== 'play') throw Error('Illegal turn');
        this.history.push({ part: this.part, board: this.board, choice });
        this.board = action.next;
        if (finished(this.board) && this.part + 1 < this.level.rounds.length)
            this.board = start(this.level.rounds[++this.part]);
        return action;
    }
    undo() {
        if (!this.history.length || this.stage === 'done') return;
        const prev = this.history.pop()!;
        this.part = prev.part;
        this.board = prev.board;
        this.heat.clear();
        this.peel = 0;
    }
    recover() {
        while (this.history.length && !isFinite(this.advice.cost)) this.undo();
    }
    retryPart() {
        if (this.blocks) {
            this.blocks = new Blocks(this.blocks.index, this.blocks.goal);
            this.pending = undefined;
            this.heat.clear();
            this.peel = 0;
            return;
        }
        if (this.stage === 'done') return;
        while (this.history.length && this.history[this.history.length - 1].part === this.part) this.undo();
    }
}
