// Deterministic screenshot stagings (?shot=<name>&seed=<n>): each one builds
// a fixed, lively garden state so the screenshots show the game at its best.
import { CROPS } from './config.js';
import { plotAt } from './state.js';
import { plotRect } from './world.js';

function setPlot(state, bed, col, patch) {
  Object.assign(plotAt(state, bed, col), patch);
}

function tillAll(state) {
  for (const plot of state.plots) plot.tilled = true;
}

// The cover: beds with crops at stages 0/1/2/4, watering can in hand over a
// plot, seed + harvest inventory filled, season calendar on screen.
export function stageShot(state, name) {
  state.screen = 'play';
  if (name === 'title') {
    state.screen = 'title';
    return;
  }
  if (name === 'cover') {
    state.day = 3;
    state.coins = 64;
    state.earned = 24;
    tillAll(state);
    const plan = [
      ['sunpetal', 1], ['sunpetal', 0.45], ['carrot', 0.7], ['tomato', 0.55], ['corn', 0.85], ['melon', 0.3],
      ['sunpetal', 0.2], ['carrot', 1], ['tomato', 0.9], ['corn', 0.5], ['melon', 0.65], ['starberry', 0.4],
      ['sunpetal', 0.6], ['carrot', 0.35], ['tomato', 1], ['corn', 0.15], ['melon', 1], ['starberry', 0.8],
    ];
    plan.forEach(([crop, growth], i) => {
      const bed = Math.floor(i / 6);
      const col = i % 6;
      setPlot(state, bed, col, { crop, growth, watered: growth > 0.3 && growth < 1 });
    });
    state.basket.sunpetal = 2;
    state.basket.carrot = 1;
    state.seeds.sunpetal = 3;
    state.seeds.carrot = 2;
    state.seeds.tomato = 1;
    state.tool = 'can';
    const r = plotRect(1, 2);
    state.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    state.hover = { bed: 1, col: 2 };
    state.log = ['Watered Ruby Tomato.', 'Sunpetal is ready to harvest!', 'Rain is coming tonight.'];
    return;
  }
  if (name === 'harvest') {
    state.day = 9;
    state.coins = 82;
    state.earned = 42;
    tillAll(state);
    const ripe = ['sunpetal', 'carrot', 'tomato', 'corn', 'melon', 'sunpetal'];
    for (let col = 0; col < 6; col += 1) {
      setPlot(state, 0, col, { crop: ripe[col], growth: 1 });
      setPlot(state, 1, col, { crop: ripe[(col + 2) % 6], growth: 1 });
    }
    setPlot(state, 2, 0, { crop: 'sunpetal', growth: 0.5, watered: true });
    setPlot(state, 2, 1, { crop: 'tomato', growth: 0.7, watered: true });
    setPlot(state, 2, 2, { weed: true });
    setPlot(state, 2, 3, { crop: 'carrot', growth: 1 });
    state.basket.sunpetal = 3;
    state.basket.carrot = 2;
    state.basket.tomato = 1;
    state.tool = 'hand';
    const r = plotRect(0, 1);
    state.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    state.hover = { bed: 0, col: 1 };
    state.log = ['7 crops are READY!', 'Harvest them with the Hand.', 'Sell at the market (S).'];
    return;
  }
  if (name === 'market') {
    state.day = 12;
    state.coins = 47;
    state.earned = 61;
    tillAll(state);
    setPlot(state, 0, 0, { crop: 'sunpetal', growth: 0.8, watered: true });
    setPlot(state, 0, 1, { crop: 'tomato', growth: 0.4, watered: true });
    setPlot(state, 0, 2, { crop: 'corn', growth: 1 });
    setPlot(state, 1, 0, { crop: 'melon', growth: 0.6 });
    state.basket.sunpetal = 4;
    state.basket.tomato = 2;
    state.basket.corn = 1;
    state.seeds.sunpetal = 2;
    state.seeds.melon = 1;
    state.screen = 'market';
    state.log = ['Sold the harvest for 61 coins!', 'Bought 2x Ruby Tomato seed.'];
    return;
  }
  // Unknown shot name: plain early game.
  state.day = 1;
  tillAll(state);
  setPlot(state, 0, 0, { crop: 'sunpetal', growth: 0.3, watered: true });
  setPlot(state, 0, 1, { crop: 'sunpetal', growth: 0.3, watered: true });
}
