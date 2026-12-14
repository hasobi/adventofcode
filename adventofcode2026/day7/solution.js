const fs = require("fs");

function parseEquations(text) {
  const names = new Set();
  const rawEqs = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    let m = line.match(/^([A-Za-z0-9_]+) is at (-?\d+),(-?\d+)$/);
    if (m) {
      const [, a, x, y] = m;
      names.add(a);
      rawEqs.push({ terms: new Map([[a, 1]]), x: Number(x), y: Number(y) });
      continue;
    }

    m = line.match(/^([A-Za-z0-9_]+) is ([+-]?\d+),([+-]?\d+) from ([A-Za-z0-9_]+)$/);
    if (m) {
      const [, b, dx, dy, a] = m;
      names.add(a);
      names.add(b);
      // B - A = (dx, dy)
      const terms = new Map();
      terms.set(b, (terms.get(b) || 0) + 1);
      terms.set(a, (terms.get(a) || 0) - 1);
      rawEqs.push({ terms, x: Number(dx), y: Number(dy) });
      continue;
    }

    m = line.match(/^([A-Za-z0-9_]+) is between ([A-Za-z0-9_]+) and ([A-Za-z0-9_]+)$/);
    if (m) {
      const [, mid, a, b] = m;
      names.add(mid);
      names.add(a);
      names.add(b);
      // 2*M - A - B = (0, 0)
      const terms = new Map();
      terms.set(mid, (terms.get(mid) || 0) + 2);
      terms.set(a, (terms.get(a) || 0) - 1);
      terms.set(b, (terms.get(b) || 0) - 1);
      rawEqs.push({ terms, x: 0, y: 0 });
    }
  }

  return { names: [...names], rawEqs };
}

function solveSystem(names, rawEqs) {
  const varList = names;
  const rows = rawEqs.map((eq) => ({
    terms: new Map(eq.terms),
    x: eq.x,
    y: eq.y,
  }));

  const eps = 1e-9;
  const solved = new Map();
  const usedRows = new Set();

  for (const col of varList) {
    // Find a row that has a non-zero coefficient for `col`
    const pivotIdx = rows.findIndex(
      (r, idx) => !usedRows.has(idx) && Math.abs(r.terms.get(col) || 0) > eps
    );
    if (pivotIdx === -1) continue;

    usedRows.add(pivotIdx);
    const pivot = rows[pivotIdx];
    const scale = pivot.terms.get(col);

    // Normalize pivot row so coefficient of `col` is 1
    for (const [k, val] of pivot.terms.entries()) {
      const nextVal = val / scale;
      if (Math.abs(nextVal) <= eps) pivot.terms.delete(k);
      else pivot.terms.set(k, nextVal);
    }
    pivot.x /= scale;
    pivot.y /= scale;

    // Eliminate `col` from all other rows
    for (let i = 0; i < rows.length; i++) {
      if (i === pivotIdx) continue;
      const row = rows[i];
      const factor = row.terms.get(col) || 0;
      if (Math.abs(factor) <= eps) continue;

      for (const [k, pVal] of pivot.terms.entries()) {
        const nextVal = (row.terms.get(k) || 0) - factor * pVal;
        if (Math.abs(nextVal) <= eps) row.terms.delete(k);
        else row.terms.set(k, nextVal);
      }
      row.x -= factor * pivot.x;
      row.y -= factor * pivot.y;
    }
  }

  // Extract any single-variable equations (`1 * v = (x, y)`)
  for (const row of rows) {
    if (row.terms.size === 1) {
      const [[v, coeff]] = [...row.terms.entries()];
      if (Math.abs(coeff - 1) <= eps) {
        solved.set(v, [Math.round(row.x), Math.round(row.y)]);
      }
    }
  }

  return solved;
}

function solveDay7(text) {
  const { names, rawEqs } = parseEquations(text);
  const coords = solveSystem(names, rawEqs);

  const fmt = (key) => {
    const pt = coords.get(key);
    return pt ? `${pt[0]},${pt[1]}` : "not found";
  };

  return {
    part1: fmt("SHOVEL"),
    part2: fmt("X"),
  };
}

const input = fs.readFileSync("input.txt", "utf8");
const { part1, part2 } = solveDay7(input);
console.log("Part 1 (SHOVEL):", part1);
console.log("Part 2 (X):", part2);