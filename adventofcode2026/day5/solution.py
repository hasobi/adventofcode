from collections import deque
from pathlib import Path
from typing import Callable


def parse_button(token: str) -> Callable[[int], int]:
    inner = token.strip()[1:-1]  # strip '[' and ']'

    if inner == "oct":
        return lambda x: int(oct(x)[2:])
    if inner == "bksp":
        return lambda x: x // 10
    if "->" in inner:
        src, dst = inner.split("->", 1)
        return lambda x, s=src, d=dst: int(str(x).replace(s, d))
    if inner.startswith("*"):
        factor = int(inner[1:])
        return lambda x, k=factor: x * k
    if inner.startswith("/"):
        divisor = int(inner[1:])
        return lambda x, k=divisor: x // k

    # Append digits [A]
    return lambda x, app=inner: int(app if x == 0 else f"{x}{app}")


def solve_part1(raw_input: str, max_presses: int = 3) -> int:
    ops = [parse_button(tok) for tok in raw_input.split()]
    reachable: set[int] = {0}
    frontier: set[int] = {0}

    for _ in range(max_presses):
        next_frontier: set[int] = set()
        for val in frontier:
            for op in ops:
                nxt = op(val)
                reachable.add(nxt)
                next_frontier.add(nxt)
        frontier = next_frontier

    return sum(reachable)


def solve_part2(raw_input: str, max_val: int = 9999) -> int:
    ops = [parse_button(tok) for tok in raw_input.split()]
    visited: set[int] = {0}
    queue: deque[int] = deque([0])

    while queue:
        val = queue.popleft()
        for op in ops:
            nxt = op(val)
            # Values above 9999 cannot be displayed and leave the screen unchanged
            if 0 <= nxt <= max_val and nxt not in visited:
                visited.add(nxt)
                queue.append(nxt)

    return sum(visited)


def main() -> None:
    raw_input = Path("input.txt").read_text(encoding="utf-8")
    print("Part 1:", solve_part1(raw_input))
    print("Part 2:", solve_part2(raw_input))


if __name__ == "__main__":
    main()
