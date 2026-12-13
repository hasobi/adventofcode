def shortest_period(barcode: str) -> int:
    n = len(barcode)
    for length in range(1, n + 1):
        valid = True
        for offset in range(length):
            expected = None
            for i in range(offset, n, length):
                ch = barcode[i]
                if ch == "?":
                    continue
                if expected is None:
                    expected = ch
                elif ch != expected:
                    valid = False
                    break
            if not valid:
                break
        if valid:
            return length
    return n


def solve(puzzle_input: str) -> tuple[int, int]:
    barcodes = [line.strip() for line in puzzle_input.strip().splitlines() if line.strip()]

    # Part 1: Sum of shortest repeating periods per barcode
    part1 = sum(shortest_period(b) for b in barcodes)

    # Part 2: Shortest repeating period of all barcodes concatenated
    part2 = shortest_period("".join(barcodes))

    return part1, part2


if __name__ == "__main__":
    with open("input.txt") as f:
        p1, p2 = solve(f.read())
    print(f"Part 1: {p1}")
    print(f"Part 2: {p2}")
