const fs = require("fs");

function shortestPeriod(barcode) {
  const n = barcode.length;

  for (let period = 1; period <= n; period++) {
    let valid = true;

    for (let offset = 0; offset < period; offset++) {
      let expected = null;

      for (let i = offset; i < n; i += period) {
        const ch = barcode[i];
        if (ch === "?") continue;

        if (expected === null) {
          expected = ch;
        } else if (ch !== expected) {
          valid = false;
          break;
        }
      }

      if (!valid) break;
    }

    if (valid) return period;
  }

  return n;
}

function solve(puzzleInput) {
  const barcodes = puzzleInput
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Part 1: Sum of shortest repeating periods per barcode
  const part1 = barcodes.reduce((sum, b) => sum + shortestPeriod(b), 0);

  // Part 2: Shortest repeating period of all barcodes concatenated
  const part2 = shortestPeriod(barcodes.join(""));

  return { part1, part2 };
}

const input = fs.readFileSync("input.txt", "utf8");
const { part1, part2 } = solve(input);

console.log(`Part 1: ${part1}`);
console.log(`Part 2: ${part2}`);