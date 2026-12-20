
const fs = require("fs");
const path = require("path");

// Advent of Code 2026 - Day 12
// Unfathomable Workshop

const NORTH = 0;
const EAST = 1;
const SOUTH = 2;
const WEST = 3;

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

function opposite(direction) {
    return (direction + 2) % 4;
}

// --------------------------------------------------
// 1. Parse input
// --------------------------------------------------

function parseInput(input) {
    const blocks = input
        .replace(/\r/g, "")
        .trim()
        .split(/\n{3,}/);

    const rooms = new Map();

    for (const block of blocks) {
        const sections = block
            .trim()
            .split(/\n\s*\n/)
            .map(section => section.trim())
            .filter(Boolean);

        if (sections.length !== 3) {
            throw new Error("Invalid room definition");
        }

        const match = sections[0].match(/Room\s+"(.)"/);

        if (!match) {
            throw new Error("Invalid room name");
        }

        const id = match[1];

        const recursive = sections[1]
            .split("\n")
            .map(row => row.trim());

        const mundane = sections[2]
            .split("\n")
            .map(row => row.trim());

        const size = recursive.length;

        if (
            recursive.some(row => row.length !== size) ||
            mundane.length !== size ||
            mundane.some(row => row.length !== size)
        ) {
            throw new Error(`Invalid dimensions for room ${id}`);
        }

        rooms.set(id, {
            id,
            size,
            recursive,
            mundane
        });
    }

    return rooms;
}

// --------------------------------------------------
// 2. Min Heap
// --------------------------------------------------

class MinHeap {
    constructor() {
        this.heap = [];
    }

    get size() {
        return this.heap.length;
    }

    push(distance, state) {
        const heap = this.heap;

        heap.push([distance, state]);

        let index = heap.length - 1;

        while (index > 0) {
            const parent = Math.floor((index - 1) / 2);

            if (heap[parent][0] <= distance) {
                break;
            }

            heap[index] = heap[parent];
            index = parent;
        }

        heap[index] = [distance, state];
    }

    pop() {
        const heap = this.heap;

        if (heap.length === 0) {
            return null;
        }

        const result = heap[0];
        const last = heap.pop();

        if (heap.length === 0) {
            return result;
        }

        let index = 0;

        while (true) {
            let child = index * 2 + 1;

            if (child >= heap.length) {
                break;
            }

            if (
                child + 1 < heap.length &&
                heap[child + 1][0] < heap[child][0]
            ) {
                child++;
            }

            if (heap[child][0] >= last[0]) {
                break;
            }

            heap[index] = heap[child];
            index = child;
        }

        heap[index] = last;

        return result;
    }
}

// --------------------------------------------------
// 3. Base-level BFS
// --------------------------------------------------

function solveBase(room, rooms, start, end) {
    const size = room.size;

    // Expanded grid dimensions
    const gridSize = size * size;
    const totalCells = gridSize * gridSize;

    // Generate the expanded mundane maze
    const walls = new Uint8Array(totalCells);

    for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {
            const tileX = Math.floor(x / size);
            const tileY = Math.floor(y / size);

            const childId = room.recursive[tileY][tileX];
            const child = rooms.get(childId);

            const localX = x % size;
            const localY = y % size;

            if (child.mundane[localY][localX] === "#") {
                walls[y * gridSize + x] = 1;
            }
        }
    }

    // Find entrance coordinates
    function entrance(direction) {
        const middle = Math.floor(gridSize / 2);

        switch (direction) {
            case NORTH:
                return [middle, 0];

            case EAST:
                return [gridSize - 1, middle];

            case SOUTH:
                return [middle, gridSize - 1];

            case WEST:
                return [0, middle];
        }
    }

    const [sx, sy] = entrance(start);
    const [ex, ey] = entrance(end);

    const startIndex = sy * gridSize + sx;
    const endIndex = ey * gridSize + ex;

    if (walls[startIndex] || walls[endIndex]) {
        return null;
    }

    // BFS
    const distance = new Int32Array(totalCells);
    distance.fill(-1);

    const queue = new Int32Array(totalCells);

    let head = 0;
    let tail = 0;

    queue[tail++] = startIndex;
    distance[startIndex] = 0;

    while (head < tail) {
        const current = queue[head++];

        if (current === endIndex) {
            return distance[current];
        }

        const x = current % gridSize;
        const y = Math.floor(current / gridSize);

        for (let d = 0; d < 4; d++) {
            const nx = x + DX[d];
            const ny = y + DY[d];

            if (
                nx < 0 || nx >= gridSize ||
                ny < 0 || ny >= gridSize
            ) {
                continue;
            }

            const next = ny * gridSize + nx;

            if (walls[next] || distance[next] !== -1) {
                continue;
            }

            distance[next] = distance[current] + 1;
            queue[tail++] = next;
        }
    }

    return null;
}

// --------------------------------------------------
// 4. Recursive Dijkstra with memoization
// --------------------------------------------------

function createSolver(rooms) {
    const cache = new Map();

    function solve(roomId, level, start, end) {
        const key = `${roomId}|${level}|${start}|${end}`;

        if (cache.has(key)) {
            return cache.get(key);
        }

        const room = rooms.get(roomId);

        if (!room) {
            throw new Error(`Unknown room: ${roomId}`);
        }

        const size = room.size;

        // Base case
        if (level === 0) {
            const result = solveBase(
                room,
                rooms,
                start,
                end
            );

            cache.set(key, result);
            return result;
        }

        // Each state:
        // (cell position, entrance direction)
        //
        // Encode:
        // state = cellIndex * 4 + enteredFrom

        const stateCount = size * size * 4;

        const distances = new Float64Array(stateCount);
        distances.fill(Infinity);

        const heap = new MinHeap();

        function addState(x, y, enteredFrom, cost) {
            const cell = y * size + x;
            const state = cell * 4 + enteredFrom;

            if (cost >= distances[state]) {
                return;
            }

            distances[state] = cost;
            heap.push(cost, state);
        }

        // Start from every position along the start border
        for (let offset = 0; offset < size; offset++) {
            let x, y;

            switch (start) {
                case NORTH:
                    x = offset;
                    y = 0;
                    break;

                case EAST:
                    x = size - 1;
                    y = offset;
                    break;

                case SOUTH:
                    x = offset;
                    y = size - 1;
                    break;

                case WEST:
                    x = 0;
                    y = offset;
                    break;
            }

            addState(x, y, start, 0);
        }

        let answer = Infinity;

        // Dijkstra
        while (heap.size > 0) {
            const [cost, state] = heap.pop();

            // Ignore outdated entries
            if (cost !== distances[state]) {
                continue;
            }

            if (cost >= answer) {
                break;
            }

            const enteredFrom = state % 4;
            const cell = Math.floor(state / 4);

            const x = cell % size;
            const y = Math.floor(cell / size);

            const childId = room.recursive[y][x];

            // Check whether this cell is on the destination border
            let atEnd = false;

            switch (end) {
                case NORTH:
                    atEnd = y === 0;
                    break;

                case EAST:
                    atEnd = x === size - 1;
                    break;

                case SOUTH:
                    atEnd = y === size - 1;
                    break;

                case WEST:
                    atEnd = x === 0;
                    break;
            }

            // Try exiting through the destination border
            if (atEnd) {
                const exitCost = solve(
                    childId,
                    level - 1,
                    enteredFrom,
                    end
                );

                if (exitCost !== null) {
                    answer = Math.min(
                        answer,
                        cost + exitCost
                    );
                }
            }

            // Try moving into neighboring rooms
            for (let d = 0; d < 4; d++) {
                const nx = x + DX[d];
                const ny = y + DY[d];

                if (
                    nx < 0 || nx >= size ||
                    ny < 0 || ny >= size
                ) {
                    continue;
                }

                // Cost of crossing the current child room
                const crossingCost = solve(
                    childId,
                    level - 1,
                    enteredFrom,
                    d
                );

                if (crossingCost === null) {
                    continue;
                }

                const nextCost = cost + crossingCost + 1;

                if (nextCost >= answer) {
                    continue;
                }

                // Enter the neighboring room from the opposite side
                addState(
                    nx,
                    ny,
                    opposite(d),
                    nextCost
                );
            }
        }

        const result = Number.isFinite(answer)
            ? answer
            : null;

        cache.set(key, result);

        return result;
    }

    return solve;
}

// --------------------------------------------------
// 5. Main
// --------------------------------------------------

function main(input) {
    const rooms = parseInput(input);

    const solver = createSolver(rooms);

    // Starting room: T
    // Recursive expansion depth: 8
    // Entry: West
    // Exit: East

    const answer = solver(
        "T",
        8,
        WEST,
        EAST
    );

    if (answer === null) {
        throw new Error("No valid path found");
    }

    return answer;
}

// --------------------------------------------------
// 6. Run
// --------------------------------------------------

const input = fs.readFileSync(
    path.join(__dirname, "input.txt"),
    "utf8"
);

const answer = main(input);

console.log("Day 12:", answer);
