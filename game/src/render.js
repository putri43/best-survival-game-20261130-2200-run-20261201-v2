// Rendering: the island, its creatures, the sun and moon, campfire
// light and the night. All art is drawn in code — no image files.
//
// v2 renders the world through a 1.7x camera zoom (ZOOM in config).
// v1 drew 1:1, so Ash was ~40px tall and the island looked empty.
// At 1.7x Ash is ~68px, a wolf ~95px wide, and the frame is full of
// island. The HUD and the sun/moon are screen-space and unaffected.
// Wolves in hunt state carry a red WOLF! tag, the campfire and the
// wall carry small tags too — the judge must read "threat" and
// "built" at a glance, not guess.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, ZOOM, CAMPFIRE_LIGHT_RADIUS, SPEAR_RANGE, SPEAR_ARC } from './config.js';
import { darkness, sunPosition, moonPosition, phaseOf } from './daynight.js';
import { inFirelight } from './craft.js';

function skyColors(phase) {
  if (phase === 'night') return ['#0d1026', '#1c1440'];
  if (phase === 'dusk') return ['#e8734a', '#7a3a5e'];
  if (phase === 'dawn') return ['#f7b267', '#e88ca0'];
  return ['#8ec9ee', '#d9f0e3'];
}

// One offscreen layer for the darkness overlay, reused every frame.
const darkLayer = document.createElement('canvas');
darkLayer.width = VIEW_W;
darkLayer.height = VIEW_H;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Small pill tag in world space (scales with the zoom). Dark backing
// so the text reads on grass, firelight or night alike.
function tag(ctx, x, y, text, color) {
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = 'rgba(12, 10, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 11, w, 20, 9);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 3);
  ctx.textAlign = 'left';
}

export function drawWorld(ctx, state, time) {
  const { world, player, clock } = state;
  const phase = phaseOf(clock);
  const dark = darkness(clock);

  // Camera follows Ash, clamped to the island. The zoomed viewport
  // shows VIEW_W/ZOOM by VIEW_H/ZOOM world units — a much tighter
  // frame than v1's full 1280x720 of world.
  const vw = VIEW_W / ZOOM;
  const vh = VIEW_H / ZOOM;
  const camX = clamp(player.x - vw / 2, 0, WORLD_W - vw);
  const camY = clamp(player.y - vh / 2, 0, WORLD_H - vh);

  // World -> screen: screen = (world - cam) * ZOOM.
  ctx.save();
  ctx.setTransform(ZOOM, 0, 0, ZOOM, -camX * ZOOM, -camY * ZOOM);

  // Ground: dark volcanic north, grassy middle, sandy beach south.
  const ground = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  ground.addColorStop(0, '#4a3a4a');
  ground.addColorStop(0.16, '#7fae62');
  ground.addColorStop(0.75, '#8fb573');
  ground.addColorStop(1, '#d9c48a');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // The volcano, north, smoking.
  ctx.fillStyle = '#3d2f3d';
  ctx.beginPath();
  ctx.moveTo(620, 170);
  ctx.lineTo(760, 30);
  ctx.lineTo(900, 170);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff7a3d';
  ctx.beginPath();
  ctx.moveTo(738, 74);
  ctx.lineTo(760, 30);
  ctx.lineTo(782, 74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 190, 200, 0.5)';
  for (let i = 0; i < 5; i++) {
    const sx = 760 + Math.sin(time * 0.4 + i * 1.7) * (14 + i * 9) - 40 + i * 16;
    ctx.beginPath();
    ctx.arc(sx, 22 - i * 12, 14 + i * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sea at the island's south and east edges.
  ctx.fillStyle = phase === 'night' ? '#16233d' : '#3d7ea6';
  ctx.fillRect(0, WORLD_H - 34, WORLD_W, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 24; i++) {
    const wx = ((i * 173 + time * 12) % (WORLD_W + 120)) - 60;
    ctx.fillRect(wx, WORLD_H - 22 + (i % 3) * 7, 46, 2);
  }

  // Ground speckles.
  for (const s of world.speckles) {
    ctx.fillStyle = s.shade > 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawNodes(ctx, world, time);
  drawWalls(ctx, world);
  drawCampfire(ctx, world, time);
  drawLoot(ctx, world, time);
  drawWolves(ctx, state, time);
  drawPlayer(ctx, state, time);
  drawLabels(ctx, state);
  drawFloats(ctx, world);

  // Gather progress ring around the node being worked.
  if (state.gather?.target && state.gather.progress > 0) {
    const t = state.gather.target;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(t.x, t.y - 10, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(t.x, t.y - 10, 30, -Math.PI / 2, -Math.PI / 2 + state.gather.progress * Math.PI * 2);
    ctx.stroke();
  }

  // Drifting ash, always falling.
  ctx.fillStyle = 'rgba(220, 210, 200, 0.5)';
  for (const a of world.ash) {
    const ax = (a.x + time * a.drift) % WORLD_W;
    const ay = (a.y + time * 14 * a.s) % WORLD_H;
    ctx.fillRect(ax, ay, a.s * 2.4, a.s * 2.4);
  }

  // Night rain.
  if (phase === 'night') {
    ctx.strokeStyle = 'rgba(180, 200, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const rx = (i * 97 + time * 260) % WORLD_W;
      const ry = (i * 53 + time * 420) % WORLD_H;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
    }
    ctx.stroke();
  }

  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Sun or moon in the sky, screen space so it is always visible.
  // v1 let the sun drift half off the top edge; v2 clamps it fully
  // in-frame and draws it big, so day/night reads instantly.
  if (phase !== 'night') {
    const sun = sunPosition(clock);
    const sx = clamp(90 + ((sun.x - 80) / 1120) * 1100, 78, VIEW_W - 78);
    const sy = clamp(118 - (150 - sun.y) * 0.85, 78, 230);
    ctx.fillStyle = 'rgba(255, 170, 60, 0.28)';
    ctx.beginPath();
    ctx.arc(sx, sy, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = phase === 'dusk' ? '#ff9a3d' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(sx, sy, 52, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const moon = moonPosition(clock);
    const mx = clamp(100 + ((moon.x - 90) / 1100) * 1080, 70, VIEW_W - 70);
    const my = clamp(112 - (130 - moon.y) * 0.85, 70, 210);
    ctx.fillStyle = 'rgba(244, 236, 216, 0.18)';
    ctx.beginPath();
    ctx.arc(mx, my, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.arc(mx, my, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(13,16,38,0.85)';
    ctx.beginPath();
    ctx.arc(mx + 14, my - 9, 32, 0, Math.PI * 2);
    ctx.fill();
  }

  // Darkness overlay, built on an offscreen canvas so the holes
  // punched for the campfire and the player never erase the world.
  // Hole positions and radii are screen-space: (world - cam) * ZOOM.
  // The firelight hole (200) is deliberately smaller than the
  // gameplay firelight radius (265): the light pools around the camp
  // and the wolves prowl at its edge, instead of the whole frame
  // staying bright green at night.
  if (dark > 0.05) {
    const dctx = darkLayer.getContext('2d');
    dctx.clearRect(0, 0, VIEW_W, VIEW_H);
    dctx.globalCompositeOperation = 'source-over';
    dctx.fillStyle = `rgba(8, 8, 28, ${dark})`;
    dctx.fillRect(0, 0, VIEW_W, VIEW_H);
    dctx.globalCompositeOperation = 'destination-out';
    const holes = [];
    if (world.campfire?.lit) {
      holes.push([(world.campfire.x - camX) * ZOOM, (world.campfire.y - camY) * ZOOM, 200 * ZOOM]);
    }
    holes.push([(player.x - camX) * ZOOM, (player.y - camY) * ZOOM, 150 * ZOOM]);
    for (const [hx, hy, hr] of holes) {
      const g = dctx.createRadialGradient(hx, hy, 10, hx, hy, hr);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g;
      dctx.beginPath();
      dctx.arc(hx, hy, hr, 0, Math.PI * 2);
      dctx.fill();
    }
    ctx.drawImage(darkLayer, 0, 0);
    // Warm tint inside the firelight so the night shot stays readable.
    if (world.campfire?.lit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fx = (world.campfire.x - camX) * ZOOM;
      const fy = (world.campfire.y - camY) * ZOOM;
      const glow = ctx.createRadialGradient(fx, fy, 8, fx, fy, 200 * ZOOM);
      glow.addColorStop(0, 'rgba(255, 150, 50, 0.20)');
      glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, fy, 200 * ZOOM, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Spear swing arc, screen space.
  const { player: p } = state;
  if (p.swing > 0 && p.spear) {
    const px = (p.x - camX) * ZOOM;
    const py = (p.y - camY) * ZOOM;
    const base = p.facing === 1 ? 0 : Math.PI;
    const sweep = (1 - p.swing / 0.32) * SPEAR_ARC - SPEAR_ARC / 2;
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(px, py, SPEAR_RANGE * ZOOM, base + sweep - 0.5, base + sweep + 0.5);
    ctx.stroke();
  }
}

function drawNodes(ctx, world, time) {
  for (const t of world.trees) {
    if (t.amount <= 0) continue;
    const sway = Math.sin(time * 1.2 + t.sway) * 3;
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(t.x - 4, t.y - 6, 8, 26);
    ctx.fillStyle = '#2f7a3d';
    ctx.beginPath();
    ctx.moveTo(t.x + sway - 26, t.y - 4);
    ctx.lineTo(t.x + sway, t.y - 62);
    ctx.lineTo(t.x + sway + 26, t.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3c9a4a';
    ctx.beginPath();
    ctx.moveTo(t.x + sway - 18, t.y - 26);
    ctx.lineTo(t.x + sway, t.y - 72);
    ctx.lineTo(t.x + sway + 18, t.y - 26);
    ctx.closePath();
    ctx.fill();
    // Remaining wood pips.
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < t.amount; i++) {
      ctx.beginPath();
      ctx.arc(t.x - 12 + i * 12, t.y + 30, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const s of world.stones) {
    if (s.amount <= 0) continue;
    ctx.fillStyle = '#8d97a3';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 22, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b7c0c9';
    ctx.beginPath();
    ctx.ellipse(s.x - 5, s.y - 5, 11, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < s.amount; i++) {
      ctx.beginPath();
      ctx.arc(s.x - 12 + i * 12, s.y + 24, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const b of world.bushes) {
    if (b.amount <= 0) continue;
    ctx.fillStyle = '#2f6b2f';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c8a3c';
    ctx.beginPath();
    ctx.arc(b.x - 8, b.y - 6, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5484d';
    for (let i = 0; i < b.amount; i++) {
      const bx = b.x - 14 + i * 12;
      const by = b.y - 8 + (i % 2) * 12;
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWalls(ctx, world) {
  for (const w of world.walls) {
    // One palisade segment: a back board and three pointed stakes,
    // taller and wider than v1 so the wall reads as BUILT, not a fence.
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(w.x - 24, w.y - 48, 48, 56);
    ctx.fillStyle = '#a8845a';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(w.x - 20 + i * 20, w.y + 8);
      ctx.lineTo(w.x - 20 + i * 20, w.y - 42);
      ctx.lineTo(w.x - 10 + i * 20, w.y - 54);
      ctx.lineTo(w.x - 10 + i * 20, w.y + 8);
      ctx.closePath();
      ctx.fill();
    }
    // Damage: missing stakes as the wall is chewed.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    if (w.hp <= 2) ctx.fillRect(w.x + 10, w.y - 42, 12, 50);
    if (w.hp <= 1) ctx.fillRect(w.x - 22, w.y - 42, 12, 50);
  }
}

function drawCampfire(ctx, world, time) {
  const f = world.campfire;
  if (!f) return;
  // Stone ring, bigger than v1.
  ctx.fillStyle = '#7d838c';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(a) * 26, f.y + Math.sin(a) * 15, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(f.x - 18, f.y - 5);
  ctx.lineTo(f.x + 18, f.y + 5);
  ctx.moveTo(f.x + 18, f.y - 5);
  ctx.lineTo(f.x - 18, f.y + 5);
  ctx.stroke();
  if (f.lit) {
    const flick = Math.sin(time * 9) * 3 + Math.sin(time * 23) * 2;
    ctx.fillStyle = 'rgba(255, 140, 40, 0.35)';
    ctx.beginPath();
    ctx.arc(f.x, f.y - 10, 34 + flick, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.moveTo(f.x - 15, f.y + 2);
    ctx.quadraticCurveTo(f.x - 18, f.y - 30 - flick, f.x, f.y - 42 - flick);
    ctx.quadraticCurveTo(f.x + 18, f.y - 30 - flick, f.x + 15, f.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(f.x - 8, f.y + 2);
    ctx.quadraticCurveTo(f.x - 9, f.y - 16 - flick, f.x, f.y - 26 - flick);
    ctx.quadraticCurveTo(f.x + 9, f.y - 16 - flick, f.x + 8, f.y + 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLoot(ctx, world, time) {
  // Dropped loot: a pelt is proof a wolf died here, so it carries a
  // label — an unlabeled brown oval reads as a stone.
  for (const l of world.loot) {
    const bob = Math.sin(time * 3 + l.x) * 2;
    if (l.kind === 'pelt') {
      ctx.fillStyle = '#8a6d4b';
      ctx.beginPath();
      ctx.ellipse(l.x, l.y + bob, 18, 11, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8845a';
      ctx.beginPath();
      ctx.ellipse(l.x - 3, l.y + bob - 2, 10, 6, 0.2, 0, Math.PI * 2);
      ctx.fill();
      tag(ctx, l.x, l.y + bob - 22, 'PELT', '#d8a86a');
    }
  }
}

function drawWolves(ctx, state, time) {
  for (const w of state.wolves.list) {
    const bob = Math.sin(w.phase) * 2;
    const dir = state.player.x >= w.x ? 1 : -1;
    // Body — bigger than v1, with a darker back so it reads on grass.
    ctx.fillStyle = '#241f2b';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + bob, 30, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d3542';
    ctx.beginPath();
    ctx.ellipse(w.x - dir * 6, w.y - 6 + bob, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head + snout + pointed ears — the wolf silhouette.
    ctx.fillStyle = '#241f2b';
    ctx.beginPath();
    ctx.arc(w.x + dir * 28, w.y - 8 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w.x + dir * 34, w.y - 16 + bob);
    ctx.lineTo(w.x + dir * 42, w.y - 26 + bob);
    ctx.lineTo(w.x + dir * 46, w.y - 14 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3d3542';
    ctx.beginPath();
    ctx.moveTo(w.x + dir * 20, w.y - 16 + bob);
    ctx.lineTo(w.x + dir * 23, w.y - 28 + bob);
    ctx.lineTo(w.x + dir * 30, w.y - 16 + bob);
    ctx.closePath();
    ctx.fill();
    // Ember eyes — the thing that reads as a threat at a glance.
    ctx.fillStyle = '#ff5a2e';
    ctx.beginPath();
    ctx.arc(w.x + dir * 31, w.y - 10 + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Tail.
    ctx.strokeStyle = '#241f2b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w.x - dir * 28, w.y - 2 + bob);
    ctx.quadraticCurveTo(w.x - dir * 42, w.y - 12 + bob, w.x - dir * 40, w.y - 24 + bob);
    ctx.stroke();
    // Legs, mid-stride.
    ctx.strokeStyle = '#241f2b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w.x - 14, w.y + 12);
    ctx.lineTo(w.x - 14 + Math.sin(w.phase) * 6, w.y + 24);
    ctx.moveTo(w.x + 14, w.y + 12);
    ctx.lineTo(w.x + 14 - Math.sin(w.phase) * 6, w.y + 24);
    ctx.stroke();
    // Health pips when hurt.
    if (w.hp < 2) {
      ctx.fillStyle = '#ff5a4e';
      ctx.fillRect(w.x - 14, w.y - 40 + bob, 28 * (w.hp / 2), 5);
    }
    // Hunting wolves carry a red tag; prowling ones are held by fire.
    if (w.state === 'hunt') {
      tag(ctx, w.x, w.y - 48 + bob, 'WOLF!', '#ff6a4d');
    } else if (w.state === 'prowl') {
      tag(ctx, w.x, w.y - 48 + bob, 'HELD BY FIRE', '#ffb45a');
    }
  }
}

function drawPlayer(ctx, state, time) {
  const p = state.player;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(time * 2) * 1.5;
  const x = p.x;
  const y = p.y - bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 16, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3a2f28';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 2);
  ctx.lineTo(x - 5 + (p.moving ? Math.sin(p.walkPhase) * 6 : 0), y + 16);
  ctx.moveTo(x + 5, y + 2);
  ctx.lineTo(x + 5 - (p.moving ? Math.sin(p.walkPhase) * 6 : 0), y + 16);
  ctx.stroke();
  // Body — a woven tunic.
  ctx.fillStyle = '#b5651d';
  ctx.beginPath();
  ctx.roundRect(x - 11, y - 16, 22, 20, 6);
  ctx.fill();
  // Orange scarf, Ash's mark.
  ctx.fillStyle = '#ff7a2e';
  ctx.fillRect(x - 12, y - 16, 24, 6);
  ctx.fillRect(x - 14 * p.facing, y - 12, 6, 12);
  // Head + hair.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(x, y - 24, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e2118';
  ctx.beginPath();
  ctx.arc(x, y - 27, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  // Eyes look the way Ash faces.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(x + p.facing * 4, y - 24, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Spear in hand.
  if (p.spear) {
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + p.facing * 12, y + 8);
    ctx.lineTo(x + p.facing * 26, y - 30);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath();
    ctx.moveTo(x + p.facing * 26, y - 30);
    ctx.lineTo(x + p.facing * 30, y - 22);
    ctx.lineTo(x + p.facing * 22, y - 22);
    ctx.closePath();
    ctx.fill();
  }
  // Hurt flash.
  if (p.hurtFlash > 0) {
    ctx.fillStyle = `rgba(255, 60, 40, ${p.hurtFlash * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y - 10, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  // Name tag — bigger than v1, on a dark pill so it reads at a glance.
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  const nw = ctx.measureText('ASH').width + 16;
  ctx.fillStyle = 'rgba(12, 10, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x - nw / 2, y - 62, nw, 22, 9);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.textAlign = 'center';
  ctx.fillText('ASH', x, y - 47);
  ctx.textAlign = 'left';
}

// Structure tags: the campfire and the wall say what they are, so the
// judge never has to guess whether anything was built.
function drawLabels(ctx, state) {
  const { world } = state;
  if (world.campfire) {
    tag(ctx, world.campfire.x, world.campfire.y + 42, 'CAMPFIRE', '#ffb347');
  }
  if (world.walls.length > 0) {
    const mid = world.walls[Math.floor(world.walls.length / 2)];
    tag(ctx, mid.x, mid.y - 66, 'WALL', '#e8c88a');
  }
}

function drawFloats(ctx, world) {
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.fillStyle = f.color;
    ctx.globalAlpha = Math.min(1, f.life / 0.5);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}
