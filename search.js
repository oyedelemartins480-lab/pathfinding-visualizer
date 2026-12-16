/*
 * One search loop, four algorithms. The only thing that changes is how they
 * choose which cell to look at next:
 *
 *   Breadth-first   the one found earliest
 *   Dijkstra        the one cheapest to reach so far
 *   Greedy          the one that looks closest to the goal
 *   A*              cheapest so far + looks closest
 */
(function (root) {
  const WALL = Infinity, ROAD = 1, MUD = 5;

  /** A binary heap of [priority, tie, cell]. */
  class Heap {
    constructor() { this.a = []; this.tie = 0; }
    get size() { return this.a.length; }
    less(i, j) { const [p, t] = this.a[i], [q, u] = this.a[j]; return p < q || (p === q && t < u); }
    push(priority, cell) {
      const a = this.a;
      let i = a.push([priority, this.tie++, cell]) - 1;
      while (i && this.less(i, (i - 1) >> 1)) { const p = (i - 1) >> 1; [a[i], a[p]] = [a[p], a[i]]; i = p; }
    }
    pop() {
      const a = this.a, top = a[0], last = a.pop();
      if (a.length) {
        a[0] = last;
        for (let i = 0; ; ) {
          let s = i;
          for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && this.less(c, s)) s = c;
          if (s === i) break;
          [a[i], a[s]] = [a[s], a[i]];
          i = s;
        }
      }
      return top[2];
    }
  }

  const ALGORITHMS = {
    bfs: { name: "Breadth-first", priority: (cost, guess, steps) => steps },
    dijkstra: { name: "Dijkstra", priority: (cost) => cost },
    greedy: { name: "Greedy", priority: (cost, guess) => guess },
    astar: { name: "A*", priority: (cost, guess) => cost + guess },
  };

  /**
   * grid = { w, h, cost: number[] }. Cells are numbered row by row.
   * Returns every cell in the order it was visited, the path, and its cost.
   */
  function search(grid, start, goal, algorithm) {
    const { w, h, cost } = grid;
    const { priority } = ALGORITHMS[algorithm];
    // Blocks to walk if nothing were in the way. It never overestimates, and
    // that is the promise A* needs to guarantee the cheapest path.
    const guess = (c) => Math.abs((c % w) - (goal % w)) + Math.abs(Math.floor(c / w) - Math.floor(goal / w));
    const best = new Map([[start, 0]]), steps = new Map([[start, 0]]), from = new Map();
    const open = new Heap(), closed = new Set(), visited = [];
    // Only these two care when they later meet the same cell more cheaply.
    const revises = algorithm === "dijkstra" || algorithm === "astar";
    open.push(0, start);

    while (open.size) {
      const here = open.pop();
      if (closed.has(here)) continue;
      closed.add(here);
      visited.push(here);
      if (here === goal) break;

      const x = here % w, y = Math.floor(here / w);
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const next = ny * w + nx;
        if (cost[next] === WALL || closed.has(next)) continue;
        const total = best.get(here) + cost[next];
        if (best.has(next) && !(revises && total < best.get(next))) continue;
        best.set(next, total);
        steps.set(next, steps.get(here) + 1);
        from.set(next, here);
        open.push(priority(total, guess(next), steps.get(next)), next);
      }
    }

    if (!closed.has(goal)) return { visited, path: [], cost: null };
    const path = [goal];
    while (path[0] !== start) path.unshift(from.get(path[0]));
    return { visited, path, cost: best.get(goal) };
  }

  /** A maze by randomised depth-first carving, with a few walls opened so there is a choice of routes. */
  function maze(w, h, random = Math.random) {
    const cost = Array(w * h).fill(WALL);
    const stack = [0];
    cost[0] = ROAD;
    while (stack.length) {
      const c = stack[stack.length - 1], x = c % w, y = Math.floor(c / w);
      const ways = [[2, 0], [-2, 0], [0, 2], [0, -2]]
        .map(([dx, dy]) => [x + dx, y + dy, x + dx / 2, y + dy / 2])
        .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < w && ny < h && cost[ny * w + nx] === WALL);
      if (!ways.length) { stack.pop(); continue; }
      const [nx, ny, mx, my] = ways[Math.floor(random() * ways.length)];
      cost[my * w + mx] = cost[ny * w + nx] = ROAD;
      stack.push(ny * w + nx);
    }
    for (let i = 0; i < cost.length; i++) if (cost[i] === WALL && random() < 0.08) cost[i] = ROAD;
    return cost;
  }

  const api = { ALGORITHMS, search, maze, WALL, ROAD, MUD };
  if (typeof module !== "undefined") module.exports = api;
  else root.Pathfinding = api;
})(globalThis);
