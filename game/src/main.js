// Emberfall Isle v2 — the loop: input, the day-night update, the render.
// Play with WASD/arrows + mouse. Survive to dawn of Day 4.
import { VIEW_W, VIEW_H, SPEAR_SECONDS } from './config.js';
import { makeRng } from './random.js';
import { createWorld, regrow, updateFloats, addFloat } from './world.js';
import { createPlayer, movePlayer, updateVitals, eatBerry, isDead } from './player.js';
import { createGather, updateGather, gatherPrompt } from './gather.js';
import { craftCampfire, craftWall, craftSpear } from './craft.js';
import { createWolves, spawnNightPack, updateWolves, spearHit, fleeAll } from './threat.js';
import { createClock, advanceClock, hasWon } from './daynight.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle } from './hud.js';
import { stageShot, addToast } from './shots.js';
import { sfx, unlockAudio } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') ?? 7) || 7;

function createGame(seed) {
  const world = createWorld(seed);
  return {
    seed,
    rng: makeRng(seed * 31 + 5),
    world,
    player: createPlayer(),
    inv: { wood: 0, stone: 0, berry: 0, pelt: 0 },
    clock: createClock(),
    wolves: createWolves(),
    gather: createGather(),
    toasts: [],
    started: false,
    won: false,
    dead: false,
    time: 0,
    input: { up: false, down: false, left: false, right: false, gather: false, mouse: false },
    prompt: null,
  };
}

let state = createGame(SEED);
// Test hook: lets an automated play-test read (never write) live state.
window.__game = state;

// --- input ----------------------------------------------------------

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'gather',
};

function toast(text) {
  addToast(state, text);
  if (state.toasts.length > 4) state.toasts.shift();
}

function tryCraft(fn) {
  const msg = fn(state, sfx);
  if (msg) toast(msg);
}

function swingSpear() {
  const p = state.player;
  if (!p.spear || p.swing > 0) return;
  p.swing = SPEAR_SECONDS;
  p.swingAngle = p.facing === 1 ? 0 : Math.PI;
  spearHit(state.wolves, state.world, p, sfx);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  const mapped = KEYMAP[e.code];
  if (mapped) state.input[mapped] = true;
  if (e.repeat) return;
  if (e.code === 'Digit1') tryCraft(craftCampfire);
  if (e.code === 'Digit2') tryCraft(craftWall);
  if (e.code === 'Digit3') tryCraft(craftSpear);
  if (e.code === 'KeyQ') {
    const msg = eatBerry(state.player, state.inv);
    if (msg) toast(msg);
    else sfx.eat();
  }
  if (e.code === 'Space') swingSpear();
  if (e.code === 'KeyR' && (state.dead || state.won)) state = createGame(SEED);
});

window.addEventListener('keyup', (e) => {
  const mapped = KEYMAP[e.code];
  if (mapped) state.input[mapped] = false;
});

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

canvas.addEventListener('mousedown', (e) => {
  unlockAudio();
  if (!state.started) {
    state.started = true;
    toast('Gather wood, stone and berries — build before dark!');
    return;
  }
  state.input.mouse = true;
  if (state.player.spear) swingSpear();
});
window.addEventListener('mouseup', () => {
  state.input.mouse = false;
});

// --- update ---------------------------------------------------------

function update(dt) {
  const { player, clock, world } = state;
  state.time += dt;

  const edge = advanceClock(clock, dt);
  if (edge === 'night' && state.wolves.spawnedNight !== clock.day) {
    const n = spawnNightPack(state.wolves, world, player, clock.day, state.rng);
    toast(`${n} ember wolves are coming — stay in the light!`);
    sfx.howl();
  }
  if (edge === 'dawn') {
    fleeAll(state.wolves);
  }

  movePlayer(player, state.input, dt);
  updateVitals(player, dt);

  const holding = state.input.gather || state.input.mouse;
  updateGather(state.gather, world, player, state.inv, holding, dt, sfx);
  state.prompt = gatherPrompt(state.gather, world, player);

  updateWolves(state.wolves, world, player, dt, sfx);

  // Walk over dropped loot to pick it up.
  for (let i = world.loot.length - 1; i >= 0; i--) {
    const l = world.loot[i];
    if (Math.hypot(l.x - player.x, l.y - player.y) < 36) {
      if (l.kind === 'pelt') {
        state.inv.pelt += 1;
        addFloat(world, l.x, l.y - 20, '+1 PELT', '#ffb347');
        sfx.pickup();
      }
      world.loot.splice(i, 1);
    }
  }

  if (player.swing > 0) player.swing -= dt;
  regrow(world, state.rng, dt);
  updateFloats(world, dt);
  for (const t of state.toasts) t.life -= dt;
  state.toasts = state.toasts.filter((t) => t.life > 0);

  if (!state.won && hasWon(clock)) {
    state.won = true;
    fleeAll(state.wolves);
    sfx.win();
  }
  if (!state.dead && isDead(player)) {
    state.dead = true;
  }
}

// --- render ---------------------------------------------------------

function render() {
  drawWorld(ctx, state, state.time);
  drawHud(ctx, state);
  if (state.prompt && state.started && !state.won && !state.dead) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, VIEW_W / 2, VIEW_H - 128);
    ctx.textAlign = 'left';
  }
  if (!state.started) drawTitle(ctx);
}

// --- boot -----------------------------------------------------------

if (SHOT) {
  // Screenshot mode: stage the real game state, render one frozen
  // frame, and signal readiness. No title screen, no simulation.
  state.started = true;
  const ok = stageShot(state, SHOT);
  if (!ok) document.title = 'bad-shot';
  render();
  window.__shotReady = true;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state.started && !state.dead) update(dt);
    else state.time += dt;
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
