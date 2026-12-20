
const fs = require("fs");
const path = require("path");

const DIRECTIONS = [-1, 1]; // Left, right (vertical moves added using width)

// Get neighboring cells
function neighbors(pos, width) {
    return [
        pos - 1,
        pos + 1,
        pos - width,
        pos + width
    ];
}

// Find connected areas separated by walls
function getComponents(rows) {
    const height = rows.length;
    const width = rows[0].length;
    const cells = rows.join("");
    const open = Uint8Array.from(
        cells,
        ch => ch === "#" ? 0 : 1
    );

    const seen = new Uint8Array(cells.length);
    const components = [];

    for (let i = 0; i < cells.length; i++) {
        if (!open[i] || seen[i]) continue;

        const component = {
            robots: [],
            shelters: []
        };

        const queue = [i];
        seen[i] = 1;

        for (let q = 0; q < queue.length; q++) {
            const pos = queue[q];

            if (cells[pos] === "@") {
                component.robots.push(pos);
            }

            if (cells[pos] === "S") {
                component.shelters.push(pos);
            }

            for (const next of neighbors(pos, width)) {
                if (open[next] && !seen[next]) {
                    seen[next] = 1;
                    queue.push(next);
                }
            }
        }

        if (component.robots.length !== component.shelters.length) {
            throw new Error("Unequal number of robots and shelters");
        }

        if (component.robots.length > 0) {
            components.push(component);
        }
    }

    return { width, open, components };
}

// BFS distances from a starting position
function bfs(start, width, open) {
    const dist = new Int32Array(open.length).fill(-1);
    const queue = [start];

    dist[start] = 0;

    for (let q = 0; q < queue.length; q++) {
        const pos = queue[q];

        for (const next of neighbors(pos, width)) {
            if (open[next] && dist[next] === -1) {
                dist[next] = dist[pos] + 1;
                queue.push(next);
            }
        }
    }

    return dist;
}

// Calculate minimum robot-to-shelter matching cost.
// Used as an admissible A* heuristic for Part 1.
function matching(robots, distances) {
    const k = robots.length;
    const size = 1 << k;

    let best = new Float64Array(size).fill(Infinity);
    best[0] = 0;

    for (const robot of robots) {
        const next = new Float64Array(size).fill(Infinity);

        for (let mask = 0; mask < size; mask++) {
            if (!Number.isFinite(best[mask])) continue;

            for (let s = 0; s < k; s++) {
                if (mask & (1 << s)) continue;

                const newMask = mask | (1 << s);
                const cost = best[mask] + distances[s][robot];

                next[newMask] = Math.min(
                    next[newMask],
                    cost
                );
            }
        }

        best = next;
    }

    return best[size - 1];
}

// A* for Part 1
function solvePart1(component, width, open) {
    const { robots, shelters } = component;

    const distances = shelters.map(s =>
        bfs(s, width, open)
    );

    const start = [...robots].sort((a, b) => a - b);
    const goal = [...shelters].sort((a, b) => a - b);

    const goalKey = goal.join(",");
    const startKey = start.join(",");

    const costs = new Map([[startKey, 0]]);

    // Bucket priority queue
    const buckets = [];

    function heuristic(state) {
        return matching(state, distances);
    }

    function push(state, cost) {
        const f = cost + heuristic(state);

        if (!buckets[f]) buckets[f] = [];

        buckets[f].push(state);
    }

    push(start, 0);

    for (let f = 0; f < buckets.length; f++) {
        const bucket = buckets[f];

        if (!bucket) continue;

        while (bucket.length) {
            const state = bucket.pop();
            const key = state.join(",");
            const cost = costs.get(key);

            // Ignore outdated entries
            if (cost + heuristic(state) !== f) continue;

            if (key === goalKey) {
                return cost;
            }

            const occupied = new Set(state);

            for (let i = 0; i < state.length; i++) {
                for (const next of neighbors(state[i], width)) {
                    if (!open[next] || occupied.has(next)) {
                        continue;
                    }

                    const newState = state.slice();
                    newState[i] = next;

                    // Robots are interchangeable
                    newState.sort((a, b) => a - b);

                    const newKey = newState.join(",");
                    const newCost = cost + 1;

                    if (
                        costs.has(newKey) &&
                        costs.get(newKey) <= newCost
                    ) {
                        continue;
                    }

                    costs.set(newKey, newCost);
                    push(newState, newCost);
                }
            }
        }
    }

    throw new Error("No solution found for Part 1");
}

// A* for Part 2
function solvePart2(components, width, open) {
    // This optimization relies on each isolated component
    // containing exactly one robot and one shelter.
    for (const component of components) {
        if (
            component.robots.length !== 1 ||
            component.shelters.length !== 1
        ) {
            throw new Error(
                "Part 2 requires one robot and one shelter per component"
            );
        }
    }

    const start = components.map(c => c.robots[0]);

    const distances = components.map(c =>
        bfs(c.shelters[0], width, open)
    );

    // The farthest robot determines the minimum remaining time
    function heuristic(state) {
        let max = 0;

        for (let i = 0; i < state.length; i++) {
            max = Math.max(
                max,
                distances[i][state[i]]
            );
        }

        return max;
    }

    const costs = new Map([[start.join(","), 0]]);
    const buckets = [];

    function push(state, cost) {
        const f = cost + heuristic(state);

        if (!buckets[f]) buckets[f] = [];

        buckets[f].push(state);
    }

    push(start, 0);

    // Every instruction moves all robots in the same direction
    const steps = [-1, 1, -width, width];

    for (let f = 0; f < buckets.length; f++) {
        const bucket = buckets[f];

        if (!bucket) continue;

        while (bucket.length) {
            const state = bucket.pop();
            const key = state.join(",");
            const cost = costs.get(key);
            const h = heuristic(state);

            if (cost + h !== f) continue;

            if (h === 0) {
                return cost;
            }

            for (const step of steps) {
                const next = state.map(pos =>
                    open[pos + step]
                        ? pos + step
                        : pos
                );

                const nextKey = next.join(",");
                const nextCost = cost + 1;

                if (
                    costs.has(nextKey) &&
                    costs.get(nextKey) <= nextCost
                ) {
                    continue;
                }

                costs.set(nextKey, nextCost);
                push(next, nextCost);
            }
        }
    }

    throw new Error("No solution found for Part 2");
}

// Solve one region
function solveRegion(region) {
    const rows = region
        .split(/\r?\n/)
        .map(row => row.trim())
        .filter(Boolean);

    const { width, open, components } = getComponents(rows);

    // Part 1: robots move individually
    const part1 = components.reduce(
        (total, component) =>
            total + solvePart1(component, width, open),
        0
    );

    // Part 2: robots move simultaneously
    const part2 = solvePart2(components, width, open);

    return { part1, part2 };
}

// Main
function solve(input) {
    const regions = input
        .trim()
        .split(/\r?\n\s*\r?\n/);

    let part1 = 1;
    let part2 = 1;

    for (const region of regions) {
        const result = solveRegion(region);

        part1 *= result.part1;
        part2 *= result.part2;
    }

    return { part1, part2 };
}

// Read input relative to this script
const input = fs.readFileSync(
    path.join(__dirname, "input.txt"),
    "utf8"
);

const result = solve(input);

console.log("Part 1:", result.part1);
console.log("Part 2:", result.part2);
