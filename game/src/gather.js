// Gathering: hold E (or hold the mouse) near a node to chop, mine or
// pick. Each finished gather gives +1 with instant on-screen feedback.
import { GATHER_RANGE, GATHER_SECONDS } from './config.js';
import { closestNode, spawnFloat } from './world.js';

const HARVEST_LABEL = { tree: 'WOOD', stone: 'STONE', bush: 'BERRY' };
const HARVEST_VERB = { tree: 'Chopping', stone: 'Mining', bush: 'Picking' };

function newGather() {
  return { target: null, progress: 0 };
}

// Keep the current target while the key is held and a node is in range;
// finish the gather and pay out when the ring fills.
function tickGather(gather, world, player, inv, holding, dt, sfx) {
  if (!holding) {
    gather.target = null;
    gather.progress = 0;
    return;
  }
  const node = closestNode(world, player.x, player.y, GATHER_RANGE);
  if (!node) {
    gather.target = null;
    gather.progress = 0;
    return;
  }
  if (gather.target !== node) {
    gather.target = node;
    gather.progress = 0;
  }
  gather.progress += dt / GATHER_SECONDS;
  if (gather.progress < 1) return;
  node.amount -= 1;
  const label = HARVEST_LABEL[node.kind];
  if (node.kind === 'tree') inv.wood += 1;
  else if (node.kind === 'stone') inv.stone += 1;
  else inv.berry += 1;
  spawnFloat(world, node.x, node.y - 34, `+1 ${label}`, '#ffe9a8');
  if (sfx) sfx.pickup();
  gather.progress = 0;
  if (node.amount <= 0) gather.target = null;
}

// What the HUD prompt should say right now.
function gatherHint(gather, world, player) {
  const node = closestNode(world, player.x, player.y, GATHER_RANGE);
  if (!node) return null;
  if (gather.target === node && gather.progress > 0) {
    return `${HARVEST_VERB[node.kind]}… ${Math.round(gather.progress * 100)}%`;
  }
  const what = node.kind === 'tree' ? 'tree' : node.kind === 'stone' ? 'stone' : 'berries';
  return `Hold E — ${HARVEST_VERB[node.kind]} ${what}`;
}

export { HARVEST_LABEL, HARVEST_VERB, newGather, tickGather, gatherHint };
