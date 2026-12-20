
const fs = require("fs");
const path = require("path");

// Advent of Code 2026 - Day 11
// Sprawling Warehouse

// Parse instructions
function parse(input) {
    return input.trim().split(/\r?\n/).map(line => {
        const match = line.match(
            /^acc = (?:acc \+ (-?\d+)|(-?\d+) - acc)(?: if acc ([<>]) (-?\d+))?$/
        );

        if (!match) {
            throw new Error(`Invalid instruction: ${line}`);
        }

        return {
            flip: match[2] !== undefined,
            x: BigInt(match[1] ?? match[2]),
            cmp: match[3] ?? null,
            y: BigInt(match[4] ?? "0")
        };
    });
}

// PART 1: Execute instructions
function run(ops, acc) {
    for (const { flip, x, cmp, y } of ops) {

        // Check condition
        if (
            (cmp === "<" && acc >= y) ||
            (cmp === ">" && acc <= y)
        ) {
            continue;
        }

        // Execute instruction
        acc = flip ? x - acc : acc + x;
    }

    return acc;
}

// Merge and count possible ranges
function preimages(ops, target) {

    // null represents an unbounded endpoint
    let ranges = [
        { lo: null, hi: null, n: 1n }
    ];

    for (const { flip, x, cmp, y } of ops) {

        const next = new Map();

        // Add a range, merging identical ranges
        function add(lo, hi, n) {
            if (lo !== null && hi !== null && lo > hi) {
                return;
            }

            const key = `${lo},${hi}`;
            const existing = next.get(key);

            if (existing) {
                existing.n += n;
            } else {
                next.set(key, { lo, hi, n });
            }
        }

        // Apply the instruction to a range
        function move(lo, hi, n) {
            if (flip) {
                // x - acc: reverse the range
                add(
                    hi === null ? null : x - hi,
                    lo === null ? null : x - lo,
                    n
                );
            } else {
                // acc + x: shift the range
                add(
                    lo === null ? null : lo + x,
                    hi === null ? null : hi + x,
                    n
                );
            }
        }

        // Process all current ranges
        for (const { lo, hi, n } of ranges) {

            if (cmp === null) {
                move(lo, hi, n);

            } else if (cmp === "<") {

                // Condition applies when acc < y
                const upper = hi === null || y - 1n < hi
                    ? y - 1n
                    : hi;

                move(lo, upper, n);

                // Condition fails when acc >= y
                const lower = lo === null || y > lo
                    ? y
                    : lo;

                add(lower, hi, n);

            } else {

                // Condition applies when acc > y
                const lower = lo === null || y + 1n > lo
                    ? y + 1n
                    : lo;

                move(lower, hi, n);

                // Condition fails when acc <= y
                const upper = hi === null || y < hi
                    ? y
                    : hi;

                add(lo, upper, n);
            }
        }

        ranges = [...next.values()];
    }

    // Count all ranges containing the target
    let total = 0n;

    for (const { lo, hi, n } of ranges) {
        if (
            (lo === null || target >= lo) &&
            (hi === null || target <= hi)
        ) {
            total += n;
        }
    }

    return total;
}

// Main solver
function solve(input) {
    const ops = parse(input);

    return {
        part1: run(ops, 2026n),
        part2: preimages(ops, 2026n)
    };
}

// Read input relative to this script
const input = fs.readFileSync(
    path.join(__dirname, "input.txt"),
    "utf8"
);

const result = solve(input);

console.log("Part 1:", result.part1.toString());
console.log("Part 2:", result.part2.toString());
