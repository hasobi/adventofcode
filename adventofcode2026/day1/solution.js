
const fs = require("fs");

const input = fs.readFileSync("input.txt", "utf8");

const ids = input
  .trim()
  .split(/\s+/)
  .map(Number);

// Count occurrences of each ID
const frequency = new Map();

for (const id of ids) {
  frequency.set(id, (frequency.get(id) || 0) + 1);
}

// Sort IDs by frequency (highest first)
const sorted = [...frequency.entries()]
  .sort((a, b) => b[1] - a[1]);

// Get three most common IDs
const topThree = sorted.slice(0, 3).map(([id]) => id);

// Multiply them
const result = topThree.reduce((product, id) => product * id, 1);


const bottomThree = [...frequency.entries()]
  .sort((a, b) => a[1] - b[1])
  .slice(0, 3)
  .map(([id]) => id);

const result2 = bottomThree.reduce(
  (product, id) => product * id,
  1
);

console.log("Top three IDs:", topThree);
console.log("Part 1 Answer:", result);

console.log("Bottom three IDs:", bottomThree);
console.log("Part 2 answer:", result2);

