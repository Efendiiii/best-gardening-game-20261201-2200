// Autopilot (?auto=1 and the Node playtest): a sensible gardener. Till
// everything, plant the best in-season crop it can afford, water the crops
// closest to ripe first (the can holds 10 a day), harvest what's ripe, sell
// the basket every day, end the day.
import { CROPS, growthFactor, seasonOfDay } from './config.js';
import { buySeed, endDay, sellBasket, useTool } from './world.js';
import { basketValue } from './state.js';

function bestCropToPlant(state) {
  const season = seasonOfDay(state.day);
  const owned = CROPS.filter((c) => state.seeds[c.id] > 0);
  if (owned.length === 0) return null;
  // Net coins per effective day of growing, in this season.
  const score = (c) => ((c.sell - c.seed) * growthFactor(c, season.id)) / c.days;
  return owned.slice().sort((a, b) => score(b) - score(a))[0];
}

function bestCropToBuy(state) {
  const season = seasonOfDay(state.day);
  const daysLeft = 28 - state.day + 1;
  const ripenable = CROPS.filter((c) => c.days <= daysLeft);
  if (ripenable.length === 0) return null;
  const score = (c) => ((c.sell - c.seed) * growthFactor(c, season.id)) / c.days;
  const pool = ripenable.filter((c) => c.season === season.id);
  return (pool.length ? pool : ripenable).slice().sort((a, b) => score(b) - score(a))[0];
}

export function autopilotDay(state, rng) {
  const notes = [];
  const liveCrops = () => state.plots.filter((p) => p.crop && !p.wilted).length;
  const emptyPlots = state.plots.filter((p) => p.tilled && !p.crop && !p.weed).length;
  const seedsHeld = CROPS.reduce((n, c) => n + state.seeds[c.id], 0);
  // 1. Top up seeds to cover the plantable plots, up to the 11-crop water
  // cap, with the best crop for today.
  const want = Math.max(0, Math.min(emptyPlots, 11 - liveCrops()) - seedsHeld);
  if (want > 0) {
    const pick = bestCropToBuy(state);
    if (pick) {
      const afford = Math.min(want, Math.floor(state.coins / pick.seed));
      if (afford > 0) {
        const r = buySeed(state, pick.id, afford);
        notes.push(r.message);
      }
    }
  }
  // 2. Harvest ripe, clear weeds/wilt, till, plant — plot by plot. The can
  // holds 10 waters a day, so keep at most 11 crops alive: extra plantings
  // would thirst, wilt, and waste their seed.
  const CROP_CAP = 11;
  for (let bed = 0; bed < 3; bed += 1) {
    for (let col = 0; col < 6; col += 1) {
      const plot = state.plots[bed * 6 + col];
      state.tool = 'hand';
      const harvested = useTool(state, bed, col);
      if (harvested.ok) notes.push(harvested.message);
      if (plot.weed || plot.wilted) {
        state.tool = 'shovel';
        useTool(state, bed, col);
      }
      if (!plot.tilled) {
        state.tool = 'hoe';
        useTool(state, bed, col);
      }
      if (plot.tilled && !plot.crop && !plot.weed && liveCrops() < CROP_CAP) {
        const crop = bestCropToPlant(state);
        if (crop) {
          state.selectedCrop = crop.id;
          state.tool = 'seeds';
          useTool(state, bed, col);
        }
      }
    }
  }
  // 3. Water the crops closest to ripe first — the can holds 10 a day.
  const thirsty = [];
  state.plots.forEach((plot, i) => {
    if (plot.crop && !plot.wilted && !plot.watered) thirsty.push({ i, growth: plot.growth });
  });
  thirsty.sort((a, b) => b.growth - a.growth);
  state.tool = 'can';
  for (const t of thirsty) {
    if (state.waterLeft <= 0) break;
    useTool(state, Math.floor(t.i / 6), t.i % 6);
  }
  // 4. Sell everything, every day, so coins compound into seeds.
  if (basketValue(state) > 0) {
    const r = sellBasket(state);
    notes.push(r.message);
  }
  // 5. End the day.
  const r = endDay(state, rng);
  notes.push(r.message);
  return notes;
}

export function autopilotSeason(state, rng, maxDays = 28) {
  const notes = [];
  while (!state.over && state.day <= maxDays) {
    notes.push(...autopilotDay(state, rng));
  }
  if (!state.over) return notes;
  if (basketValue(state) > 0) sellBasket(state);
  return notes;
}
