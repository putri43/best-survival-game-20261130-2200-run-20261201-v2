// Day and night: the clock, the phases, and the light that follows
// them. The day-night loop IS the game — every shot shows the clock.
import {
  DAY_SECONDS, MINUTES_PER_DAY,
  NIGHT_START_MIN, NIGHT_END_MIN,
  DUSK_START_MIN, DAWN_START_MIN,
  WIN_DAY, WIN_MINUTE,
} from './config.js';

function newClock() {
  return { day: 1, minutes: 8 * 60, totalSeconds: 0 };
}

// Advance the clock; returns 'dusk' | 'night' | 'dawn' when a phase
// edge is crossed this tick, else null.
function tickClock(clock, dt) {
  const before = phaseAt(clock);
  clock.totalSeconds += dt;
  clock.minutes += (MINUTES_PER_DAY / DAY_SECONDS) * dt;
  if (clock.minutes >= MINUTES_PER_DAY) {
    clock.minutes -= MINUTES_PER_DAY;
    clock.day += 1;
  }
  const after = phaseAt(clock);
  return before === after ? null : after;
}

function phaseAt(clock) {
  const m = clock.minutes;
  if (m >= NIGHT_START_MIN || m < NIGHT_END_MIN) return 'night';
  if (m >= DUSK_START_MIN) return 'dusk';
  if (m >= DAWN_START_MIN && m < 8 * 60) return 'dawn';
  return 'day';
}

function atNight(clock) {
  return phaseAt(clock) === 'night';
}

// 0 = high noon, 1 = midnight — drives sky tint and darkness.
function darkLevel(clock) {
  const m = clock.minutes;
  if (m >= 10 * 60 && m < 16 * 60) return 0;
  if (m >= 16 * 60 && m < DUSK_START_MIN) return 0.12;
  if (m >= DUSK_START_MIN && m < NIGHT_START_MIN) return 0.38;
  if (m >= NIGHT_START_MIN || m < 4 * 60) return 0.72;
  if (m >= 4 * 60 && m < NIGHT_END_MIN) return 0.45;
  if (m >= NIGHT_END_MIN && m < 8 * 60) return 0.18;
  return 0.05;
}

// Sun position across the sky (0 = sunrise left, 1 = sunset right).
function sunSpot(clock) {
  const m = clock.minutes;
  const daySpan = NIGHT_START_MIN - NIGHT_END_MIN;
  const t = (m - NIGHT_END_MIN) / daySpan;
  const clamped = Math.max(0, Math.min(1, t));
  return { x: 80 + clamped * 1120, y: 150 - Math.sin(clamped * Math.PI) * 105 };
}

// Moon position for the night arc.
function moonSpot(clock) {
  const m = clock.minutes >= NIGHT_START_MIN
    ? clock.minutes - NIGHT_START_MIN
    : clock.minutes + (MINUTES_PER_DAY - NIGHT_START_MIN);
  const t = m / (MINUTES_PER_DAY - (NIGHT_START_MIN - NIGHT_END_MIN));
  const clamped = Math.max(0, Math.min(1, t));
  return { x: 90 + clamped * 1100, y: 130 - Math.sin(clamped * Math.PI) * 90 };
}

function clockLabel(clock) {
  const h = Math.floor(clock.minutes / 60) % 24;
  const m = Math.floor(clock.minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function wonYet(clock) {
  return clock.day > WIN_DAY || (clock.day === WIN_DAY && clock.minutes >= WIN_MINUTE);
}

export {
  newClock, tickClock, phaseAt, atNight, darkLevel,
  sunSpot, moonSpot, clockLabel, wonYet,
};
