from collections import deque
from pathlib import Path

DIRS = {
    "U": (-1, 0, "D"),
    "D": (1, 0, "U"),
    "L": (0, -1, "R"),
    "R": (0, 1, "L"),
}

SHAPE_TO_DIRS = {
    "|": {"U", "D"},
    "-": {"L", "R"},
    "F": {"D", "R"},
    "7": {"D", "L"},
    "L": {"U", "R"},
    "J": {"U", "L"},
}

DIRS_TO_SHAPE = {frozenset(v): k for k, v in SHAPE_TO_DIRS.items()}

PRINT_COST = {
    "|": 2,
    "-": 3,
    "F": 5,
    "7": 7,
    "L": 11,
    "J": 13,
}


def solve_day9_py(text: str) -> tuple[int, list[list[str]]]:
    grid = [list(line.strip()) for line in text.splitlines() if line.strip()]
    rows, cols = len(grid), len(grid[0])

    # state[r][c][d] -> True (connected), False (blocked), None (unknown)
    state = [
        [{"U": None, "D": None, "L": None, "R": None} for _ in range(cols)]
        for _ in range(rows)
    ]

    q: deque[tuple[int, int]] = deque()

    for r in range(rows):
        for c in range(cols):
            ch = grid[r][c]
            if ch == "#":
                for d in DIRS:
                    state[r][c][d] = False
            elif ch in SHAPE_TO_DIRS:
                allowed = SHAPE_TO_DIRS[ch]
                for d in DIRS:
                    state[r][c][d] = d in allowed
            q.append((r, c))

    def set_edge(r: int, c: int, d: str, val: bool) -> None:
        if 0 <= r < rows and 0 <= c < cols and state[r][c][d] is None:
            state[r][c][d] = val
            q.append((r, c))

    while q:
        r, c = q.popleft()
        if grid[r][c] == "#":
            continue

        cell = state[r][c]

        # Enforce borders, '#' walls, and neighbor reciprocity
        for d, (dr, dc, opp) in DIRS.items():
            nr, nc = r + dr, c + dc
            if not (0 <= nr < rows and 0 <= nc < cols) or grid[nr][nc] == "#":
                if cell[d] is None:
                    cell[d] = False
            elif state[nr][nc][opp] is not None and cell[d] is None:
                cell[d] = state[nr][nc][opp]

        yes_dirs = {d for d, v in cell.items() if v is True}
        no_dirs = {d for d, v in cell.items() if v is False}

        # Each trace has degree 2
        if len(yes_dirs) == 2:
            for d in DIRS:
                if cell[d] is None:
                    cell[d] = False
                    no_dirs.add(d)
        elif len(no_dirs) == 2:
            for d in DIRS:
                if cell[d] is None:
                    cell[d] = True
                    yes_dirs.add(d)

        # Deduce damaged tile glyph if uniquely determined
        if grid[r][c] == ".":
            shape = DIRS_TO_SHAPE.get(frozenset(yes_dirs))
            if shape:
                grid[r][c] = shape

        # Push constraints to neighbors
        for d, (dr, dc, opp) in DIRS.items():
            if cell[d] is not None:
                set_edge(r + dr, c + dc, opp, cell[d])

    total_cost = sum(
        PRINT_COST[grid[r][c]]
        for r in range(rows)
        for c in range(cols)
        if grid[r][c] in PRINT_COST
    )
    return total_cost, grid


if __name__ == "__main__":
    input_path = Path(__file__).resolve().parent / "input.txt"
    text = input_path.read_text(encoding="utf-8")
    cost, _ = solve_day9_py(text)
    print(f"Part 1 print time (us): {cost}")