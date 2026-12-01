// Seeded PRNG (mulberry32). The same seed always builds the same
// island, so a screenshot staged today renders identically tomorrow —
// repeatable staging, repeatable play-tests.
function seededRng(seed) {
  let state = seed >>> 0;
  return function nextValue() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

// Integer in [lo, hi] from an rng function.
function intInRange(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

// One element of an array, picked by rng.
function chooseOne(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

export { seededRng, intInRange, chooseOne };
