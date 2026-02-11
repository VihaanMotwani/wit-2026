// Maps 52-step global path to [row, col] on a 15x15 grid.
// Each player has an offset into this loop.

const GLOBAL_PATH: [number, number][] = [
    // Red start -> right along row 6
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    // Up along col 6
    [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
    // Right along row 0
    [0, 7], [0, 8],
    // Down along col 8
    [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
    // Right along row 6
    [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
    // Down
    [7, 14], [8, 14],
    // Left along row 8
    [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
    // Down along col 8
    [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
    // Left along row 14
    [14, 7], [14, 6],
    // Up along col 6
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
    // Left along row 8
    [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    // Up
    [7, 0], [6, 0],
];

const CELL_PCT = 100 / 15;

// Returns CSS position placing token at the CENTER of the grid cell
export const getTokenPosition = (_color: string, pathIndex: number) => {
    // pathIndex is already a global position (0-51) set by the backend
    const [r, c] = GLOBAL_PATH[pathIndex % 52] ?? [7, 7];
    return {
        top: `${(r + 0.5) * CELL_PCT}%`,
        left: `${(c + 0.5) * CELL_PCT}%`,
    };
};
