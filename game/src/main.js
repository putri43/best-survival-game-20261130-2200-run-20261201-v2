// Emberfall Isle v2 — the loop: input, the day-night update, the render.
// Play with WASD/arrows + mouse. Survive to dawn of Day 4.
import { VIEW_W, VIEW_H, SPEAR_SECONDS } from './config.js';
import { seededRng } from './random.js';
import { newWorld, regrowNodes, tickFloats, spawnFloat } from './world.js';
import { newPlayer, stepPlayer, tickVitals, eatOneBerry, deadYet } from './player.js';
import { newGather, tickGather, gatherHint } from './gather.js';
import { buildCampfire, buildWall, buildSpear } from './craft.js';
import { newPack, spawnPack, tickWolves, spearStrike, scatterPack } from './threat.js';
import { newClock, tickClock, wonYet } from './daynight.js';
import { paintScene } from './render.js';
import { paintHud, paintTitle } from './hud.js';
import { stageNamedShot, pushToast } from './shots.js';
import { sounds, enableAudio } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT_NAME = params.get('shot');
const SEED_NUM = Number(params.get('seed') ?? 7) || 7;

function newGame(seed) {
  const world = newWorld(seed);
  return {
    seed,
    rng: seededRng(seed * 31 + 5),
    world,
    player: newPlayer(),
    inv: { wood: 0, stone: 0, berry: 0, pelt: 0 },
    clock: newClock(),
    wolves: newPack(),
    gather: newGather(),
    toasts: [],
    started: false,
    won: false,
    dead: false,
    time: 0,
    input: { up: false, down: false, left: false, right: false, gather: false, mouse: false },
    prompt: null,
  };
}

let state = newGame(SEED_NUM);
// Test hook: lets an automated play-test read (never write) live state.
window.__game = state;

// --- input ----------------------------------------------------------

const KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'gather',
};

function say(text) {
  pushToast(state, text);
  if (state.toasts.length > 4) state.toasts.shift();
}

function attemptCraft(fn) {
  const msg = fn(state, sounds);
  if (msg) say(msg);
}

function swing() {
  const p = state.player;
  if (!p.spear || p.swing > 0) return;
  p.swing = SPEAR_SECONDS;
  p.swingAngle = p.facing === 1 ? 0 : Math.PI;
  spearStrike(state.wolves, state.world, p, sounds);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  const mapped = KEYS[e.code];
  if (mapped) state.input[mapped] = true;
  if (e.repeat) return;
  if (e.code === 'Digit1') attemptCraft(buildCampfire);
  if (e.code === 'Digit2') attemptCraft(buildWall);
  if (e.code === 'Digit3') attemptCraft(buildSpear);
  if (e.code === 'KeyQ') {
    const msg = eatOneBerry(state.player, state.inv);
    if (msg) say(msg);
    else sounds.eat();
  }
  if (e.code === 'Space') swing();
  if (e.code === 'KeyR' && (state.dead || state.won)) state = newGame(SEED_NUM);
});

window.addEventListener('keyup', (e) => {
  const mapped = KEYS[e.code];
  if (mapped) state.input[mapped] = false;
});

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

canvas.addEventListener('mousedown', (e) => {
  enableAudio();
  if (!state.started) {
    state.started = true;
    say('Gather wood, stone and berries — build before dark!');
    return;
  }
  state.input.mouse = true;
  if (state.player.spear) swing();
});
window.addEventListener('mouseup', () => {
  state.input.mouse = false;
});

// --- update ---------------------------------------------------------

function tick(dt) {
  const { player, clock, world } = state;
  state.time += dt;

  const edge = tickClock(clock, dt);
  if (edge === 'night' && state.wolves.spawnedNight !== clock.day) {
    const n = spawnPack(state.wolves, world, player, clock.day, state.rng);
    say(`${n} ember wolves are coming — stay in the light!`);
    sounds.howl();
  }
  if (edge === 'dawn') {
    scatterPack(state.wolves);
  }

  stepPlayer(player, state.input, dt);
  tickVitals(player, dt);

  const holding = state.input.gather || state.input.mouse;
  tickGather(state.gather, world, player, state.inv, holding, dt, sounds);
  state.prompt = gatherHint(state.gather, world, player);

  tickWolves(state.wolves, world, player, dt, sounds);

  // Walk over dropped loot to pick it up.
  for (let i = world.loot.length - 1; i >= 0; i--) {
    const l = world.loot[i];
    if (Math.hypot(l.x - player.x, l.y - player.y) < 36) {
      if (l.kind === 'pelt') {
        state.inv.pelt += 1;
        spawnFloat(world, l.x, l.y - 20, '+1 PELT', '#ffb347');
        sounds.pickup();
      }
      world.loot.splice(i, 1);
    }
  }

  if (player.swing > 0) player.swing -= dt;
  regrowNodes(world, state.rng, dt);
  tickFloats(world, dt);
  for (const t of state.toasts) t.life -= dt;
  state.toasts = state.toasts.filter((t) => t.life > 0);

  if (!state.won && wonYet(clock)) {
    state.won = true;
    scatterPack(state.wolves);
    sounds.win();
  }
  if (!state.dead && deadYet(player)) {
    state.dead = true;
  }
}

// --- render ---------------------------------------------------------

function paint() {
  paintScene(ctx, state, state.time);
  paintHud(ctx, state);
  if (state.prompt && state.started && !state.won && !state.dead) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, VIEW_W / 2, VIEW_H - 128);
    ctx.textAlign = 'left';
  }
  if (!state.started) paintTitle(ctx);
}

// --- boot -----------------------------------------------------------

if (SHOT_NAME) {
  // Screenshot mode: stage the real game state, render one frozen
  // frame, and signal readiness. No title screen, no simulation.
  state.started = true;
  const ok = stageNamedShot(state, SHOT_NAME);
  if (!ok) document.title = 'bad-shot';
  paint();
  window.__shotReady = true;
} else {
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state.started && !state.dead) tick(dt);
    else state.time += dt;
    paint();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
