from collections import defaultdict, deque

def get_grid(lines):
    grid = defaultdict(set)
    for line in lines:
        if not line:
            continue
        node, neighbors = line.split("-", 1)
        node_n = int(node)
        for neighbor in neighbors.split(","):
            grid[node_n].add(int(neighbor))
            grid[int(neighbor)].add(node_n)
    return grid

def get_distances(start, grid):
    distances = {start: 0}
    queue = deque([start])
    while queue:
        curr = queue.popleft()
        next_dist = distances[curr] + 1
        for nxt in grid.get(curr, ()):
            if nxt not in distances:
                distances[nxt] = next_dist
                queue.append(nxt)
    return distances

def get_cached_dist(src, dst, cache, grid):
    if src not in cache:
        cache[src] = get_distances(src, grid)
    return cache[src].get(dst, 9999)

grid = get_grid(open("input.txt", "r").read().splitlines())

nodes = list(grid.keys())
best = 9999
center = -1
for start in nodes:
    distances = get_distances(start, grid)
    ecc = 9999 if len(distances) < len(nodes) else max(distances.values())
    if ecc < best:
        best = ecc
        center = start
print(f"{center}")

dist_cache = {}
corners = [point for point, neighbors in grid.items() if len(neighbors) == 2]
anchors = [(1, (47, 30)), (2, (29, 59)), (3, (56, 35))]
top_left = None
for corner in corners:
    results = {x + y - get_cached_dist(corner, target, dist_cache, grid) for target, (y, x) in anchors}
    if len(results) == 1:
        top_left = corner
        break
top_right = None
for corner in corners:
    results = {x - y + get_cached_dist(corner, target, dist_cache, grid) for target, (y, x) in anchors}
    if len(results) == 1:
        top_right = corner
        break
tl_sum = (30 + 47) - get_cached_dist(top_left, 1, dist_cache, grid)
tr_diff = (30 - 47) + get_cached_dist(top_right, 1, dist_cache, grid)
corner_span = get_cached_dist(top_left, top_right, dist_cache, grid)
tl_x = (tl_sum + tr_diff - corner_span) // 2
tl_y = tl_sum - tl_x
tr_y = tl_y
tr_x = tl_x + corner_span
tl_dist = get_cached_dist(top_left, 2026, dist_cache, grid)
tr_dist = get_cached_dist(top_right, 2026, dist_cache, grid)
y = (tl_dist + tl_x + tl_y - tr_x + tr_y + tr_dist) // 2
x = tr_x - tr_y - tr_dist + y
print(f"{y},{x}")
