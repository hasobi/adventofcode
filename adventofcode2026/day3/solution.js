
const fs = require("fs");
const path = require("path");

const input = fs.readFileSync(
    path.join(__dirname, "input.txt"),
    "utf8"
).trim();

const grid = input.split(/\r?\n/);

const height = grid.length;
const width = grid[0].length;

// Store all tree coordinates
const trees = [];
const treeSet = new Set();

for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
        if (grid[r][c] === "#") {
            trees.push([r, c]);
            treeSet.add(`${r},${c}`);
        }
    }
}

// PART 1: Grid-aligned squares
function part1() {
    let count = 0;

    for (let top = 0; top < height; top++) {
        for (let bottom = top + 1; bottom < height; bottom++) {
            const size = bottom - top;

            for (let left = 0; left + size < width; left++) {
                const right = left + size;

                if (
                    grid[top][left] === "#" &&
                    grid[top][right] === "#" &&
                    grid[bottom][left] === "#" &&
                    grid[bottom][right] === "#"
                ) {
                    count++;
                }
            }
        }
    }

    return count;
}

// PART 2: All squares, including rotated squares
function part2() {
    let found = 0;

    for (let i = 0; i < trees.length; i++) {
        const [ar, ac] = trees[i];

        for (let j = i + 1; j < trees.length; j++) {
            const [br, bc] = trees[j];

            // Vector from A to B
            const dr = br - ar;
            const dc = bc - ac;

            // Rotate the vector 90 degrees
            const r1 = ar - dc;
            const c1 = ac + dr;

            const r2 = br - dc;
            const c2 = bc + dr;

            // Check whether the other two corners contain trees
            if (
                treeSet.has(`${r1},${c1}`) &&
                treeSet.has(`${r2},${c2}`)
            ) {
                found++;
            }
        }
    }

    // Each square is counted twice
    return found / 2;
}

console.log("Part 1:", part1());
console.log("Part 2:", part2());
