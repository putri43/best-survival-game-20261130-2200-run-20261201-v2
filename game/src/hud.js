// The HUD: hearts, hunger, Day + clock, hotbar, craft bar and toasts —
// drawn in the same art as the world, and kept clear of the character.
//
// v2: everything is bigger than v1 (hearts 22→28, hotbar 560→640 wide,
// day pill font 20→24). The win banner is a slim strip at the top now,
// not a huge panel — v1's banner hid the wall, the sunrise and the
// loot it was meant to celebrate.
import { FONT, FONT_BOLD, HP_MAX, HUNGER_MAX } from './config.js';
import { clockLabel, phaseAt } from './daynight.js';
import { craftOptions } from './craft.js';

function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 16, 10, 0.62)';
  ctx.strokeStyle = 'rgba(255, 214, 140, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function heartIcon(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, 0, 3, 4, 3);
  ctx.bezierCurveTo(6, 3, 8, 5, 8, 6);
  ctx.bezierCurveTo(8, 5, 10, 3, 12, 3);
  ctx.bezierCurveTo(16, 3, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5a4e' : 'rgba(255, 255, 255, 0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function objectiveText(state) {
  const { clock } = state;
  if (state.won) return 'YOU SURVIVED!';
  if (clock.day < 4) {
    const nightsLeft = 3 - clock.day + 1;
    return `Survive to dawn of Day 4 — ${nightsLeft} night${clock.day === 3 ? '' : 's'} left`;
  }
  return 'Hold the wall till dawn';
}

function hotbarItems(inv) {
  return [
    { key: 'WOOD', n: inv.wood, color: '#c98f4e' },
    { key: 'STONE', n: inv.stone, color: '#9aa3ad' },
    { key: 'BERRY', n: inv.berry, color: '#e5484d' },
    { key: 'PELT', n: inv.pelt, color: '#8a6d4b' },
  ];
}

function paintHud(ctx, state) {
  const { player, inv, clock } = state;
  ctx.textBaseline = 'alphabetic';

  // Top-left: hearts + hunger, bigger than v1.
  card(ctx, 16, 14, 252, 86);
  for (let i = 0; i < HP_MAX; i++) heartIcon(ctx, 36 + i * 34, 34, 28, i < Math.ceil(player.hp));
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px ' + FONT;
  ctx.fillText('ASH', 216, 42);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '14px ' + FONT;
  ctx.fillText('HUNGER', 30, 76);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(96, 63, 140, 14);
  ctx.fillStyle = player.hunger < 30 ? '#ff8a3d' : '#8fd14f';
  ctx.fillRect(97, 64, 138 * Math.max(0, player.hunger / HUNGER_MAX), 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(96, 63, 140, 14);

  // Top-center: Day + clock + phase, with a sun/moon dot.
  const phase = phaseAt(clock);
  const label = `DAY ${clock.day}  •  ${clockLabel(clock)}  •  ${phase.toUpperCase()}`;
  ctx.font = 'bold 24px ' + FONT;
  const pillW = ctx.measureText(label).width + 72;
  const pillX = 640 - pillW / 2;
  card(ctx, pillX, 14, pillW, 50);
  ctx.fillStyle = phase === 'night' ? '#ffe9a8' : '#ffcf4d';
  ctx.beginPath();
  ctx.arc(pillX + 30, 39, phase === 'night' ? 9 : 12, 0, Math.PI * 2);
  ctx.fill();
  if (phase === 'night') {
    ctx.fillStyle = 'rgba(20,16,10,0.8)';
    ctx.beginPath();
    ctx.arc(pillX + 34, 36, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText(label, pillX + 50, 46);

  // Objective, top-right.
  const objective = objectiveText(state);
  ctx.font = '16px ' + FONT;
  const objW = ctx.measureText(objective).width + 28;
  const objX = 1280 - 16 - objW;
  card(ctx, objX, 14, objW, 36);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(objective, objX + 14, 38);

  // Bottom: hotbar with gathered counts + craft bar.
  const items = hotbarItems(inv);
  const barW = 640;
  const barX = 640 - barW / 2;
  card(ctx, barX, 720 - 66, barW, 54);
  ctx.font = 'bold 24px ' + FONT;
  items.forEach((item, i) => {
    const x = barX + 20 + i * 132;
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(x + 11, 720 - 39, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(`${item.key} ${item.n}`, x + 30, 720 - 31);
  });

  // Craft bar, above the hotbar — laid out by measured width so the
  // buttons never overlap.
  const hints = craftOptions(inv);
  ctx.font = '16px ' + FONT;
  const hintWidths = hints.map((h) => ctx.measureText(`[${h.key}] ${h.name} ${h.cost}`).width + 22);
  const gap = 10;
  const totalW = hintWidths.reduce((a, b) => a + b, 0) + gap * (hints.length - 1);
  let hx = 640 - totalW / 2;
  hints.forEach((h, i) => {
    const text = `[${h.key}] ${h.name} ${h.cost}`;
    ctx.fillStyle = h.ok ? 'rgba(46, 92, 44, 0.85)' : 'rgba(20,16,10,0.62)';
    ctx.strokeStyle = h.ok ? '#8fd14f' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(hx, 720 - 116, hintWidths[i], 32, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = h.ok ? '#eaffd0' : 'rgba(255,255,255,0.75)';
    ctx.fillText(text, hx + 11, 720 - 94);
    hx += hintWidths[i] + gap;
  });
  if (player.spear && !state.won && !state.dead) {
    // Spear indicator, tucked under the hearts panel — clear of the
    // toasts and the craft bar.
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('SPEAR READY — Space / click to swing', 18, 126);
  }

  // Toasts, centre-bottom above the bars.
  ctx.font = '17px ' + FONT;
  ctx.textAlign = 'center';
  state.toasts.forEach((toast, i) => {
    const alpha = Math.min(1, toast.life / 0.5);
    ctx.fillStyle = `rgba(255, 233, 168, ${alpha})`;
    ctx.fillText(toast.text, 640, 720 - 140 - i * 26);
  });
  ctx.textAlign = 'left';

  // Win / death banners — slim strips at the top, so the world (wall,
  // sunrise, loot, Ash) stays visible below the words. v1's tall panel
  // hid the very scene it celebrated. The strip starts at y=68 so it
  // clears the Day pill (ends y=64) and ends at y=156, clear of the
  // WALL label (starts ~y=172).
  if (state.won) {
    card(ctx, 640 - 330, 68, 660, 88);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 38px ' + FONT;
    ctx.fillText('DAY 4 — YOU SURVIVED!', 640, 112);
    ctx.font = '16px ' + FONT;
    ctx.fillStyle = '#fff';
    ctx.fillText('Ash held the wall through three nights. Press R to play again.', 640, 138);
    ctx.textAlign = 'left';
  } else if (state.dead) {
    card(ctx, 640 - 330, 68, 660, 88);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 38px ' + FONT;
    ctx.fillText('ASH DID NOT SURVIVE', 640, 112);
    ctx.font = '16px ' + FONT;
    ctx.fillStyle = '#fff';
    ctx.fillText(`The island kept him on Day ${clock.day}. Press R to try again.`, 640, 138);
    ctx.textAlign = 'left';
  }
}

function paintTitle(ctx) {
  ctx.fillStyle = 'rgba(24, 12, 4, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px ' + FONT;
  ctx.fillText('EMBERFALL ISLE', 640, 250);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '24px ' + FONT;
  ctx.fillText('gather by day, hold the wall by night', 640, 296);
  ctx.fillStyle = '#fff';
  ctx.font = '18px ' + FONT;
  ctx.fillText('WASD / arrows — move      E — gather      1 campfire  2 wall  3 spear', 640, 360);
  ctx.fillText('Q — eat a berry      Space / click — swing spear', 640, 392);
  ctx.fillText('Survive to dawn of Day 4. The ember wolves come at night.', 640, 424);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px ' + FONT;
  ctx.fillText('Click to start', 640, 490);
  ctx.textAlign = 'left';
}

export { paintHud, paintTitle };
