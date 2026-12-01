# WIN THESIS — Emberfall Isle v2

Bounty: best-survival-game-20261130-2200 ($100, top 50, 1st $20).
Deadline: 2 Dec 2026 06:00 WITA. Round 2 cutoff: 1 Dec 18:00 WITA.
Judge: z-ai/glm-5.3-flash, pairwise, no ties. Criteria, most important first:
(1) complete survival game SHOWN in screenshots, (2) fun/depth,
(3) feel/polish, (4) look/originality, (5) structure.

## Where v1 stands

v1 "Mild Apex" (sub 01a22e99) — Round 1: **#532 of 5,597** (top 9.5%).
482 places from the prize zone (top 50), 332 from the top-200 cut
(the bar to reach the final heat). The game is complete and the code is
sound; the round-1 verdict says the SCREENSHOTS did not sell it.

## The v2 angle — screenshot-first re-stage, not a code rewrite

The judge sees the game almost entirely through 4 screenshots at
768×480. v1's cover passed a 7-element checklist, but at judge size its
elements were small, sparse and ambiguous: Ash ~30px, wolves ~55px at
the frame edges (read as black cats), campfire ~40px, a huge empty
green field with the action on ~15% of the frame, a pale sun half cut
off, and a win banner that hid the scene it celebrated.

v2 changes the STAGING first and the code only where it makes the
screenshots stronger:

- **Camera zoom 1.7x.** The view is now a 753×424 patch of island
  around Ash instead of the whole 1760×1080 world. Everything on
  screen is ~70% larger: Ash ~70px tall, wolves ~95px wide, campfire
  flame ~70px. The stage is dense — trees, stones and berry bushes
  fill the frame instead of empty grass.
- **Bigger sun/moon, clamped in-frame.** Sun r52 (dusk: orange),
  moon r38, never cut off at an edge.
- **Bigger campfire (stone ring r26, flame 42) and taller/wider walls
  (48×56, pointed stakes).** Both carry labels (CAMPFIRE, WALL).
- **Wolves re-staged close to camp, inside the zoomed frame, with
  tags.** Hunting wolves carry a red WOLF! tag; wolves held by the
  fire carry HELD BY FIRE. The cover shows two hunting wolves; the
  night shot shows five closing in, one being speared (HIT! + spear
  arc visible).
- **Bigger HUD.** Hearts 28px, hotbar 640 wide, day pill 24px bold,
  name tag 16px bold on a dark pill. Craft bar laid out by measured
  width so buttons never overlap.
- **Slim win banner** (top strip, y 68–156) instead of v1's tall panel
  — the wall, sunrise, loot and Ash stay visible below the words.
- **Denser island.** Node counts 22 trees / 16 stones / 14 bushes
  (was 14/10/9), min-distance 80, plus a guaranteed camp cluster of
  6 nodes near the camp.
- **Night reads as night.** Darkness 0.72 (was 0.62); the firelight
  hole is smaller than the gameplay radius so the light pools around
  the camp and the wolves prowl at its edge.
- **Loot is labelled.** A dropped pelt carries a PELT tag — an
  unlabeled brown oval reads as a stone.
- **A hit wolf flees.** (Real gameplay fix found while staging the
  night shot: v2's first spearHit never set the flee state, so a hit
  wolf kept its HELD BY FIRE tag while being speared.)

The 4 shots read as an instant story: **day gather → dusk build →
night defend → dawn survive.**

## Honest assessment

- v2 is strictly more legible than v1 at judge size: every criterion-1
  element is bigger, labelled, and in-frame, and the night shot now
  reads as night. The cover at 768×480 names all 7 elements in 5
  seconds (verified — see BUILD_LOG.md).
- **Top 200 is credible.** v1 was #532; the staging fixes address
  exactly what the judge scores first (criterion 1, "complete survival
  game SHOWN"). A jump of 332+ places into the top 200 is the
  realistic gain.
- **Top 50 is a stretch, not a promise.** It needs +482 places in a
  field of 5,597 where the top entries are also iterating. v2's
  advantage is legibility, not a new game — if the judge's top 50 is
  dominated by entries with deeper systems (base-building, weather,
  NPCs), v2 will not displace them on screenshots alone.
- The honest expectation: **round 2 rank ~150–400** (top 200 likely,
  top 50 possible only if the field's top half is as screenshot-thin
  as v1 was).

## What v2 does NOT do

No new systems, no new mechanics, no code polish for its own sake.
The game underneath is the same complete loop (gather → craft →
defend → survive 3 nights). Every change exists to make the
screenshots — the judge's view — unmistakable.
