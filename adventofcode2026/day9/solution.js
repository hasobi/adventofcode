const fs = require("fs");
const path = require("path");

// Bit flags for the 4 orthogonal directions
const U = 1;
const D = 2;
const L = 4;
const R = 8;

const OPP = { [U]: D, [D]: U, [L]: R, [R]: L };
const DELTA = {
  [U]: [-1, 0],
  [D]: [1, 0],
  [L]: [0, -1],
  [R]: [0, 1],
};

const SHAPES = {
  "|": U | D,
  "-": L | R,
  F: D | R,
  7: D | L,
  L: U | R,
  J: U | L,
};

const COST = {
  "|": 2,
  "-": 3,
  F: 5,
  7: 7,
  L: 11,
  J: 13,
};

const ALL_TRACE_MASKS = Object.values(SHAPES);

function maskToChar(mask) {
  for (const [ch, m] of Object.entries(SHAPES)) {
    if (m === mask) return ch;
  }
  return null;
}

function solveDay9Bitmask(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows = lines.length;
  const cols = lines[0].length;

  // candidates[r][c] = Set of allowed trace chars (or empty set for '#')
  const candidates = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const ch = lines[r][c];
      if (ch === "#") return new Set();
      if (SHAPES[ch]) return new Set([ch]);
      return new Set(Object.keys(SHAPES));
    })
  );

  // Enforce border & '#' adjacency constraints
  const canConnectOnEdge = (r, c, dir) => {
    const [dr, dc] = DELTA[dir];
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return false;
    if (lines[nr][nc] === "#") return false;
    const nbrSet = candidates[nr][nc];
    if (nbrSet.size === 0) return false;
    return [...nbrSet].some((ch) => (SHAPES[ch] & OPP[dir]) !== 0);
  };

  let changed = true;
  while (changed) {
    changed = false;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const set = candidates[r][c];
        if (set.size <= 1) continue;

        const next = new Set();
        for (const ch of set) {
          const mask = SHAPES[ch];
          let ok = true;
          for (const dir of [U, D, L, R]) {
            const wantsConn = (mask & dir) !== 0;
            const edgeOk = canConnectOnEdge(r, c, dir);
            // If a neighbor is forced to connect into us, we must connect back
            const [dr, dc] = DELTA[dir];
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
              const nbrSet = candidates[nr][nc];
              if (nbrSet.size === 1) {
                const nbrMask = SHAPES[[...nbrSet][0]];
                const nbrWantsUs = (nbrMask & OPP[dir]) !== 0;
                if (nbrWantsUs !== wantsConn) {
                  ok = false;
                  break;
                }
              }
            }
            // If we cannot connect across a border/wall, disallow shapes needing that dir
            if (wantsConn && !edgeOk) {
              ok = false;
              break;
            }
          }
          if (ok) next.add(ch);
        }

        if (next.size !== set.size) {
          candidates[r][c] = next;
          changed = true;
        }
      }
    }
  }

  let totalCost = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const set = candidates[r][c];
      if (set.size === 1) {
        const ch = [...set][0];
        totalCost += COST[ch] || 0;
      }
    }
  }

  return totalCost;
}

const inputPath = path.join(__dirname, "input.txt");
const input = fs.readFileSync(inputPath, "utf8");
console.log("Part 1 print time (us):", solveDay9Bitmask(input));