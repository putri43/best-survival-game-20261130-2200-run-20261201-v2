// Crafting: campfire, palisade wall and spear. One pile of wood cannot
// be all three at once — that trade-off is the game's central choice.
import { COSTS, CAMPFIRE_LIGHT_RADIUS } from './config.js';
import { raiseWall, spawnFloat } from './world.js';

function affordable(inv, cost) {
  return Object.entries(cost).every(([key, value]) => inv[key] >= value);
}

function spend(inv, cost) {
  for (const [key, value] of Object.entries(cost)) inv[key] -= value;
}

function costLabel(cost) {
  return Object.entries(cost)
    .map(([key, value]) => `${value} ${key.toUpperCase()}`)
    .join(' + ');
}

function buildCampfire(state, sfx) {
  const { world, player, inv } = state;
  if (world.campfire) return 'Campfire already built.';
  if (!affordable(inv, COSTS.campfire)) {
    return `Campfire needs ${costLabel(COSTS.campfire)}.`;
  }
  spend(inv, COSTS.campfire);
  world.campfire = { x: player.x + 52 * player.facing, y: player.y + 26, lit: true, flame: 0 };
  spawnFloat(world, world.campfire.x, world.campfire.y - 30, 'CAMPFIRE LIT', '#ffb347');
  if (sfx) sfx.craft();
  return null;
}

function buildWall(state, sfx) {
  const { world, player, inv } = state;
  if (!affordable(inv, COSTS.wall)) {
    return `Wall needs ${costLabel(COSTS.wall)}.`;
  }
  spend(inv, COSTS.wall);
  // Walls grow sideways from the first segment, so a row forms in front
  // of where Ash stands.
  const base = world.walls.length === 0
    ? { x: player.x, y: player.y - 52 }
    : world.walls[world.walls.length - 1];
  const seg = raiseWall(world, base.x + (world.walls.length === 0 ? 0 : 44), base.y);
  spawnFloat(world, seg.x, seg.y - 30, 'WALL RAISED', '#d8b58a');
  if (sfx) sfx.craft();
  return null;
}

function buildSpear(state, sfx) {
  const { player, inv } = state;
  if (player.spear) return 'Spear already crafted.';
  if (!affordable(inv, COSTS.spear)) {
    return `Spear needs ${costLabel(COSTS.spear)}.`;
  }
  spend(inv, COSTS.spear);
  player.spear = true;
  if (sfx) sfx.craft();
  return null;
}

// Is this point inside the campfire's safe light?
function insideFirelight(world, x, y) {
  if (!world.campfire || !world.campfire.lit) return false;
  const d = Math.hypot(world.campfire.x - x, world.campfire.y - y);
  return d < CAMPFIRE_LIGHT_RADIUS;
}

function craftOptions(inv) {
  const rows = [
    { key: '1', name: 'Campfire', cost: costLabel(COSTS.campfire), ok: affordable(inv, COSTS.campfire) },
    { key: '2', name: 'Wall', cost: costLabel(COSTS.wall), ok: affordable(inv, COSTS.wall) },
    { key: '3', name: 'Spear', cost: costLabel(COSTS.spear), ok: affordable(inv, COSTS.spear) },
  ];
  return rows.map((row) => ({ ...row, built: false }));
}

export {
  buildCampfire, buildWall, buildSpear,
  insideFirelight, craftOptions,
};
