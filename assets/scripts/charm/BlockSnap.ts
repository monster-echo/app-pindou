import { fits } from './Blocks';

// Distances are in cell pitches, measured from the piece's floating top-left anchor.
const capture = 0.82;
const release = 0.92;
const switchMargin = 0.14;

export function snapCell(grid: string, shape: number, col: number, row: number, previous: number) {
    if (col < -release || row < -release || col > 7 + release || row > 7 + release) return -1;
    let best = -1;
    let distance = capture;
    // With a radius under one pitch, at most four anchors can be in range.
    for (let y = Math.floor(row); y <= Math.ceil(row); y++) {
        if (y < 0 || y > 7) continue;
        for (let x = Math.floor(col); x <= Math.ceil(col); x++) {
            if (x < 0 || x > 7) continue;
            const at = y * 8 + x;
            const d = Math.hypot(col - x, row - y);
            if (d <= distance && fits(grid, shape, at)) {
                best = at;
                distance = d;
            }
        }
    }
    // Keep a preview stable through fingertip jitter, but yield to a deliberate move.
    if (previous !== best && fits(grid, shape, previous)) {
        const drift = Math.hypot(col - (previous % 8), row - Math.floor(previous / 8));
        if (drift <= release && (best === -1 || drift <= distance + switchMargin)) return previous;
    }
    return best;
}
