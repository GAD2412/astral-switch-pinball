// Timings, labels and small helpers shared by the session and its rule files.

import { ROUTES } from '../table/astral-switch.js';

export const BALLS_PER_GAME = 3;
export const BALL_SAVE = 8;
export const RADIANT_TIME = 20;
export const ECLIPSE_TIME = 25;
export const SKILL_SHOT_TIME = 6;
export const TILT_WARNINGS = 3;
export const BALL_SEARCH = 5;
export const COMPASS = ['compassN', 'compassE', 'compassS', 'compassW'];
export const SHOT_LABEL = {
  orbit: 'ORBIT',
  orrery: 'ORRERY RAMP',
  telescope: 'TELESCOPE RAMP',
};

/** Delayed actions on the session's own clock (never wall time), so runs stay deterministic. */
export function setTimeoutFree(session, seconds, fn) {
  (session.timers ??= []).push({ left: seconds, fn });
}

export function routeColor(route) {
  return { solar: '#ffb547', lunar: '#9fd3ff', deep: '#b48cff' }[route] ?? '#ffe1a0';
}

export function stepsTo(from, to) {
  const d = (ROUTES.indexOf(to) - ROUTES.indexOf(from) + ROUTES.length) % ROUTES.length;
  return d === 2 ? -1 : d;
}

export function insertName(id) {
  return { leftOrbit: 'Left Orbit', rightOrbit: 'Right Orbit', telescope: 'Telescope', orrery: 'Orrery' }[id] ?? id;
}

export function fmt(n) {
  return Math.round(n).toLocaleString('en-US');
}
