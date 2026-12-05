with open("input.txt") as f:
    lines = f.read().strip().splitlines()


def solve(lines: list[str]) -> tuple[int, int]:
    pos = 50
    part1_zeros = 0
    part2_zeros = 0

    for line in lines:
        direction = line[0]
        steps = int(line[1:])
        delta = 1 if direction == "R" else -1

        # Part 2: Count every click that lands on 0
        for _ in range(steps):
            pos = (pos + delta) % 100
            if pos == 0:
                part2_zeros += 1

        # Part 1: Check final resting position after rotation
        if pos == 0:
            part1_zeros += 1

    return part1_zeros, part2_zeros


p1, p2 = solve(lines)
print(f"Part 1: {p1}")
print(f"Part 2: {p2}")
