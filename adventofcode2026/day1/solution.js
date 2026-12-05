const fs = require('fs');

const input = fs.readFileSync('input.txt', 'utf8').trim().split('\n');

function solve(lines) {
  let pos = 50;
  let part1Zeros = 0;
  let part2Zeros = 0;

  for (const line of lines) {
    const dir = line[0];
    const steps = Number(line.slice(1));

    // Part 2: Count every click that lands on 0
    for (let i = 0; i < steps; i++) {
      pos = dir === 'R' ? (pos + 1) % 100 : (pos - 1 + 100) % 100;
      if (pos === 0) part2Zeros++;
    }

    // Part 1: Check final resting position after rotation
    if (pos === 0) part1Zeros++;
  }

  return { part1: part1Zeros, part2: part2Zeros };
}

console.log(solve(input));
