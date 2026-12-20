
const fs = require("fs");
const path = require("path");

// Day 9: Peaceful Parlor

const SHAPES = "|-F7LJ";
const TIME = [2, 3, 5, 7, 11, 13];

// Directions: 0 = Up, 1 = Right, 2 = Down, 3 = Left
const LINKS = [
    0b0101, // |
    0b1010, // -
    0b0110, // F
    0b1100, // 7
    0b0011, // L
    0b1001  // J
];

const ALL = 0b111111;

const LINKING = [0, 1, 2, 3].map(d =>
    LINKS.reduce(
        (set, links, s) =>
            (links & (1 << d)) ? set | (1 << s) : set,
        0
    )
);

function isSingle(o) {
    return o !== 0 && (o & (o - 1)) === 0;
}

function shapeOf(o) {
    return 31 - Math.clz32(o);
}

// Parse input
function parse(input) {
    const rows = input
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);

    const h = rows.length;
    const w = rows[0].length;
    const n = h * w;

    const options = new Uint8Array(n);
    const near = new Int32Array(4 * n);

    let traces = 0;

    for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
            const i = r * w + c;
            const ch = rows[r][c];

            if (ch !== "#") traces++;

            options[i] =
                ch === "." ? ALL :
                ch === "#" ? 0 :
                1 << SHAPES.indexOf(ch);

            near[4 * i] = r > 0 ? i - w : -1;
            near[4 * i + 1] = c < w - 1 ? i + 1 : -1;
            near[4 * i + 2] = r < h - 1 ? i + w : -1;
            near[4 * i + 3] = c > 0 ? i - 1 : -1;
        }
    }

    return { w, traces, near, options };
}

// Create solver
function createSolver({ traces, near, options }) {
    const n = options.length;

    const queued = new Uint8Array(n);

    // Track connected chains
    const inChain = new Uint8Array(n);
    const other = new Int32Array(n);
    const size = new Int32Array(n);

    // Undo log
    const trail = [];
    let logging = false;

    const arrays = [options, inChain, other, size];

    function set(a, i, v) {
        if (logging) {
            trail.push(a, i, arrays[a][i]);
        }

        arrays[a][i] = v;
    }

    function undo(mark) {
        while (trail.length > mark) {
            const old = trail.pop();
            const i = trail.pop();
            arrays[trail.pop()][i] = old;
        }
    }

    // Constraint propagation
    function propagate(queue, fixed) {
        for (const i of queue) {
            queued[i] = 1;
        }

        while (queue.length) {
            const i = queue.pop();
            queued[i] = 0;

            let keep = options[i];

            for (let d = 0; d < 4; d++) {
                const j = near[4 * i + d];
                const there = j === -1 ? 0 : options[j];

                const back = LINKING[(d + 2) % 4];

                // Neighbor cannot connect back
                if ((there & back) === 0) {
                    keep &= ~LINKING[d];
                }
                // Neighbor must connect back
                else if ((there & ~back) === 0) {
                    keep &= LINKING[d];
                }
            }

            if (keep === options[i]) continue;

            if (keep === 0) {
                for (const j of queue) {
                    queued[j] = 0;
                }
                return false;
            }

            set(0, i, keep);

            if (isSingle(keep)) {
                fixed.push(i);
            }

            // Recheck neighboring tiles
            for (let d = 0; d < 4; d++) {
                const j = near[4 * i + d];

                if (
                    j !== -1 &&
                    options[j] &&
                    !queued[j]
                ) {
                    queue.push(j);
                    queued[j] = 1;
                }
            }
        }

        return true;
    }

    // Connect fixed tiles into chains
    function chain(t) {
        if (inChain[t]) return true;

        set(1, t, 1);
        set(2, t, t);
        set(3, t, 1);

        const links = LINKS[shapeOf(options[t])];

        for (let d = 0; d < 4; d++) {
            const j = near[4 * t + d];

            if (
                !(links & (1 << d)) ||
                !inChain[j]
            ) {
                continue;
            }

            const a = other[t];
            const b = other[j];
            const length = size[t] + size[j];

            // Check whether this connection closes a loop
            if (a === j) {
                if (size[t] < traces) {
                    return false;
                }

                continue;
            }

            // Merge chains
            set(2, a, b);
            set(2, b, a);

            set(3, a, length);
            set(3, b, length);
        }

        return true;
    }

    // Backtracking search for one complete loop
    function search(open) {
        logging = true;

        open = open.filter(i => !isSingle(options[i]));

        if (open.length === 0) {
            return true;
        }

        // Choose tile with fewest possible shapes
        let pick = open[0];

        for (let k = 0, fewest = 7;
             k < open.length && fewest > 2;
             k++) {

            let count = 0;

            for (
                let rest = options[open[k]];
                rest;
                rest &= rest - 1
            ) {
                count++;
            }

            if (count < fewest) {
                pick = open[k];
                fewest = count;
            }
        }

        const choices = options[pick];

        // Try each possible shape
        for (let s = 0; s < SHAPES.length; s++) {
            if (!(choices & (1 << s))) continue;

            const mark = trail.length;

            set(0, pick, 1 << s);

            const fixed = [pick];
            const queue = [pick];

            for (let d = 0; d < 4; d++) {
                const j = near[4 * pick + d];

                if (j !== -1) {
                    queue.push(j);
                }
            }

            if (
                propagate(queue, fixed) &&
                fixed.every(chain) &&
                search(open)
            ) {
                return true;
            }

            // Undo failed guess
            undo(mark);
        }

        return false;
    }

    return { propagate, chain, search };
}

// Repair board
function repair(board) {
    const { options } = board;
    const solver = createSolver(board);

    const all = [...options.keys()];

    if (!solver.propagate(all.slice(), [])) {
        throw new Error("No shape fits some tile");
    }

    // Save Part 1 state before backtracking
    const forced = options.slice();

    const fixed = all.filter(i => isSingle(options[i]));

    if (
        !fixed.every(solver.chain) ||
        !solver.search(all.filter(i => options[i]))
    ) {
        throw new Error("Traces cannot form a single loop");
    }

    return { forced, done: options };
}

// Calculate printing time
function printTime(w, options) {
    let total = 0;

    options.forEach((o, i) => {
        if (isSingle(o)) {
            total += TIME[shapeOf(o)] *
                (1 + Math.floor(i / w) + 1000 * (i % w));
        }
    });

    return total;
}

// Main solution
function solve(input) {
    const board = parse(input);

    const { forced, done } = repair(board);

    return {
        part1: printTime(board.w, forced),
        part2: printTime(board.w, done)
    };
}

// Read input
const input = fs.readFileSync(
    path.join(__dirname, "input.txt"),
    "utf8"
);

const result = solve(input);

console.log("Part 1:", result.part1);
console.log("Part 2:", result.part2);
