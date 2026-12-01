// The island: resource nodes, the campfire, palisade walls, dropped
// loot and floating pickup text. The layout is fixed by the seed.
//
// v2: the zoomed camera shows a smaller patch of island, so v2 packs
// more nodes into the world AND guarantees a cluster around the camp
// clearing (880, 540) — the staged shots all happen there, and a
// bare clearing reads as an empty game.
import { WORLD_W, WORLD_H, NODE_COUNTS, WALL_HP } from './config.js';
import { makeRng, randInt } from './random.js';

const MARGIN = 90;
// Camp clearing centre — the heart of every staged shot.
const CAMP_X = 880;
const CAMP_Y = 540;

// Scatter nodes so none sits on the beach ring or on another node.
function scatter(rng, count, taken) {
  const nodes = [];
  let guard = 0;
  while (nodes.length < count && guard++ < 4000) {
    const x = randInt(rng, MARGIN, WORLD_W - MARGIN);
    const y = randInt(rng, MARGIN + 60, WORLD_H - MARGIN);
    if (taken.some((t) => (t.x - x) ** 2 + (t.y - y) ** 2 < 80 * 80)) continue;
    const node = { x, y, amount: 3, sway: rng() * Math.PI * 2 };
    taken.push(node);
    nodes.push(node);
  }
  return nodes;
}

// A few nodes planted close to the camp on purpose: the player gathers
// here first, and the cover shot wants trees and berries in frame.
function campCluster(rng, taken) {
  const spots = [
    { dx: -260, dy: -150, kind: 'tree' },
    { dx: 250, dy: -120, kind: 'tree' },
    { dx: -300, dy: 120, kind: 'stone' },
    { dx: 280, dy: 140, kind: 'bush' },
    { dx: -180, dy: 190, kind: 'bush' },
    { dx: 190, dy: -190, kind: 'stone' },
  ];
  const out = [];
  for (const s of spots) {
    const x = CAMP_X + s.dx + Math.floor(rng() * 40) - 20;
    const y = CAMP_Y + s.dy + Math.floor(rng() * 40) - 20;
    if (taken.some((t) => (t.x - x) ** 2 + (t.y - y) ** 2 < 80 * 80)) continue;
    const node = { x, y, amount: 3, sway: rng() * Math.PI * 2, kind: s.kind };
    taken.push(node);
    out.push(node);
  }
  return out;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const taken = [];
  const cluster = campCluster(rng, taken);
  const trees = [
    ...scatter(rng, NODE_COUNTS.tree, taken).map((n) => ({ ...n, kind: 'tree' })),
    ...cluster.filter((n) => n.kind === 'tree'),
  ];
  const stones = [
    ...scatter(rng, NODE_COUNTS.stone, taken).map((n) => ({ ...n, kind: 'stone' })),
    ...cluster.filter((n) => n.kind === 'stone'),
  ];
  const bushes = [
    ...scatter(rng, NODE_COUNTS.bush, taken).map((n) => ({ ...n, kind: 'bush' })),
    ...cluster.filter((n) => n.kind === 'bush'),
  ];
  return {
    seed,
    trees,
    stones,
    bushes,
    campfire: null,
    walls: [],
    loot: [],
    floats: [],
    // Pre-rolled ground speckles so the terrain never shimmers between frames.
    speckles: Array.from({ length: 340 }, () => ({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: 1 + rng() * 2.6,
      shade: rng(),
    })),
    ash: Array.from({ length: 110 }, () => ({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      s: 0.6 + rng() * 1.6,
      drift: 8 + rng() * 22,
    })),
  };
}

// Every node of every kind, for gather scans.
export function allNodes(world) {
  return [...world.trees, ...world.stones, ...world.bushes];
}

// A node with resources left, nearest to (x, y), within range — or null.
export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range * range;
  for (const node of allNodes(world)) {
    if (node.amount <= 0) continue;
    const d = (node.x - x) ** 2 + (node.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

// Regrow one unit on a depleted node now and then, so the island never
// runs dry before Day 4.
export function regrow(world, rng, dt) {
  if (rng() > dt * 0.02) return;
  const depleted = allNodes(world).filter((n) => n.amount < 3);
  if (depleted.length === 0) return;
  depleted[Math.floor(rng() * depleted.length)].amount += 1;
}

export function addWall(world, x, y) {
  const wall = { x, y, hp: WALL_HP, maxHp: WALL_HP };
  world.walls.push(wall);
  return wall;
}

export function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color ?? '#ffe9a8', life: 1.4, maxLife: 1.4 });
}

export function updateFloats(world, dt) {
  for (const f of world.floats) {
    f.life -= dt;
    f.y -= 26 * dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
}

export function dropLoot(world, x, y, kind) {
  world.loot.push({ x, y, kind, bob: 0 });
}
