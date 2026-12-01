// Cinderwild — the valley: terrain, ponds, and everything the player gathers.
// Generation is deterministic from a seed; resource nodes carry their own hit
// points so chopping, mining and picking all wear a node down the same way.
import { CONFIG } from './config.js';
import { makeRng, range } from './random.js';

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    fibers: [],
    ponds: [],
    structures: [], // campfires, shelters, spike traps the player builds
    grassTufts: [],
  };
  const margin = 90;
  const w = CONFIG.worldWidth;
  const h = CONFIG.worldHeight;

  for (let i = 0; i < CONFIG.pondCount; i++) {
    world.ponds.push({
      x: range(rng, 300, w - 300),
      y: range(rng, 300, h - 300),
      rx: range(rng, 110, 190),
      ry: range(rng, 70, 120),
    });
  }
  const inPond = (x, y) =>
    world.ponds.some((p) => {
      const dx = (x - p.x) / (p.rx + 40);
      const dy = (y - p.y) / (p.ry + 40);
      return dx * dx + dy * dy < 1;
    });
  const scatter = (count, minGap, place) => {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 30) {
      tries++;
      const x = range(rng, margin, w - margin);
      const y = range(rng, margin, h - margin);
      if (inPond(x, y)) continue;
      if (Math.abs(x - w / 2) < 120 && Math.abs(y - h / 2) < 120) continue; // spawn clearing
      place(x, y);
      placed++;
    }
  };
  scatter(CONFIG.treeCount, 0, (x, y) =>
    world.trees.push({ x, y, hits: CONFIG.treeHits, maxHits: CONFIG.treeHits, kind: 'pine', sway: rng() * Math.PI * 2 }),
  );
  scatter(CONFIG.rockCount, 0, (x, y) =>
    world.rocks.push({ x, y, hits: CONFIG.rockHits, maxHits: CONFIG.rockHits, size: range(rng, 16, 30) }),
  );
  scatter(CONFIG.bushCount, 0, (x, y) =>
    world.bushes.push({ x, y, hits: 1, maxHits: 1, berries: CONFIG.bushBerries }),
  );
  scatter(CONFIG.fiberCount, 0, (x, y) =>
    world.fibers.push({ x, y, hits: 1, maxHits: 1 }),
  );
  for (let i = 0; i < 500; i++) {
    world.grassTufts.push({ x: range(rng, 20, w - 20), y: range(rng, 20, h - 20), s: range(rng, 0.6, 1.4) });
  }
  return world;
}

// The nearest gatherable node inside interact range of (x, y), or null.
export function nearestNode(world, x, y) {
  let best = null;
  let bestD = CONFIG.interactRange;
  const consider = (list, type) => {
    for (const n of list) {
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) {
        bestD = d;
        best = { node: n, type };
      }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  consider(world.fibers, 'fiber');
  return best;
}

export function removeNode(world, hit) {
  const list =
    hit.type === 'tree' ? world.trees
    : hit.type === 'rock' ? world.rocks
    : hit.type === 'bush' ? world.bushes
    : world.fibers;
  const i = list.indexOf(hit.node);
  if (i >= 0) list.splice(i, 1);
}
