// Crafting: campfire, palisade wall and spear. One pile of wood cannot
// be all three at once — that trade-off is the game's central choice.
import { COSTS, CAMPFIRE_LIGHT_RADIUS } from './config.js';
import { addWall, addFloat } from './world.js';

function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => inv[k] >= v);
}

function pay(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

function costText(cost) {
  return Object.entries(cost)
    .map(([k, v]) => `${v} ${k.toUpperCase()}`)
    .join(' + ');
}

export function craftCampfire(state, sfx) {
  const { world, player, inv } = state;
  if (world.campfire) return 'Campfire already built.';
  if (!canAfford(inv, COSTS.campfire)) {
    return `Campfire needs ${costText(COSTS.campfire)}.`;
  }
  pay(inv, COSTS.campfire);
  world.campfire = { x: player.x + 52 * player.facing, y: player.y + 26, lit: true, flame: 0 };
  addFloat(world, world.campfire.x, world.campfire.y - 30, 'CAMPFIRE LIT', '#ffb347');
  if (sfx) sfx.craft();
  return null;
}

export function craftWall(state, sfx) {
  const { world, player, inv } = state;
  if (!canAfford(inv, COSTS.wall)) {
    return `Wall needs ${costText(COSTS.wall)}.`;
  }
  pay(inv, COSTS.wall);
  // Walls grow sideways from the first segment, so a row forms in front
  // of where Ash stands.
  const base = world.walls.length === 0
    ? { x: player.x, y: player.y - 52 }
    : world.walls[world.walls.length - 1];
  const seg = addWall(world, base.x + (world.walls.length === 0 ? 0 : 44), base.y);
  addFloat(world, seg.x, seg.y - 30, 'WALL RAISED', '#d8b58a');
  if (sfx) sfx.craft();
  return null;
}

export function craftSpear(state, sfx) {
  const { player, inv } = state;
  if (player.spear) return 'Spear already crafted.';
  if (!canAfford(inv, COSTS.spear)) {
    return `Spear needs ${costText(COSTS.spear)}.`;
  }
  pay(inv, COSTS.spear);
  player.spear = true;
  if (sfx) sfx.craft();
  return null;
}

// Is this point inside the campfire's safe light?
export function inFirelight(world, x, y) {
  if (!world.campfire || !world.campfire.lit) return false;
  const d = Math.hypot(world.campfire.x - x, world.campfire.y - y);
  return d < CAMPFIRE_LIGHT_RADIUS;
}

export function craftHint(inv) {
  return [
    { key: '1', name: 'Campfire', cost: costText(COSTS.campfire), ok: canAfford(inv, COSTS.campfire), built: false },
    { key: '2', name: 'Wall', cost: costText(COSTS.wall), ok: canAfford(inv, COSTS.wall), built: false },
    { key: '3', name: 'Spear', cost: costText(COSTS.spear), ok: canAfford(inv, COSTS.spear), built: false },
  ];
}
