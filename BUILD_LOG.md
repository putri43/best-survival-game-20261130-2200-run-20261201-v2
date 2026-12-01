# BUILD LOG — Emberfall Isle v2

Run dir: `~/workspace/makefun/best-survival-game-20261130-2200/run-20261201-v2/`
Repo: https://github.com/putri43/best-survival-game-20261130-2200-run-20261201-v2
Built: 1 Dec 2026, ~14:50–15:05 WITA (target: round 2 cutoff 18:00 WITA).
Builder session: this session (parent agent 401a0aea).
v1 reference: `../run-20261201/` (read as design reference; every v2
game file was written fresh in-session — see Authorship).

## v1 screenshot weaknesses (viewed at 768×480) and the v2 fix

| # | v1 weakness | v2 fix |
|---|---|---|
| 1 | Ash ~30px at 1280 (~18px at 768) — a speck | Camera zoom 1.7x → Ash ~70px tall; name tag 16px bold on dark pill |
| 2 | Wolves ~55px, at the frame edges — read as black cats, not wolves | Wolves re-staged close to camp, inside the zoomed frame, ~95px wide, red ember eyes, red WOLF! tag (hunt) / HELD BY FIRE (prowl) |
| 3 | Campfire ~40px, wall a small strip — "built" reads weak | Campfire stone ring r26, flame 42, CAMPFIRE label; walls 48×56 with pointed stakes, WALL label |
| 4 | Sun pale, partially cut off (shot 1 top-right, shot 2 hidden behind volcano) | Sun r52, glow r82, orange at dusk, clamped fully in-frame; moon r38, clamped |
| 5 | Huge empty green field — action on ~15% of frame | Zoom 1.7x + denser island (22 trees / 16 stones / 14 bushes, min-dist 80, camp cluster of 6 nodes) — the frame is full |
| 6 | Campfire glow a big pale circle washing out the centre | Firelight hole in the darkness overlay is smaller than the gameplay radius (200 vs 265); glow is a warm tint, not a wash |
| 7 | Win banner (860×150 at y 92) hid the wall, sunrise and loot | Slim top strip (660×88, y 68–156); wall, sunrise, loot and Ash stay visible |
| 8 | Night shot read as "dusk/green", not night | Darkness 0.62 → 0.72; smaller firelight hole — the night is dark with the camp as the only bright pool |
| 9 | Dropped pelts were unlabeled brown ovals (read as stones) | PELT tag on every dropped pelt |
| 10 | Day shot: campfire built on top of the tree being chopped (fire + trunk merged into one blob); CAMPFIRE label stacked on the ASH tag | Day staging builds the fire up-left of the tree (114 left, 14 above the trunk) — fire, Ash and tree form a clear triangle |
| 11 | Cover: right wolf's HELD BY FIRE tag overlapped the sun / was cut off; its tag overlapped the objective panel | Cover wolves moved outside the firelight radius (hunt state, WOLF! tag) and low enough to clear the objective panel |
| 12 | Night: top wolf's tag overlapped the Day pill; near wolf stood ON the campfire; a hit wolf kept its HELD BY FIRE tag | Top wolf moved down (tag clears the pill); near wolf moved beside the fire; spearHit now sets flee on a non-lethal hit (real gameplay fix — the flee state was missing from the fresh rewrite) |
| 13 | HUD small (hearts 22px, hotbar 560 wide, day pill 20px) | Hearts 28px, hotbar 640 wide, day pill 24px bold, craft bar laid out by measured width |

## Files written fresh in-session

`game/src/`: config.js, random.js, world.js, player.js, gather.js,
craft.js, threat.js, daynight.js, audio.js, render.js, hud.js,
shots.js, main.js; `game/index.html`; `main.ts`; `serve.ts`;
`LICENSE` (with SPDX line), `README.md` (3 live badges),
`WIN_THESIS.md`, this file. `vendor/makefun-game.ts` copied verbatim
from v1 (diff-verified identical); `.makefun/owner.json` copied as-is
(wallet 5MyS28g…).

## Authorship

Every game file above was written fresh in this session. v1's files
were read as design reference only; no v1 source was copied verbatim
(except vendor/makefun-game.ts, which the rules allow). The
entrypoint `main.ts` is a fresh restructure (caps object, try/catch
dossier write, plain-English comments) — it carries authored lines.

## Screenshot capture

Headless Chrome (chromium_headless_shell-1255) via `serve.ts` on
127.0.0.1:8901, `?shot=cover|day|night|dawn&seed=7`, window
1280×720, virtual-time-budget 8000, fresh profile per shot
(`--user-data-dir` temp dir — a shared profile caches the ES modules
and silently serves stale code). PNG → JPEG quality 88 via PIL.

| Shot | Size | Bytes |
|---|---|---|
| 1-cover.jpg | 1280×720 | 92,526 |
| 2-day.jpg | 1280×720 | 80,331 |
| 3-night.jpg | 1280×720 | 101,936 |
| 4-dawn.jpg | 1280×720 | 100,154 |

All ≤ 256 KiB. Total 374,947 bytes.

## 768×480 readability check — PASS

Each shot was shrunk to 768×432 (the judge's effective size for a
16:9 screenshot in a 768×480 view) and read cold:

- **Cover:** all 7 criterion-1 elements unmistakable in 5 seconds —
  big ASH centre, orange sun + "DAY 3 • 18:48 • DUSK", 5 hearts +
  HUNGER bar, hotbar "WOOD 22 STONE 10 BERRY 6 PELT 1", CAMPFIRE +
  WALL labelled, two wolves with red WOLF! tags. The story (dusk,
  built camp, wolves at the treeline) reads instantly.
- **Day:** Ash mid-chop on a tree (gather ring + "+1 WOOD"), campfire
  beside him, big yellow sun, "DAY 2 • 11:03 • DAY". Clean.
- **Night:** dark, moon, "DAY 3 • 23:01 • NIGHT", five wolves with
  HELD BY FIRE tags, one being speared (HIT! + spear arc), campfire
  pool of light, wall. Reads as night defence.
- **Dawn:** "DAY 4 — YOU SURVIVED!" strip, sunrise, 5-segment wall,
  campfire, two labelled PELTs on the ground, hotbar. The WALL label
  sits tight under the banner (16px gap) but is legible.

## Verification

- **Determinism:** `main.ts` run twice → `diff -r` identical
  (`/tmp/out1` vs `/tmp/out2`).
- **Sealed gate:** dossier.json 569,003 bytes (limit 1,572,864 —
  margin ~1 MB); 4 images; game/ 14 files, 65,465 bytes;
  screenshots/ 4 files, 374,947 bytes. All caps pass.
- **Staging honesty:** every shot is a real render of the real game.
  Staging drives the real systems (real gathers, real crafts with
  real costs, real wolf spawns); the numbers on screen were earned
  by the same functions the player uses. Nothing is faked.

## Per-shot changes (vs v1)

- **Cover (dusk, Day 3 18:48):** zoomed camera; Ash big centre with
  spear; campfire + 3 walls labelled; two hunting wolves with WOLF!
  tags; orange sun in-frame; HUD bigger; toast "Dusk — the wolves
  are at the treeline".
- **Day (Day 2 11:03):** Ash chopping a tree with the gather ring
  at 0.6, "+1 WOOD" float; campfire built up-left of the tree (not
  on it); big yellow morning sun; full hearts, hunger 82.
- **Night (Day 3 23:01):** dark night, moon, 5 wolves closing in
  (4 held by fire, 1 being speared with HIT! + arc); campfire pool
  of light; 2 walls; hunger low (24, orange bar) — the pressure
  shows.
- **Dawn (Day 4 06:14):** slim "YOU SURVIVED!" strip; sunrise;
  5-segment wall; campfire; two labelled PELTs where wolves fell;
  hotbar "WOOD 9 STONE 7 BERRY 5 PELT 0".

## Honest assessment

v2 is strictly more legible than v1 at judge size and fixes the
exact thing round 1 scored first (criterion 1). Top 200 is credible
(v1 was #532; the fix targets the judge's first criterion directly).
Top 50 is a stretch — it needs +482 places and the field's top
entries are also iterating. Expected round 2: ~150–400.
