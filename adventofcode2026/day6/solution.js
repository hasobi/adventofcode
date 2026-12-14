const fs = require("fs");

function parseAdjacency(text) {
  const adj = new Map();
  const connect = (a, b) => {
    if (!adj.has(a)) adj.set(a, new Set());
    adj.get(a).add(b);
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || !line.includes("-")) continue;
    const [idStr, nbrsStr] = line.split("-", 2);
    const id = Number(idStr.trim());
    connect(id, id);
    adj.get(id).delete(id);

    for (const part of nbrsStr.split(",")) {
      const nbr = Number(part.trim());
      if (!Number.isNaN(nbr)) {
        connect(id, nbr);
        connect(nbr, id);
      }
    }
  }
  return adj;
}

function bfsFrom(adj, start) {
  const dist = new Map([[start, 0]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const u = queue[i];
    const d = dist.get(u);
    for (const v of adj.get(u)) {
      if (!dist.has(v)) {
        dist.set(v, d + 1);
        queue.push(v);
      }
    }
  }
  return dist;
}

function layoutGrid(adj) {
  const n = Math.round(Math.sqrt(adj.size));
  const corners = [...adj.entries()]
    .filter(([, nbrs]) => nbrs.size === 2)
    .map(([id]) => id);

  const c0 = corners[0];
  const d0 = bfsFrom(adj, c0);
  const c1 = corners.find((c) => c !== c0 && d0.get(c) === n - 1);
  const d1 = bfsFrom(adj, c1);

  const coords = new Map();
  const grid = Array.from({ length: n }, () => Array(n));

  for (const id of adj.keys()) {
    const a = d0.get(id);
    const b = d1.get(id);
    const r = (a + b - (n - 1)) / 2;
    const c = (a - b + (n - 1)) / 2;
    coords.set(id, [r, c]);
    grid[r][c] = id;
  }

  return { n, coords, grid };
}

function applySymmetry([r, c], code) {
  let x = r;
  let y = c;
  if (code & 1) [x, y] = [y, x];
  if (code & 2) x = -x;
  if (code & 4) y = -y;
  return [x, y];
}

function solveDay6(text, anchors, targetId = 2026) {
  const adj = parseAdjacency(text);
  const { n, coords, grid } = layoutGrid(adj);

  const mid = (n - 1) / 2;
  const part1 = grid[mid][mid];

  const [baseId, [baseTargetR, baseTargetC]] = anchors[0];
  for (let code = 0; code < 8; code++) {
    const [b0r, b0c] = applySymmetry(coords.get(baseId), code);
    const dr = baseTargetR - b0r;
    const dc = baseTargetC - b0c;

    const ok = anchors.every(([id, [tr, tc]]) => {
      const [pr, pc] = applySymmetry(coords.get(id), code);
      return pr + dr === tr && pc + dc === tc;
    });

    if (ok) {
      const [tr, tc] = applySymmetry(coords.get(targetId), code);
      return { part1, part2: [tr + dr, tc + dc] };
    }
  }

  return { part1, part2: null };
}

// Fill in the 3 reference coordinates from your Part 2 instructions:
// e.g. [[1, [r1, c1]], [2, [r2, c2]], [3, [r3, c3]]]
const anchors = [
  [1, [0, 0]],
  [2, [0, 0]],
  [3, [0, 0]],
];

const input = fs.readFileSync("input.txt", "utf8");
const { part1, part2 } = solveDay6(input, anchors, 2026);
console.log("Part 1:", part1);
console.log("Part 2:", part2 ? part2.join(",") : "no match");