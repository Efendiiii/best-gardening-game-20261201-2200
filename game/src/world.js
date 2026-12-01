// Simulation: every rule of Sunnyvale Garden, DOM-free. The browser, the
// Node playtest and the autopilot all drive the game through these calls.
import {
  CAN_PER_DAY, CROPS, GARDEN, GOAL_COINS, TOTAL_DAYS, WEATHER, WEED_CHANCE,
  WILT_DRY_NIGHTS, cropById, growthFactor, seasonOfDay,
} from './config.js';
import { pickWeighted } from './random.js';
import { basketValue, plotAt, pushLog } from './state.js';

export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.wilted) return 5; // wilted draws its own look
  return Math.min(4, Math.floor(plot.growth * 5));
}

// --- tools ---------------------------------------------------------------

export function useTool(state, bed, col) {
  const plot = plotAt(state, bed, col);
  if (!plot) return { ok: false, message: 'No plot there', sound: 'error' };
  switch (state.tool) {
    case 'hoe': return till(state, plot);
    case 'seeds': return plant(state, plot);
    case 'can': return water(state, plot);
    case 'hand': return harvest(state, plot);
    case 'shovel': return clear(state, plot);
    default: return { ok: false, message: 'Pick a tool first', sound: 'error' };
  }
}

function till(state, plot) {
  if (plot.tilled) return { ok: false, message: 'Already tilled', sound: 'error' };
  plot.tilled = true;
  pushLog(state, 'Tilled a plot.');
  return { ok: true, message: 'Tilled', sound: 'dig' };
}

function plant(state, plot) {
  if (!plot.tilled) return { ok: false, message: 'Till the soil first', sound: 'error' };
  if (plot.weed) return { ok: false, message: 'Clear the weed first', sound: 'error' };
  if (plot.crop) return { ok: false, message: 'Something already grows here', sound: 'error' };
  const crop = cropById(state.selectedCrop);
  if (state.seeds[crop.id] <= 0) return { ok: false, message: `No ${crop.name} seeds — buy some at the market (S)`, sound: 'error' };
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.dryNights = 0;
  plot.wilted = false;
  state.planted += 1;
  pushLog(state, `Planted ${crop.name}.`);
  return { ok: true, message: `Planted ${crop.name}`, sound: 'plant' };
}

function water(state, plot) {
  if (!plot.tilled) return { ok: false, message: 'Nothing to water here', sound: 'error' };
  if (!plot.crop) return { ok: false, message: 'Nothing planted here', sound: 'error' };
  if (plot.wilted) return { ok: false, message: 'Wilted — clear it with the shovel', sound: 'error' };
  if (plot.watered) return { ok: false, message: 'Already watered today', sound: 'error' };
  if (state.waterLeft <= 0) return { ok: false, message: 'Can is empty — it refills tomorrow (rain is free)', sound: 'error' };
  state.waterLeft -= 1;
  plot.watered = true;
  plot.dryNights = 0;
  state.wateredCount += 1;
  pushLog(state, 'Watered a crop.');
  return { ok: true, message: 'Watered', sound: 'water' };
}

function harvest(state, plot) {
  if (!plot.crop) return { ok: false, message: 'Nothing to harvest', sound: 'error' };
  if (plot.wilted) return { ok: false, message: 'Wilted — clear it with the shovel', sound: 'error' };
  if (plot.growth < 1) {
    const stage = ['seed', 'sprout', 'growing', 'budding'][growthStage(plot)] ?? 'growing';
    return { ok: false, message: `Not ripe yet — still ${stage}`, sound: 'error' };
  }
  const crop = cropById(plot.crop);
  state.basket[crop.id] += 1;
  state.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  plot.dryNights = 0;
  pushLog(state, `Harvested ${crop.name}!`);
  return { ok: true, message: `Harvested ${crop.name}`, sound: 'harvest' };
}

function clear(state, plot) {
  if (plot.weed) {
    plot.weed = false;
    pushLog(state, 'Pulled a weed.');
    return { ok: true, message: 'Weed pulled', sound: 'dig' };
  }
  if (plot.wilted) {
    plot.crop = null;
    plot.growth = 0;
    plot.wilted = false;
    plot.dryNights = 0;
    pushLog(state, 'Cleared a wilted crop.');
    return { ok: true, message: 'Cleared wilted crop', sound: 'dig' };
  }
  return { ok: false, message: 'Nothing to clear here', sound: 'error' };
}

// --- market --------------------------------------------------------------

export function buySeed(state, cropId, count = 1) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, message: 'Unknown crop', sound: 'error' };
  const cost = crop.seed * count;
  if (state.coins < cost) return { ok: false, message: `Need ${cost} coins for ${count}x ${crop.name}`, sound: 'error' };
  state.coins -= cost;
  state.seeds[cropId] += count;
  pushLog(state, `Bought ${count}x ${crop.name} seed for ${cost} coins.`);
  return { ok: true, message: `Bought ${count}x ${crop.name}`, sound: 'coin' };
}

export function sellBasket(state) {
  const value = basketValue(state);
  if (value <= 0) return { ok: false, message: 'Basket is empty', sound: 'error' };
  state.coins += value;
  state.earned += value;
  for (const c of CROPS) state.basket[c.id] = 0;
  pushLog(state, `Sold the harvest for ${value} coins!`);
  return { ok: true, message: `Sold harvest for ${value} coins`, sound: 'coin' };
}

export function cycleCrop(state, dir) {
  const idx = CROPS.findIndex((c) => c.id === state.selectedCrop);
  const next = CROPS[(idx + dir + CROPS.length) % CROPS.length];
  state.selectedCrop = next.id;
  return next;
}

// --- days ----------------------------------------------------------------

export function endDay(state, rng) {
  if (state.over) return { ok: false, message: 'Season is over', sound: 'error' };
  const season = seasonOfDay(state.day);
  const weather = pickWeighted(rng, WEATHER);
  state.weather = weather.id;
  state.lastRain = weather.rain;

  let grew = 0;
  let wiltedNow = 0;
  let weedsNow = 0;
  for (const plot of state.plots) {
    if (plot.crop && !plot.wilted) {
      const wet = plot.watered || weather.rain;
      if (wet) {
        const crop = cropById(plot.crop);
        const before = plot.growth;
        // Growth is rounded so a crop never stalls a hair short of ripe.
        plot.growth = Math.min(1, Math.round((plot.growth + growthFactor(crop, season.id) / crop.days) * 1e6) / 1e6);
        if (plot.growth > before) grew += 1;
        plot.dryNights = 0;
      } else {
        plot.dryNights += 1;
        if (plot.dryNights >= WILT_DRY_NIGHTS) {
          plot.wilted = true;
          wiltedNow += 1;
        }
      }
    }
    // Rain keeps the soil wet into the next day; a dry night dries it out.
    plot.watered = weather.rain ? true : false;
    if (!plot.crop && plot.tilled && !plot.weed && rng() < WEED_CHANCE) {
      plot.weed = true;
      weedsNow += 1;
    }
  }

  state.day += 1;
  state.waterLeft = CAN_PER_DAY; // the can refills every morning
  const lines = [];
  if (weather.rain) lines.push('Rain fell overnight — every plot is watered!');
  else lines.push(`Day ${state.day}: ${seasonOfDay(state.day).name}. ${grew} crop${grew === 1 ? '' : 's'} grew.`);
  if (wiltedNow > 0) lines.push(`${wiltedNow} crop${wiltedNow === 1 ? '' : 's'} wilted from thirst!`);
  if (weedsNow > 0) lines.push(`${weedsNow} weed${weedsNow === 1 ? '' : 's'} sprouted.`);
  for (const line of lines) pushLog(state, line);

  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.coins + basketValue(state) >= GOAL_COINS;
    pushLog(state, state.won ? 'Season complete — goal reached!' : 'Season complete.');
  }
  return { ok: true, message: `Day ${state.day}`, sound: 'day' };
}

export function plotRect(bed, col) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + bed * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}
