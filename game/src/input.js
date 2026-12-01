// Input: mouse clicks and keyboard, translated into game actions.
// Hit-testing lives here so main.js stays a thin boot + loop.
import { CANVAS_H, CANVAS_W, CROPS, GARDEN, PANEL, TOOLS } from './config.js';
import { buySeed, cycleCrop, endDay, sellBasket, useTool } from './world.js';
import { playSound } from './audio.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

export function plotFromPoint(p) {
  const col = Math.floor((p.x - GARDEN.x) / (GARDEN.plotW + GARDEN.gapX));
  const bed = Math.floor((p.y - GARDEN.y) / (GARDEN.plotH + GARDEN.gapY));
  if (col < 0 || col >= GARDEN.plotsPerBed || bed < 0 || bed >= GARDEN.beds) return null;
  const relX = p.x - GARDEN.x - col * (GARDEN.plotW + GARDEN.gapX);
  const relY = p.y - GARDEN.y - bed * (GARDEN.plotH + GARDEN.gapY);
  if (relX > GARDEN.plotW || relY > GARDEN.plotH) return null;
  return { bed, col };
}

function toolFromPoint(p) {
  if (p.y < PANEL.y + 40 || p.y > PANEL.y + 96) return null;
  const i = Math.floor((p.x - PANEL.x - 16) / 64);
  return i >= 0 && i < TOOLS.length ? TOOLS[i].id : null;
}

function marketRowFromPoint(state, p) {
  const w = 640;
  const h = 560;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  let rowY = y + 110 + 14;
  for (const c of CROPS) {
    rowY += 8;
    if (p.x >= x + 28 && p.x <= x + w - 28 && p.y >= rowY && p.y <= rowY + 44) return { kind: 'buy', crop: c.id };
    rowY += 44;
  }
  rowY += 22;
  if (p.x >= x + 28 && p.x <= x + w - 28 && p.y >= rowY && p.y <= rowY + 52) return { kind: 'sell' };
  rowY += 66;
  if (p.x >= x + w / 2 - 90 && p.x <= x + w / 2 + 90 && p.y >= rowY && p.y <= rowY + 44) return { kind: 'close' };
  return null;
}

export function handleClick(state, rng, p, onSound) {
  const sound = (name) => { playSound(name, state.muted); if (onSound) onSound(name); };
  if (state.screen === 'title') {
    if (p.x >= CANVAS_W / 2 - 170 && p.x <= CANVAS_W / 2 + 170 && p.y >= 410 && p.y <= 482) {
      state.screen = 'play';
      sound('day');
      return 'started';
    }
    return null;
  }
  if (state.over) {
    if (p.x >= CANVAS_W / 2 - 130 && p.x <= CANVAS_W / 2 + 130 && p.y >= CANVAS_H / 2 - 210 + 230 && p.y <= CANVAS_H / 2 - 210 + 290) return 'restart';
    return null;
  }
  if (state.screen === 'market') {
    const hit = marketRowFromPoint(state, p);
    if (!hit) return null;
    if (hit.kind === 'buy') {
      const r = buySeed(state, hit.crop, 1);
      sound(r.sound);
      return r.message;
    }
    if (hit.kind === 'sell') {
      const r = sellBasket(state);
      sound(r.sound);
      return r.message;
    }
    state.screen = 'play';
    return 'closed market';
  }
  // Top bar buttons
  if (p.x >= 900 && p.x <= 1070 && p.y >= 30 && p.y <= 98 && !state.over) {
    const r = endDay(state, rng);
    sound(r.sound);
    if (state.over) state.screen = 'play';
    return r.message;
  }
  if (p.x >= 1090 && p.x <= 1260 && p.y >= 30 && p.y <= 62) {
    state.screen = 'market';
    return 'opened market';
  }
  if (p.x >= 1090 && p.x <= 1260 && p.y >= 66 && p.y <= 98) {
    state.muted = !state.muted;
    return state.muted ? 'sound off' : 'sound on';
  }
  const tool = toolFromPoint(p);
  if (tool) {
    state.tool = tool;
    sound('plant');
    return `tool: ${tool}`;
  }
  const plot = plotFromPoint(p);
  if (plot) {
    const r = useTool(state, plot.bed, plot.col);
    sound(r.sound);
    state.fx.push({ bed: plot.bed, col: plot.col, ok: r.ok, at: Date.now() });
    return r.message;
  }
  return null;
}

export function handleKey(state, rng, key, onSound) {
  const sound = (name) => { playSound(name, state.muted); if (onSound) onSound(name); };
  const k = key.toLowerCase();
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) {
    state.screen = 'play';
    sound('day');
    return 'started';
  }
  if (state.over && k === 'r') return 'restart';
  if (k === 'm') {
    state.muted = !state.muted;
    return state.muted ? 'sound off' : 'sound on';
  }
  if (k === 's' || k === 'escape') {
    if (state.screen === 'market') state.screen = 'play';
    else if (state.screen === 'play') state.screen = 'market';
    return state.screen === 'market' ? 'opened market' : 'closed market';
  }
  if (state.screen !== 'play') return null;
  if (k === ' ') {
    const r = endDay(state, rng);
    sound(r.sound);
    return r.message;
  }
  const tool = TOOLS.find((t) => t.key === k);
  if (tool) {
    state.tool = tool.id;
    return `tool: ${tool.id}`;
  }
  if (k === 'q' || k === 'e') {
    const crop = cycleCrop(state, k === 'q' ? -1 : 1);
    state.tool = 'seeds';
    return `seed: ${crop.name}`;
  }
  return null;
}
