<p align="center"><img src="assets/banner.svg" alt="pathfinding-visualizer" width="100%"></p>

[![CI](https://github.com/oyedelemartins480-lab/pathfinding-visualizer/actions/workflows/ci.yml/badge.svg)](https://github.com/oyedelemartins480-lab/pathfinding-visualizer/actions/workflows/ci.yml) ![HTML CSS JS](https://img.shields.io/badge/HTML%20CSS%20JS-a78bfa?style=flat&labelColor=0e131b) ![canvas](https://img.shields.io/badge/canvas-a78bfa?style=flat&labelColor=0e131b) ![zero dependencies](https://img.shields.io/badge/zero%20dependencies-a78bfa?style=flat&labelColor=0e131b) [![MIT](https://img.shields.io/badge/licence-MIT-8b98a9?style=flat)](LICENSE)

Draw walls, add some mud, and see how four algorithms look for a way through. The blue cells are everywhere each one had to check.

<p align="center"><img src="assets/screenshot.png" alt="A* finding a route around a wall and a patch of mud, with checked cells in blue" width="100%"></p>

## Run it

Download the repo and open `index.html`. It works with a mouse or a finger. No build step.

- **Draw** walls and mud. Drawing over the same thing rubs it out.
- **Drag** the two markers to move the start and the goal.
- **After the first run, keep drawing.** The answer updates live, which is the best way to get a feel for it.

## One loop, four personalities

All four share the same search loop. The only difference is which cell they look at next:

| Algorithm | Looks next at | Cheapest path? |
| --- | --- | --- |
| Breadth-first | the one found earliest | Only if every cell costs the same |
| Dijkstra | the cheapest to reach so far | Yes |
| Greedy | the one that looks closest to the goal | No |
| A* | cheapest so far, plus looks closest | Yes |

In code, that difference really is one line each:

```js
bfs:      (cost, guess, steps) => steps
dijkstra: (cost)               => cost
greedy:   (cost, guess)        => guess
astar:    (cost, guess)        => cost + guess
```

Delete the guess from A* and you have Dijkstra. Delete the cost and you have Greedy.

## Try these

- **Put mud between the markers.** Each muddy cell costs 5. Breadth-first wades in; Dijkstra and A* go round if that's cheaper.
- **Build a U-shaped trap** facing the start. Greedy walks straight into it.
- **Clear the board** and compare Dijkstra with A*. Same path cost, far fewer blue cells.

## Why A* can be trusted

A* guesses the remaining distance as the number of blocks with nothing in the way. Real routes can only be longer, so the guess is never too high, and that is exactly the condition that guarantees the cheapest path.

The tests don't take it on faith. They build 300 random grids and compare Dijkstra and A* with Bellman-Ford, a slower algorithm that is hard to get wrong.

```bash
node --test
```

## Licence

MIT. See [LICENSE](LICENSE).

---

Built by [Martins Oyedele](https://wmars.live) in Lagos, Nigeria.
