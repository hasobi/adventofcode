const fs = require("fs");
const path = require("path");

function lowerBoundTriangular(t) {
  let lo = 1n;
  let hi = 1n;
  while ((hi * (hi + 1n)) / 2n <= t) {
    hi <<= 1n;
  }

  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1n);
    if ((mid * (mid + 1n)) / 2n <= t) {
      lo = mid + 1n;
    } else {
      hi = mid;
    }
  }
  return lo;
}

function charAt(seed, pos) {
  const s = BigInt(seed.length);
  let p = BigInt(pos);

  while (p >= s) {
    const t = p - s;
    const k = lowerBoundTriangular(t);
    const prevTri = ((k - 1n) * k) / 2n;
    const offset = t - prevTri;
    p = 2n * k - 2n - offset;
  }

  return seed[Number(p)];
}

function passwordAt(seed, startOneBased, length) {
  let out = "";
  const base = BigInt(startOneBased) - 1n;
  for (let i = 0; i < length; i++) {
    out += charAt(seed, base + BigInt(i));
  }
  return out;
}

function parseDay8(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const afterColon = (line) =>
    line.includes(":") ? line.split(":").slice(1).join(":").trim() : line;

  return {
    seed: afterColon(lines[0]),
    start: BigInt(afterColon(lines[1]).replace(/[^\d-]/g, "")),
    length: Number(afterColon(lines[2]).replace(/[^\d]/g, "")),
  };
}

function solveDay8(text) {
  const { seed, start, length } = parseDay8(text);
  return {
    part1: passwordAt(seed, start, length),
    part2: passwordAt(seed, start + 100000000000000n, length),
  };
}

const inputPath = path.join(__dirname, "input.txt");
const input = fs.readFileSync(inputPath, "utf8");
const { part1, part2 } = solveDay8(input);

console.log("Part 1:", part1);
console.log("Part 2:", part2);