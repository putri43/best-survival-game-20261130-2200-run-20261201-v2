// Emberfall Isle v2 — every shared number lives here, so a balance
// tweak never means hunting literals through the other modules.
//
// v2 change that matters most: ZOOM. v1 drew the world 1:1, so the
// character was ~40px tall on a 1280px frame and the island looked
// empty. v2 renders the world at 1.7x, so Ash is ~68px, a wolf ~95px
// wide, and the frame is full of island instead of empty grass. The
// HUD and the sun/moon stay in screen space and are untouched by it.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 1760;
export const WORLD_H = 1080;
export const ZOOM = 1.7;

// A full in-game day lasts this long in real seconds.
export const DAY_SECONDS = 180;
export const MINUTES_PER_DAY = 1440;
// Night falls at 20:00 and breaks at 06:00.
export const NIGHT_START_MIN = 20 * 60;
export const NIGHT_END_MIN = 6 * 60;
export const DUSK_START_MIN = 18 * 60;
export const DAWN_START_MIN = 5 * 60;

export const PLAYER_SPEED = 235;
export const PLAYER_RADIUS = 16;
export const GATHER_RANGE = 78;
export const GATHER_SECONDS = 0.9;

export const COSTS = {
  campfire: { wood: 4, stone: 2 },
  wall: { wood: 3 },
  spear: { wood: 2, stone: 1 },
};
export const CAMPFIRE_LIGHT_RADIUS = 265;
export const WALL_HP = 3;
export const SPEAR_RANGE = 78;
export const SPEAR_ARC = 1.9;
export const SPEAR_SECONDS = 0.32;

export const WOLF_HP = 2;
export const WOLF_SPEED = 118;
export const WOLF_BITE_SECONDS = 1.5;
export const WOLVES_PER_NIGHT = [0, 2, 3, 5, 5];

export const HUNGER_MAX = 100;
export const HUNGER_DRAIN_PER_SECOND = 100 / 360;
export const BERRY_FOOD = 30;
export const HP_MAX = 5;

// Survive until this moment to win: dawn of Day 4.
export const WIN_DAY = 4;
export const WIN_MINUTE = 6 * 60;

// More nodes than v1 (14/10/9) — the zoomed camera shows a smaller
// patch of island, so the patch needs more in it to read as alive.
export const NODE_COUNTS = { tree: 22, stone: 16, bush: 14 };

// Canvas font stack (system fonts only — no network loads).
export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
export const FONT_BOLD = 'bold 20px "Trebuchet MS", "Segoe UI", Verdana, sans-serif';
