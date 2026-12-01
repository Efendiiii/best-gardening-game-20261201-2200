// Game state: one plain object, created fresh per run. No DOM here, so the
// same file drives the browser game, the Node playtest and the autopilot.
import { CAN_PER_DAY, CROPS, GARDEN, START_COINS } from './config.js';

export function emptyPlot() {
  return { tilled: false, crop: null, growth: 0, watered: false, dryNights: 0, wilted: false, weed: false };
}

export function newGame(seed) {
  const plots = [];
  for (let bed = 0; bed < GARDEN.beds; bed += 1) {
    for (let col = 0; col < GARDEN.plotsPerBed; col += 1) {
      plots.push(emptyPlot());
    }
  }
  return {
    seed,
    screen: 'title', // title | play | market | over
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    wateredCount: 0,
    weather: 'sunny',
    lastRain: false,
    waterLeft: CAN_PER_DAY,
    tool: 'hoe',
    selectedCrop: 'sunpetal',
    seeds: Object.fromEntries(CROPS.map((c) => [c.id, c.id === 'sunpetal' ? 4 : 0])),
    basket: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    log: ['Welcome to Sunnyvale Garden!', 'Till soil, plant seeds, water daily.'],
    over: false,
    won: false,
    muted: false,
    // per-plot transient sparkle, cleared each frame by the renderer
    fx: [],
  };
}

export function seasonDay(state) {
  return state.day;
}

export function plotAt(state, bed, col) {
  return state.plots[bed * GARDEN.plotsPerBed + col];
}

export function readyPlots(state) {
  return state.plots.filter((p) => p.crop && p.growth >= 1 && !p.wilted).length;
}

export function basketValue(state) {
  return CROPS.reduce((sum, c) => sum + state.basket[c.id] * c.sell, 0);
}

export function basketCount(state) {
  return CROPS.reduce((sum, c) => sum + state.basket[c.id], 0);
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 5) state.log.shift();
}
