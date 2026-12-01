// Ash, the castaway: movement, health, hunger and eating.
import {
  PLAYER_SPEED, PLAYER_RADIUS,
  WORLD_W, WORLD_H,
  HP_MAX, HUNGER_MAX, BERRY_FOOD,
} from './config.js';

function newPlayer() {
  return {
    x: WORLD_W / 2,
    y: WORLD_H / 2 + 60,
    vx: 0,
    vy: 0,
    facing: 1, // -1 left, 1 right — the direction the spear swings.
    hp: HP_MAX,
    maxHp: HP_MAX,
    hunger: HUNGER_MAX,
    walkPhase: 0,
    moving: false,
    spear: false,
    swing: 0, // seconds left on the current spear swing
    swingAngle: 0,
    eatFlash: 0,
    hurtFlash: 0,
  };
}

// Move with the held keys; clamp to the island; track walk phase.
function stepPlayer(player, input, dt) {
  const dxRaw = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dyRaw = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dxRaw, dyRaw);
  let dx = dxRaw;
  let dy = dyRaw;
  if (len > 0) {
    dx /= len;
    dy /= len;
    if (dx !== 0) player.facing = Math.sign(dx);
    player.walkPhase += dt * 9;
    player.moving = true;
  } else {
    player.moving = false;
  }
  player.x = Math.min(WORLD_W - 40, Math.max(40, player.x + dx * PLAYER_SPEED * dt));
  player.y = Math.min(WORLD_H - 40, Math.max(90, player.y + dy * PLAYER_SPEED * dt));
  player.vx = dx;
  player.vy = dy;
}

// Hunger drains with time; starving drains health; a full belly heals.
function tickVitals(player, dt) {
  player.hunger = Math.max(0, player.hunger - (100 / 360) * dt);
  if (player.hunger <= 0) {
    player.hp = Math.max(0, player.hp - dt * 0.12);
  } else if (player.hunger > 55 && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + dt * 0.06);
  }
  if (player.eatFlash > 0) player.eatFlash -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
}

// Eat one berry: +30 hunger, only when hungry and berries are held.
function eatOneBerry(player, inv) {
  if (inv.berry <= 0) return 'No berries — gather from a bush.';
  if (player.hunger >= HUNGER_MAX) return 'Already full.';
  inv.berry -= 1;
  player.hunger = Math.min(HUNGER_MAX, player.hunger + BERRY_FOOD);
  player.eatFlash = 0.6;
  return null;
}

function harmPlayer(player, amount) {
  player.hp = Math.max(0, player.hp - amount);
  player.hurtFlash = 0.5;
}

function deadYet(player) {
  return player.hp <= 0;
}

function heroRadius() {
  return PLAYER_RADIUS;
}

export {
  newPlayer, stepPlayer, tickVitals, eatOneBerry,
  harmPlayer, deadYet, heroRadius,
};
