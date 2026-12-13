
const fs = require("fs");

const COLORS = "roygbv";

// Convert color to its index
function indexOf(color) {
  const index = COLORS.indexOf(color);

  if (index === -1) {
    throw new Error(`Unknown color: ${color}`);
  }

  return index;
}

// Calculate distance to the next occurrence of a color
function distance(from, to) {
  return ((indexOf(to) - indexOf(from) + 5) % 6) + 1;
}

// Part 1
function part1(program) {
  let current = "r";
  let total = 0;

  for (const next of program) {
    total += distance(current, next);
    current = next;
  }

  return total;
}

// Part 2
function part2(program) {
  const remaining = Array(6).fill(0);

  // Count occurrences of each color
  for (const color of program) {
    remaining[indexOf(color)]++;
  }

  let current = indexOf("r");
  let total = 0;

  // Reorder instructions using the greedy rule
  for (let step = 0; step < program.length; step++) {
    for (let back = 0; back < 6; back++) {
      const next = (current - back + 6) % 6;

      if (remaining[next] > 0) {
        remaining[next]--;

        total += 6 - back;
        current = next;

        break;
      }
    }
  }

  return total;
}

// Read input
// const input = fs.readFileSync("input.txt", "utf8").trim();
const path = require("path");

const input = fs.readFileSync(
  path.join(__dirname, "input.txt"),
  "utf8"
).trim();

// Display answers
console.log("Part 1:", part1(input));
console.log("Part 2:", part2(input));
