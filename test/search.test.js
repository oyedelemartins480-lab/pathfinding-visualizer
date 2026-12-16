const assert = require("node:assert/strict");
const { test } = require("node:test");
const { ALGORITHMS, MUD, ROAD, WALL, maze, search } = require("../search.js");

/** "S..#" style drawings. # wall, ~ mud. */
function draw(text) {
  const rows = text.trim().split("\n").map((r) => r.trim());
  const flat = rows.join("");
  return {
    grid: { w: rows[0].length, h: rows.length, cost: [...flat].map((c) => (c === "#" ? WALL : c === "~" ? MUD : ROAD)) },
    start: flat.indexOf("S"), goal: flat.indexOf("G"),
  };
}

/** Slow but obviously correct: relax every edge until nothing improves. */
function bellmanFord({ w, h, cost }, start, goal) {
  const d = Array(w * h).fill(Infinity);
  d[start] = 0;
  for (let changed = true; changed; ) {
    changed = false;
    for (let c = 0; c < w * h; c++) {
      if (d[c] === Infinity) continue;
      for (const n of [c % w < w - 1 && c + 1, c % w > 0 && c - 1, c + w < w * h && c + w, c - w >= 0 && c - w]) {
        if (n !== false && cost[n] !== WALL && d[c] + cost[n] < d[n]) { d[n] = d[c] + cost[n]; changed = true; }
      }
    }
  }
  return d[goal] === Infinity ? null : d[goal];
}

const randomGrid = (w, h) => {
  const cost = Array.from({ length: w * h }, () => { const r = Math.random(); return r < 0.25 ? WALL : r < 0.45 ? MUD : ROAD; });
  cost[0] = cost[w * h - 1] = ROAD;
  return { w, h, cost };
};

test("Dijkstra and A* always find the cheapest path", () => {
  for (let i = 0; i < 300; i++) {
    const grid = randomGrid(12, 9), goal = 12 * 9 - 1, truth = bellmanFord(grid, 0, goal);
    assert.equal(search(grid, 0, goal, "dijkstra").cost, truth);
    assert.equal(search(grid, 0, goal, "astar").cost, truth);
  }
});

test("every path is connected, avoids walls and costs what it says", () => {
  for (let i = 0; i < 100; i++) {
    const grid = randomGrid(12, 9), goal = 107;
    for (const id of Object.keys(ALGORITHMS)) {
      const { path, cost } = search(grid, 0, goal, id);
      if (!path.length) continue;
      assert.equal(path[0], 0);
      assert.equal(path.at(-1), goal);
      let total = 0;
      for (let k = 1; k < path.length; k++) {
        const dx = Math.abs((path[k] % 12) - (path[k - 1] % 12));
        const dy = Math.abs(Math.floor(path[k] / 12) - Math.floor(path[k - 1] / 12));
        assert.equal(dx + dy, 1);
        assert.notEqual(grid.cost[path[k]], WALL);
        total += grid.cost[path[k]];
      }
      assert.equal(total, cost);
    }
  }
});

test("breadth-first walks through mud, Dijkstra goes round it", () => {
  const { grid, start, goal } = draw(`
    S~~G
    ....`);
  const bfs = search(grid, start, goal, "bfs"), dij = search(grid, start, goal, "dijkstra");
  assert.deepEqual([bfs.path.length, bfs.cost], [4, 11]);
  assert.deepEqual([dij.path.length, dij.cost], [6, 5]);
});

test("A* looks at no more cells than Dijkstra in the open", () => {
  const grid = { w: 20, h: 20, cost: Array(400).fill(ROAD) };
  const start = 8 * 20 + 4, goal = 12 * 20 + 15;
  assert.ok(search(grid, start, goal, "astar").visited.length < search(grid, start, goal, "dijkstra").visited.length);
});

test("no way through", () => {
  const { grid, start, goal } = draw(`
    S#G
    .#.`);
  for (const id of Object.keys(ALGORITHMS)) assert.deepEqual(search(grid, start, goal, id).path, []);
});

test("mazes can be solved corner to corner", () => {
  for (let i = 0; i < 50; i++) {
    const grid = { w: 31, h: 21, cost: maze(31, 21) };
    assert.ok(search(grid, 0, 31 * 21 - 1, "bfs").path.length > 0);
  }
});
