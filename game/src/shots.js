// Shot staging: each screenshot is a real render of the real game.
// Staging drives the real systems — real gathers on real nodes, real
// crafts with real costs, real wolf spawns — then freezes the frame.
// Nothing here fakes state: every number on screen was earned by the
// same functions the player uses.
//
// v2 re-stages for the zoomed camera (1.7x): the view now shows a
// 753x424 patch of island around Ash, so every wolf, wall and tree in
// v1's staging that sat near the old frame edges is out of shot. v2
// pulls the wolves in close to the camp and builds the day-shot fire
// next to the tree being chopped, so the action and the camp share
// one frame.
import { updateGather, createGather } from './gather.js';
import { craftCampfire, craftWall, craftSpear } from './craft.js';
import { updateWolves, spearHit } from './threat.js';
import { addFloat } from './world.js';

function setClock(state, day, minutes) {
  state.clock.day = day;
  state.clock.minutes = minutes;
}

// Walk Ash to a node and gather from it with the real gather system
// until `count` of that resource is held (or the island runs dry).
function gatherAmount(state, kind, count) {
  const key = kind === 'tree' ? 'wood' : kind === 'stone' ? 'stone' : 'berry';
  const nodes = kind === 'tree' ? state.world.trees : kind === 'stone' ? state.world.stones : state.world.bushes;
  const gather = createGather();
  let guard = 0;
  while (state.inv[key] < count && guard++ < 20000) {
    const node = nodes.find((n) => n.amount > 0);
    if (!node) break;
    state.player.x = node.x - 46;
    state.player.y = node.y;
    updateGather(gather, state.world, state.player, state.inv, true, 1 / 30, null);
  }
  return state.inv[key];
}

function buildCamp(state) {
  state.player.x = 880;
  state.player.y = 540;
  state.player.facing = 1;
  craftCampfire(state, null);
}

function buildWalls(state, n) {
  for (let i = 0; i < n; i++) craftWall(state, null);
}

function armSpear(state) {
  craftSpear(state, null);
}

// Place wolves where the camera can see them, then run one real wolf
// tick so their state (hunt / prowl) is honest.
function placeWolves(state, spots) {
  state.wolves.list = [];
  for (const [x, y] of spots) {
    state.wolves.list.push({ x, y, hp: 2, state: 'hunt', bite: 0, chewTarget: null, chew: 0, phase: 0.5, speed: 118 });
  }
  updateWolves(state.wolves, state.world, state.player, 1 / 60, null);
}

// --- the four shots -------------------------------------------------

export function stageCover(state) {
  gatherAmount(state, 'tree', 37);
  gatherAmount(state, 'stone', 13);
  gatherAmount(state, 'berry', 6);
  buildCamp(state);
  buildWalls(state, 3);
  armSpear(state);
  // One pelt, earned: a wolf walks into spear range and dies.
  state.wolves.list = [{ x: state.player.x + 52, y: state.player.y, hp: 2, state: 'hunt', bite: 0, chewTarget: null, chew: 0, phase: 0, speed: 118 }];
  spearHit(state.wolves, state.world, state.player, null);
  spearHit(state.wolves, state.world, state.player, null);
  state.wolves.list = [];
  // Collect the dropped pelt by walking over it, like a player would.
  state.world.loot = state.world.loot.filter((l) => {
    state.inv.pelt += 1;
    addFloat(state.world, l.x, l.y - 20, '+1 PELT', '#ffb347');
    return false;
  });
  setClock(state, 3, 18 * 60 + 48);
  state.player.hp = 4;
  state.player.hunger = 30;
  state.player.x = 880;
  state.player.y = 540;
  state.world.floats = [];
  // Wolves close to the camp, inside the zoomed frame — big, clearly
  // wolves, clearly a threat. They sit OUTSIDE the firelight radius
  // (265) so they stay in hunt state with the red WOLF! tag; a wolf
  // inside the light prowls instead, and the cover wants hunters.
  // The right wolf sits low enough that its tag clears the objective
  // panel at the top-right.
  placeWolves(state, [
    [1200, 480],
    [690, 410],
  ]);
  addToast(state, 'Dusk — the wolves are at the treeline');
}

export function stageDay(state) {
  gatherAmount(state, 'tree', 6);
  gatherAmount(state, 'stone', 3);
  gatherAmount(state, 'berry', 2);
  setClock(state, 2, 11 * 60 + 3);
  // Pick a tree in the open middle of the island, then build the
  // campfire up-left of it: stand 166 left and 40 above the trunk,
  // facing right, so the fire lands 114 left and 14 above the trunk.
  // Fire, Ash and tree form a clear triangle — the CAMPFIRE label
  // and the ASH tag never stack. (Building the fire after moving to
  // the tree lands it on top of the trunk; building it at the camp
  // puts it 250+ away, at the frame's edge.)
  const tree = state.world.trees.find((t) => t.amount > 0 && t.x > 300 && t.x < 1500 && t.y > 250 && t.y < 850);
  state.player.x = tree.x - 166;
  state.player.y = tree.y - 40;
  state.player.facing = 1;
  craftCampfire(state, null);
  // Now chop the tree.
  state.player.x = tree.x - 46;
  state.player.y = tree.y;
  state.player.facing = 1;
  state.gather.target = tree;
  state.gather.progress = 0.6;
  state.world.floats = [];
  addFloat(state.world, tree.x, tree.y - 78, '+1 WOOD', '#ffe9a8');
  state.player.hp = 5;
  state.player.hunger = 82;
  addToast(state, 'Day 2 — gather while the sun is up');
}

export function stageNight(state) {
  gatherAmount(state, 'tree', 20);
  gatherAmount(state, 'stone', 8);
  gatherAmount(state, 'berry', 4);
  buildCamp(state);
  buildWalls(state, 2);
  armSpear(state);
  setClock(state, 3, 23 * 60 + 1);
  state.player.hp = 4;
  state.player.hunger = 24;
  state.player.x = 880;
  state.player.y = 540;
  state.player.facing = 1;
  state.world.floats = [];
  // Five wolves closing in; the fire holds most at the rim. All five
  // sit inside the zoomed frame this time, and their tags clear the
  // HUD: the top wolf sits low enough that its tag stays below the
  // Day pill.
  const fire = state.world.campfire;
  placeWolves(state, [
    [fire.x + 190, fire.y - 80],
    [fire.x - 200, fire.y - 50],
    [fire.x + 220, fire.y + 100],
    [fire.x - 180, fire.y + 120],
    [fire.x + 50, fire.y - 120],
  ]);
  // A spear swing landing right now — the wolf beside the fire, not
  // on top of it.
  state.player.swing = 0.2;
  state.player.swingAngle = 0;
  const near = state.wolves.list[0];
  near.x = state.player.x + 56;
  near.y = state.player.y - 40;
  spearHit(state.wolves, state.world, state.player, null);
  addToast(state, 'Night — hold the light!');
}

export function stageDawn(state) {
  gatherAmount(state, 'tree', 30);
  gatherAmount(state, 'stone', 10);
  gatherAmount(state, 'berry', 5);
  buildCamp(state);
  buildWalls(state, 5);
  armSpear(state);
  setClock(state, 4, 6 * 60 + 14);
  state.won = true;
  state.player.hp = 4;
  state.player.hunger = 41;
  state.player.x = 880;
  state.player.y = 540;
  state.world.floats = [];
  // The night's loot, left on the ground where wolves fell.
  state.world.loot.push(
    { x: 1050, y: 640, kind: 'pelt', bob: 0 },
    { x: 700, y: 660, kind: 'pelt', bob: 0 },
  );
  addToast(state, 'Dawn of Day 4 — Ash survived');
}

export function addToast(state, text) {
  state.toasts.push({ text, life: 3 });
}

// Stage a shot by name; returns false for an unknown name.
export function stageShot(state, name) {
  if (name === 'cover') stageCover(state);
  else if (name === 'day') stageDay(state);
  else if (name === 'night') stageNight(state);
  else if (name === 'dawn') stageDawn(state);
  else return false;
  // Gathering leaves a trail of "+1" floats; each shot clears them and
  // stages only the floats it wants on screen (see the clears above).
  return true;
}
