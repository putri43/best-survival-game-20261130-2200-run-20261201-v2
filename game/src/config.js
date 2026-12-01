// Emberfall Isle v2 — every shared number lives here, so a balance
// tweak never means hunting literals through the other modules.
//
// The v2 change that matters most is ZOOM. v1 drew the world 1:1, so
// the character was ~40px tall on a 1280px frame and the island looked
// empty. v2 renders the world at 1.7x, so Ash is ~68px, a wolf ~95px
// wide, and the frame is full of island instead of empty grass. The
// HUD and the sun/moon stay in screen space and are untouched by it.

// --- viewport and world ---
const VIEW_W = 1280;
const VIEW_H = 720;
const WORLD_W = 1760;
const WORLD_H = 1080;
const ZOOM = 1.7;

// --- the clock: a full in-game day lasts this long in real seconds ---
const DAY_SECONDS = 180;
const MINUTES_PER_DAY = 1440;
// Night falls at 20:00 and breaks at 06:00.
const NIGHT_START_MIN = 20 * 60;
const NIGHT_END_MIN = 6 * 60;
const DUSK_START_MIN = 18 * 60;
const DAWN_START_MIN = 5 * 60;

// --- Ash ---
const PLAYER_SPEED = 235;
const PLAYER_RADIUS = 16;
const GATHER_RANGE = 78;
const GATHER_SECONDS = 0.9;

// --- crafting ---
const COSTS = {
  campfire: { wood: 4, stone: 2 },
  wall: { wood: 3 },
  spear: { wood: 2, stone: 1 },
};
const CAMPFIRE_LIGHT_RADIUS = 265;
const WALL_HP = 3;
const SPEAR_RANGE = 78;
const SPEAR_ARC = 1.9;
const SPEAR_SECONDS = 0.32;

// --- wolves ---
const WOLF_HP = 2;
const WOLF_SPEED = 118;
const WOLF_BITE_SECONDS = 1.5;
const WOLVES_PER_NIGHT = [0, 2, 3, 5, 5];

// --- vitals ---
const HUNGER_MAX = 100;
const HUNGER_DRAIN_PER_SECOND = 100 / 360;
const BERRY_FOOD = 30;
const HP_MAX = 5;

// Survive until this moment to win: dawn of Day 4.
const WIN_DAY = 4;
const WIN_MINUTE = 6 * 60;

// More nodes than v1 (14/10/9) — the zoomed camera shows a smaller
// patch of island, so the patch needs more in it to read as alive.
const NODE_COUNTS = { tree: 22, stone: 16, bush: 14 };

// Canvas font stack (system fonts only — no network loads).
const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
const FONT_BOLD = 'bold 20px "Trebuchet MS", "Segoe UI", Verdana, sans-serif';

export {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H, ZOOM,
  DAY_SECONDS, MINUTES_PER_DAY,
  NIGHT_START_MIN, NIGHT_END_MIN, DUSK_START_MIN, DAWN_START_MIN,
  PLAYER_SPEED, PLAYER_RADIUS, GATHER_RANGE, GATHER_SECONDS,
  COSTS, CAMPFIRE_LIGHT_RADIUS, WALL_HP,
  SPEAR_RANGE, SPEAR_ARC, SPEAR_SECONDS,
  WOLF_HP, WOLF_SPEED, WOLF_BITE_SECONDS, WOLVES_PER_NIGHT,
  HUNGER_MAX, HUNGER_DRAIN_PER_SECOND, BERRY_FOOD, HP_MAX,
  WIN_DAY, WIN_MINUTE, NODE_COUNTS, FONT, FONT_BOLD,
};
