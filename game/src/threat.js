// Ember wolves: they hunt at night, prowl outside the campfire's
// light, chew through walls, and bite. Dawn sends them fleeing.
import {
  WOLF_HP, WOLF_SPEED, WOLF_BITE_SECONDS, WOLVES_PER_NIGHT,
  SPEAR_RANGE, SPEAR_ARC, WORLD_W, WORLD_H,
} from './config.js';
import { insideFirelight } from './craft.js';
import { spawnFloat, dropItem } from './world.js';
import { harmPlayer } from './player.js';

function newPack() {
  return { list: [], spawnedNight: 0, biteTimer: 0 };
}

// How many wolves tonight, by night number (night 1 = Day 1's night).
function packSize(day) {
  return WOLVES_PER_NIGHT[Math.min(day, WOLVES_PER_NIGHT.length - 1)] ?? 2;
}

// Spawn tonight's pack at the treeline, just out of sight.
function spawnPack(wolves, world, player, day, rng) {
  const count = packSize(day);
  for (let i = 0; i < count; i++) {
    const side = Math.floor(rng() * 4);
    let x;
    let y;
    if (side === 0) { x = 60 + rng() * (WORLD_W - 120); y = 110; }
    else if (side === 1) { x = 60 + rng() * (WORLD_W - 120); y = WORLD_H - 60; }
    else if (side === 2) { x = 60; y = 140 + rng() * (WORLD_H - 260); }
    else { x = WORLD_W - 60; y = 140 + rng() * (WORLD_H - 260); }
    wolves.list.push({
      x, y, hp: WOLF_HP, state: 'hunt', bite: 0,
      chewTarget: null, chew: 0, phase: rng() * Math.PI * 2, speed: WOLF_SPEED * (0.9 + rng() * 0.25),
    });
  }
  wolves.spawnedNight = day;
  return count;
}

function closestWall(world, x, y, range) {
  let best = null;
  let bestD = range * range;
  for (const w of world.walls) {
    const d = (w.x - x) ** 2 + (w.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

function tickWolves(wolves, world, player, dt, sfx) {
  for (const wolf of wolves.list) {
    wolf.phase += dt * 6;
    if (wolf.bite > 0) wolf.bite -= dt;
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    if (wolf.state === 'flee') {
      wolf.x -= ux * wolf.speed * 1.4 * dt;
      wolf.y -= uy * wolf.speed * 1.4 * dt;
      // A hit wolf runs off, then works up the nerve to come back.
      wolf.flee = (wolf.flee ?? 1.5) - dt;
      if (wolf.flee <= 0) wolf.state = 'hunt';
      continue;
    }

    // A lit campfire holds wolves at the edge of its light: they prowl
    // the rim instead of charging in.
    if (insideFirelight(world, wolf.x, wolf.y)) {
      wolf.state = 'prowl';
      const cx = world.campfire.x;
      const cy = world.campfire.y;
      const cd = Math.hypot(wolf.x - cx, wolf.y - cy) || 1;
      const tx = cx + ((wolf.x - cx) / cd) * 290;
      const ty = cy + ((wolf.y - cy) / cd) * 290;
      wolf.x += (tx - wolf.x) * dt * 0.8;
      wolf.y += (ty - wolf.y) * dt * 0.8;
      continue;
    }
    wolf.state = 'hunt';

    // A wall in the way gets chewed, not walked through.
    const wall = closestWall(world, wolf.x, wolf.y, 46);
    if (wall && dist > 60) {
      wolf.chewTarget = wall;
      wolf.chew += dt;
      if (wolf.chew > 1.1) {
        wolf.chew = 0;
        wall.hp -= 1;
        if (sfx) sfx.chew();
        if (wall.hp <= 0) {
          world.walls.splice(world.walls.indexOf(wall), 1);
          spawnFloat(world, wall.x, wall.y - 24, 'WALL DOWN!', '#ff7a6b');
          wolf.chewTarget = null;
        }
      }
      continue;
    }
    wolf.chewTarget = null;

    // Close enough to bite.
    if (dist < 42) {
      if (wolf.bite <= 0) {
        wolf.bite = WOLF_BITE_SECONDS;
        harmPlayer(player, 1);
        spawnFloat(world, player.x, player.y - 40, '-1 HP', '#ff7a6b');
        if (sfx) sfx.bite();
      }
      continue;
    }
    wolf.x += ux * wolf.speed * dt;
    wolf.y += uy * wolf.speed * dt;
  }
  wolves.list = wolves.list.filter((w) => w.hp > 0);
}

// The spear swing: hits every wolf in front of Ash, in range and arc.
function spearStrike(wolves, world, player, sfx) {
  let hits = 0;
  const dir = player.facing;
  for (const wolf of wolves.list) {
    const dx = wolf.x - player.x;
    const dy = wolf.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > SPEAR_RANGE + 18) continue;
    const angle = Math.atan2(dy, dx);
    const facingAngle = dir === 1 ? 0 : Math.PI;
    let diff = Math.abs(angle - facingAngle);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    if (diff > SPEAR_ARC / 2 + 0.35) continue;
    wolf.hp -= 1;
    hits += 1;
    spawnFloat(world, wolf.x, wolf.y - 26, 'HIT!', '#ffd23e');
    if (wolf.hp <= 0) {
      dropItem(world, wolf.x, wolf.y, 'pelt');
      spawnFloat(world, wolf.x, wolf.y - 44, '+1 PELT', '#ffb347');
    } else {
      // A hit that doesn't kill sends the wolf running — it stops
      // being a threat for a moment (and stops carrying a tag).
      wolf.state = 'flee';
      wolf.flee = 1.5;
    }
  }
  if (hits > 0 && sfx) sfx.hit();
  return hits;
}

function scatterPack(wolves) {
  for (const wolf of wolves.list) wolf.state = 'flee';
}

export {
  newPack, packSize, spawnPack,
  tickWolves, spearStrike, scatterPack,
};
