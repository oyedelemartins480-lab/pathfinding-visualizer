(() => {
  const { ALGORITHMS, search, maze, WALL, ROAD, MUD } = Pathfinding;
  const $ = (id) => document.getElementById(id);
  const canvas = $("grid"), ctx = canvas.getContext("2d");
  const css = getComputedStyle(document.documentElement);
  const C = Object.fromEntries(["cell", "wall", "mud", "seen", "path", "blue"].map((k) => [k, css.getPropertyValue(`--${k}`).trim()]));
  const ABOUT = {
    bfs: "Spreads out evenly. Fewest steps, but it can't tell road from mud.",
    dijkstra: "Spreads by cost. Always finds the cheapest way, and checks everything nearby first.",
    greedy: "Runs straight at the goal. Quick, and easily fooled by a dead end.",
    astar: "Dijkstra with a sense of direction. Cheapest way, less looking around.",
  };

  let grid, start, goal, size, result = null, shown = 0, raf = 0, algo = "astar", brush = "wall";

  function build() {
    const portrait = innerWidth < 640;
    const w = portrait ? 17 : 39, h = portrait ? 19 : 21;
    if (!grid || grid.w !== w || grid.h !== h) {
      grid = { w, h, cost: Array(w * h).fill(ROAD) };
      start = Math.floor(h / 2) * w + 2;
      goal = Math.floor(h / 2) * w + w - 3;
      result = null;
    }
    const box = canvas.parentElement;
    size = Math.max(8, Math.floor(Math.min(box.clientWidth / w, box.clientHeight / h)));
    const dpr = devicePixelRatio || 1;
    canvas.style.width = `${size * w}px`;
    canvas.style.height = `${size * h}px`;
    canvas.width = size * w * dpr;
    canvas.height = size * h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  const at = (c) => [(c % grid.w) * size, Math.floor(c / grid.w) * size];

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const seen = new Set(result ? result.visited.slice(0, shown) : []);
    grid.cost.forEach((cost, c) => {
      const [x, y] = at(c);
      ctx.fillStyle = cost === WALL ? C.wall : cost === MUD ? C.mud : C.cell;
      ctx.fillRect(x, y, size - 1, size - 1);
      if (seen.has(c)) {
        ctx.globalAlpha = cost === MUD ? 0.6 : 1;
        ctx.fillStyle = C.seen;
        ctx.fillRect(x, y, size - 1, size - 1);
        ctx.globalAlpha = 1;
      }
    });
    if (result && shown > result.visited.length && result.path.length) {
      const upto = result.path.slice(0, shown - result.visited.length + 1);
      ctx.beginPath();
      upto.forEach((c, i) => { const [x, y] = at(c); ctx[i ? "lineTo" : "moveTo"](x + size / 2, y + size / 2); });
      Object.assign(ctx, { strokeStyle: C.path, lineWidth: size * 0.36, lineCap: "round", lineJoin: "round" });
      ctx.stroke();
    }
    marker(start, C.blue, false);
    marker(goal, C.path, true);
  }

  function marker(c, colour, ring) {
    const [x, y] = at(c);
    const circle = (r, fill) => { ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); };
    circle(size * 0.48, "#fff");
    circle(size * 0.4, colour);
    if (ring) circle(size * 0.18, "#fff");
  }

  function report() {
    const { visited, path, cost } = result;
    $("status").innerHTML = path.length
      ? `<b>${ALGORITHMS[algo].name}</b> checked <b>${visited.length}</b> cells. The path is <b>${path.length - 1}</b> steps and costs <b>${cost}</b>.`
      : "There is no way through. Rub out a wall and try again.";
  }

  function solve(animate) {
    cancelAnimationFrame(raf);
    result = search(grid, start, goal, algo);
    const end = result.visited.length + result.path.length;
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) { shown = end; draw(); report(); return; }
    shown = 0;
    const perFrame = Math.max(1, result.visited.length / 110);
    const tick = () => {
      shown = Math.min(end, shown + (shown < result.visited.length ? perFrame : 1));
      draw();
      if (shown < end) raf = requestAnimationFrame(tick); else report();
    };
    tick();
  }

  // After the first run, drawing updates the answer live.
  const edited = () => { if (result) solve(false); else draw(); };

  let drag = null, last = null;
  const cellAt = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / size), y = Math.floor((e.clientY - r.top) / size);
    return x < 0 || y < 0 || x >= grid.w || y >= grid.h ? null : y * grid.w + x;
  };

  /** Fill the gap between two pointer events, so a fast stroke leaves no holes. */
  function between(a, b) {
    let [x0, y0, x1, y1] = [a % grid.w, Math.floor(a / grid.w), b % grid.w, Math.floor(b / grid.w)];
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    return Array.from({ length: n + 1 }, (_, i) => Math.round(y0 + ((y1 - y0) * i) / n) * grid.w + Math.round(x0 + ((x1 - x0) * i) / n));
  }

  canvas.onpointerdown = (e) => {
    const c = cellAt(e);
    if (c === null) return;
    cancelAnimationFrame(raf);
    canvas.setPointerCapture(e.pointerId);
    const paint = { wall: WALL, mud: MUD, erase: ROAD }[brush];
    drag = c === start ? "start" : c === goal ? "goal" : grid.cost[c] === paint ? ROAD : paint;
    last = c;
    canvas.onpointermove(e);
  };
  canvas.onpointermove = (e) => {
    const c = cellAt(e);
    if (drag === null || c === null) return;
    if (drag === "start" || drag === "goal") {
      if (grid.cost[c] === WALL || c === start || c === goal) return;
      if (drag === "start") start = c; else goal = c;
    } else {
      for (const k of between(last, c)) if (k !== start && k !== goal) grid.cost[k] = drag;
      last = c;
    }
    edited();
  };
  canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };

  function segment(id, options, current, pick) {
    const buttons = Object.entries(options).map(([key, html]) => {
      const b = document.createElement("button");
      b.innerHTML = html;
      b.setAttribute("role", "radio");
      b.onclick = () => { for (const o of buttons) o.setAttribute("aria-checked", o === b); pick(key); };
      b.setAttribute("aria-checked", key === current);
      return b;
    });
    $(id).append(...buttons);
  }
  const choose = (key) => { algo = key; $("about").textContent = ABOUT[key]; if (result) solve(true); };
  segment("algo", Object.fromEntries(Object.entries(ALGORITHMS).map(([k, v]) => [k, v.name])), algo, choose);
  segment("brush", { wall: '<i style="background:var(--wall)"></i>Wall', mud: '<i style="background:var(--mud)"></i>Mud ×5', erase: '<i style="background:var(--cell)"></i>Erase' }, brush, (k) => { brush = k; });

  const fresh = (message) => { cancelAnimationFrame(raf); result = null; $("status").textContent = message; draw(); };
  $("go").onclick = () => solve(true);
  $("clear").onclick = () => { grid.cost.fill(ROAD); fresh("Cleared."); };
  $("maze").onclick = () => {
    grid.cost = maze(grid.w, grid.h);
    start = 0; goal = grid.w * grid.h - 1;
    fresh("Press Find path to solve it.");
  };
  addEventListener("resize", build);

  // Used for the README screenshots.
  window.__demo = (key) => {
    const { w, h } = grid, put = (x, y, v) => { if (x >= 0 && y >= 0 && x < w && y < h) grid.cost[y * w + x] = v; };
    const m = Math.floor(w * 0.62);
    for (let y = 2; y < h - 4; y++) put(m, y, WALL);
    for (let x = Math.floor(w * 0.4); x < m; x++) put(x, 2, WALL);
    for (let y = 8; y < h; y++) for (let x = Math.floor(w * 0.3); x < Math.floor(w * 0.45); x++) put(x, y, MUD);
    grid.cost[start] = grid.cost[goal] = ROAD;
    [...$("algo").children][Object.keys(ALGORITHMS).indexOf(key)].click();
    solve(false);
  };

  $("about").textContent = ABOUT[algo];
  build();
})();
