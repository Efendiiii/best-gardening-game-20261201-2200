// Rendering: every pixel of Sunnyvale Garden on one 2D canvas. Flat vector
// art, drawn fresh each frame — no image assets, no network.
import {
  CANVAS_H, CANVAS_W, CAN_PER_DAY, CROPS, DAYS_PER_SEASON, GARDEN, GOAL_COINS, PANEL,
  SEASONS, TOOLS, TOTAL_DAYS, cropById, seasonOfDay,
} from './config.js';
import { basketCount, basketValue, plotAt } from './state.js';
import { growthStage, plotRect } from './world.js';

const INK = '#2d2118';
const CREAM = '#fff8e7';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, { size = 16, color = INK, weight = '600', align = 'left', font = 'system-ui, sans-serif' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 2.4, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPlant(ctx, plot, rect) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 14;
  const crop = cropById(plot.crop);
  const stage = growthStage(plot);
  if (!crop || stage < 0) return;
  if (plot.wilted) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 16, base - 14, cx - 26, base - 4);
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + 14, base - 12, cx + 24, base - 2);
    ctx.stroke();
    text(ctx, 'WILTED', cx, rect.y + 18, { size: 11, color: '#8a6d3b', weight: '800', align: 'center' });
    return;
  }
  const color = crop.colors[stage];
  if (stage === 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx - 8, base - 4, 4, 0, Math.PI * 2);
    ctx.arc(cx + 8, base - 4, 4, 0, Math.PI * 2);
    ctx.arc(cx, base - 8, 4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const height = [18, 34, 52, 66][stage - 1] ?? 66;
  ctx.strokeStyle = '#4a7c2f';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.lineTo(cx, base - height);
  ctx.stroke();
  drawLeaf(ctx, cx, base - height * 0.45, 22, -0.7, '#5da24a');
  drawLeaf(ctx, cx, base - height * 0.6, 22, 0.7, '#6db352');
  if (stage >= 2) drawLeaf(ctx, cx, base - height * 0.8, 18, -0.4, '#7ec850');
  if (stage === 3) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, base - height - 6, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 4) {
    ctx.fillStyle = color;
    for (const [dx, dy] of [[-12, -8], [12, -8], [0, -16]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base - height + dy + 8, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - 14, base - height - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 10, base - height - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWeed(ctx, rect) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 14;
  ctx.strokeStyle = '#3f7a26';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const dx of [-18, -6, 6, 18]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 0.4, base);
    ctx.quadraticCurveTo(cx + dx, base - 26, cx + dx * 1.2, base - 40);
    ctx.stroke();
  }
  text(ctx, 'WEED', cx, rect.y + 18, { size: 11, color: '#3f7a26', weight: '800', align: 'center' });
}

export function drawPlot(ctx, state, bed, col) {
  const plot = plotAt(state, bed, col);
  const rect = plotRect(bed, col);
  const hovered = state.hover && state.hover.bed === bed && state.hover.col === col;
  ctx.fillStyle = plot.tilled ? '#6b4a2f' : '#8a9a5b';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  if (plot.tilled) {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      const y = rect.y + (rect.h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(rect.x + 8, y);
      ctx.lineTo(rect.x + rect.w - 8, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(rect.x + 16 + i * 22, rect.y + 22 + (i % 2) * 40, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, 'untilled', rect.x + rect.w / 2, rect.y + rect.h - 8, { size: 11, color: 'rgba(255,255,255,0.85)', align: 'center' });
  }
  if (plot.watered && plot.crop) {
    ctx.fillStyle = 'rgba(80,160,255,0.35)';
    rr(ctx, rect.x + 4, rect.y + rect.h - 22, rect.w - 8, 16, 6);
    ctx.fill();
    text(ctx, '~ wet ~', rect.x + rect.w / 2, rect.y + rect.h - 10, { size: 10, color: '#dceeff', align: 'center' });
  }
  if (plot.weed) drawWeed(ctx, rect);
  else drawPlant(ctx, plot, rect);
  if (plot.crop && growthStage(plot) === 4) {
    ctx.strokeStyle = '#ffd93d';
    ctx.lineWidth = 4;
    rr(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffd93d';
    rr(ctx, rect.x + rect.w / 2 - 34, rect.y + 6, 68, 20, 9);
    ctx.fill();
    text(ctx, 'READY', rect.x + rect.w / 2, rect.y + 21, { size: 12, color: INK, weight: '800', align: 'center' });
  }
  if (hovered) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    rr(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 10);
    ctx.stroke();
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#3f6b2f';
  ctx.fillRect(0, 0, CANVAS_W, 128);
  ctx.fillStyle = '#ffd93d';
  ctx.beginPath();
  ctx.arc(70, 52, 26, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'SUNNYVALE GARDEN', 108, 48, { size: 34, color: '#fff', weight: '800' });
  text(ctx, 'Grow · Water · Harvest · Sell — reach 150 coins in 28 days', 108, 76, { size: 15, color: '#d8f0c0' });
  const season = seasonOfDay(state.day);
  text(ctx, `Day ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`, 108, 106, { size: 16, color: '#fff', weight: '700' });
  text(ctx, `${season.name} · ${state.weather === 'rain' ? 'Rainy' : state.weather === 'cloudy' ? 'Cloudy' : 'Sunny'}`, 260, 106, { size: 16, color: '#ffe9a3', weight: '700' });
  // Coins + goal
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, 560, 24, 300, 80, 12);
  ctx.fill();
  text(ctx, `Coins: ${state.coins}`, 580, 56, { size: 24, color: '#ffd93d', weight: '800' });
  text(ctx, `💧 ${state.waterLeft}/${CAN_PER_DAY}`, 840, 56, { size: 14, color: '#bfe3ff', weight: '700', align: 'right' });
  const progress = Math.min(1, (state.coins + basketValue(state)) / GOAL_COINS);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 580, 66, 260, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd93d';
  rr(ctx, 580, 66, Math.max(16, 260 * progress), 16, 8);
  ctx.fill();
  text(ctx, `Goal ${GOAL_COINS} — ${Math.round(progress * 100)}%`, 580, 100, { size: 12, color: '#fff' });
  // End day button
  ctx.fillStyle = state.over ? '#888' : '#ff8c42';
  rr(ctx, 900, 30, 170, 68, 12);
  ctx.fill();
  text(ctx, state.over ? 'SEASON OVER' : 'End Day  (Space)', 985, 72, { size: 17, color: '#fff', weight: '800', align: 'center' });
  // Mute + market buttons
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, 1090, 30, 170, 32, 8);
  ctx.fill();
  text(ctx, 'Market  (S)', 1175, 52, { size: 15, color: '#fff', weight: '700', align: 'center' });
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, 1090, 66, 170, 32, 8);
  ctx.fill();
  text(ctx, state.muted ? 'Sound: off  (M)' : 'Sound: on  (M)', 1175, 88, { size: 15, color: '#fff', weight: '700', align: 'center' });
}

function drawBeds(ctx, state) {
  for (let bed = 0; bed < GARDEN.beds; bed += 1) {
    const y = GARDEN.y + bed * (GARDEN.plotH + GARDEN.gapY) - 8;
    ctx.fillStyle = '#a9805a';
    rr(ctx, GARDEN.x - 10, y, GARDEN.plotsPerBed * (GARDEN.plotW + GARDEN.gapX) + 6, GARDEN.plotH + 16, 14);
    ctx.fill();
    for (let col = 0; col < GARDEN.plotsPerBed; col += 1) drawPlot(ctx, state, bed, col);
  }
  text(ctx, 'Click a plot with the selected tool  ·  1-5 switch tools  ·  Q/E change seed  ·  Can holds 10 waters a day', GARDEN.x, 148 + 3 * (GARDEN.plotH + GARDEN.gapY) + 8, { size: 13, color: '#6b5a44' });
}

function drawPanel(ctx, state) {
  ctx.fillStyle = CREAM;
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 2;
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.stroke();
  let y = PANEL.y + 28;
  text(ctx, 'TOOLS', PANEL.x + 16, y, { size: 15, weight: '800', color: '#8a6d3b' });
  y += 12;
  TOOLS.forEach((tool, i) => {
    const bx = PANEL.x + 16 + i * 64;
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#3f6b2f' : '#efe6cf';
    rr(ctx, bx, y, 56, 56, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd93d';
      ctx.lineWidth = 3;
      rr(ctx, bx, y, 56, 56, 10);
      ctx.stroke();
    }
    text(ctx, tool.key, bx + 28, y + 20, { size: 12, color: selected ? '#ffd93d' : '#8a6d3b', weight: '800', align: 'center' });
    text(ctx, toolIcon(tool.id), bx + 28, y + 44, { size: 20, align: 'center' });
    text(ctx, tool.name, bx + 28, y + 70, { size: 10, color: INK, align: 'center' });
  });
  y += 92;
  // Selected seed
  const crop = cropById(state.selectedCrop);
  text(ctx, 'SEED IN HAND', PANEL.x + 16, y, { size: 15, weight: '800', color: '#8a6d3b' });
  y += 24;
  ctx.fillStyle = '#f2e6c8';
  rr(ctx, PANEL.x + 16, y, PANEL.w - 32, 44, 10);
  ctx.fill();
  ctx.fillStyle = crop.colors[4];
  ctx.beginPath();
  ctx.arc(PANEL.x + 40, y + 22, 12, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${crop.name}  ·  ${state.seeds[crop.id]} seeds  ·  ${crop.days} days`, PANEL.x + 60, y + 27, { size: 14, weight: '700' });
  text(ctx, 'Q / E', PANEL.x + PANEL.w - 28, y + 27, { size: 13, color: '#8a6d3b', align: 'right' });
  y += 64;
  // Seed inventory
  text(ctx, 'SEED INVENTORY', PANEL.x + 16, y, { size: 15, weight: '800', color: '#8a6d3b' });
  y += 8;
  for (const c of CROPS) {
    y += 22;
    ctx.fillStyle = c.colors[4];
    ctx.beginPath();
    ctx.arc(PANEL.x + 24, y - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    const season = seasonOfDay(state.day);
    const fav = c.season === season.id ? ' ★' : '';
    text(ctx, `${c.name} — ${state.seeds[c.id]} seeds`, PANEL.x + 38, y, { size: 13 });
    text(ctx, `${c.seed}c → ${c.sell}c${fav}`, PANEL.x + PANEL.w - 16, y, { size: 12, color: '#8a6d3b', align: 'right' });
  }
  y += 26;
  // Harvest basket
  text(ctx, `HARVEST BASKET — ${basketCount(state)} items, worth ${basketValue(state)} coins`, PANEL.x + 16, y, { size: 15, weight: '800', color: '#8a6d3b' });
  y += 24;
  const items = CROPS.filter((c) => state.basket[c.id] > 0).map((c) => `${c.name} x${state.basket[c.id]}`);
  text(ctx, items.length ? items.join('  ·  ') : 'Empty — harvest ripe crops, then sell at the market.', PANEL.x + 16, y, { size: 13, color: items.length ? INK : '#8a6d3b' });
  y += 30;
  // Calendar
  text(ctx, 'SEASON CALENDAR', PANEL.x + 16, y, { size: 15, weight: '800', color: '#8a6d3b' });
  y += 10;
  const cell = 27;
  const cellGap = 3;
  for (let s = 0; s < 4; s += 1) {
    const sy = y + s * 26;
    ctx.fillStyle = SEASONS[s].color;
    ctx.beginPath();
    ctx.arc(PANEL.x + 24, sy + 8, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, SEASONS[s].name, PANEL.x + 38, sy + 13, { size: 12, weight: '700' });
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const cx = PANEL.x + 120 + d * (cell + cellGap);
      const isToday = day === Math.min(state.day, TOTAL_DAYS);
      const isPast = day < state.day;
      ctx.fillStyle = isToday ? '#3f6b2f' : isPast ? '#d8cdb4' : '#f2e6c8';
      rr(ctx, cx, sy, cell, 20, 5);
      ctx.fill();
      text(ctx, String(day), cx + cell / 2, sy + 15, { size: 11, color: isToday ? '#fff' : INK, weight: isToday ? '800' : '600', align: 'center' });
    }
  }
  y += 4 * 26 + 14;
  // Log
  text(ctx, 'GARDEN LOG', PANEL.x + 16, y, { size: 15, weight: '800', color: '#8a6d3b' });
  y += 20;
  for (const line of state.log.slice(-3)) {
    y += 18;
    text(ctx, line.length > 52 ? line.slice(0, 51) + '…' : line, PANEL.x + 16, y, { size: 12, color: '#6b5a44' });
  }
}

function toolIcon(id) {
  return { hoe: '⛏', seeds: '🌱', can: '💧', hand: '✋', shovel: '🪏' }[id] ?? '•';
}

function drawToolInHand(ctx, state) {
  if (!state.mouse || state.screen !== 'play') return;
  const { x, y } = state.mouse;
  if (x < GARDEN.x || x > GARDEN.x + 6 * (GARDEN.plotW + GARDEN.gapX) || y < GARDEN.y || y > GARDEN.y + 3 * (GARDEN.plotH + GARDEN.gapY)) return;
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = 'rgba(255,248,231,0.95)';
  rr(ctx, x + 14, y - 34, 46, 46, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 2;
  rr(ctx, x + 14, y - 34, 46, 46, 10);
  ctx.stroke();
  text(ctx, toolIcon(state.tool), x + 37, y - 2, { size: 26, align: 'center' });
  ctx.restore();
}

function drawMarket(ctx, state) {
  ctx.fillStyle = 'rgba(30,20,10,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 640;
  const h = 560;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  ctx.fillStyle = CREAM;
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16);
  ctx.stroke();
  text(ctx, '🌻  SUNNYVALE MARKET  🌻', x + w / 2, y + 48, { size: 28, weight: '800', align: 'center' });
  text(ctx, `Your coins: ${state.coins}   ·   Basket worth: ${basketValue(state)} coins`, x + w / 2, y + 78, { size: 16, color: '#8a6d3b', align: 'center' });
  let rowY = y + 110;
  text(ctx, 'BUY SEEDS — click a row to buy 1 seed', x + 28, rowY, { size: 15, weight: '800', color: '#8a6d3b' });
  rowY += 14;
  for (const c of CROPS) {
    rowY += 8;
    const season = seasonOfDay(state.day);
    const fav = c.season === season.id ? ' ★ in season — grows fast!' : '';
    ctx.fillStyle = '#f2e6c8';
    rr(ctx, x + 28, rowY, w - 56, 44, 10);
    ctx.fill();
    ctx.fillStyle = c.colors[4];
    ctx.beginPath();
    ctx.arc(x + 52, rowY + 22, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${c.name} — ${c.seed} coins`, x + 72, rowY + 27, { size: 16, weight: '700' });
    text(ctx, `you own ${state.seeds[c.id]}${fav}`, x + w - 28, rowY + 27, { size: 13, color: '#8a6d3b', align: 'right' });
    rowY += 44;
  }
  rowY += 22;
  ctx.fillStyle = '#3f6b2f';
  rr(ctx, x + 28, rowY, w - 56, 52, 10);
  ctx.fill();
  text(ctx, `SELL ALL HARVEST — +${basketValue(state)} coins`, x + w / 2, rowY + 34, { size: 18, color: '#fff', weight: '800', align: 'center' });
  rowY += 66;
  ctx.fillStyle = '#8a6d3b';
  rr(ctx, x + w / 2 - 90, rowY, 180, 44, 10);
  ctx.fill();
  text(ctx, 'Close  (S / Esc)', x + w / 2, rowY + 29, { size: 16, color: '#fff', weight: '700', align: 'center' });
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(46,80,32,0.88)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Decorative garden strip, kept inside the garden area (never over the panel).
  for (let i = 0; i < 6; i += 1) {
    const cx = 90 + i * 140;
    ctx.strokeStyle = '#4a7c2f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, 700);
    ctx.lineTo(cx, 640);
    ctx.stroke();
    drawLeaf(ctx, cx, 660, 26, -0.6, '#7ec850');
    drawLeaf(ctx, cx, 650, 26, 0.6, '#5da24a');
    ctx.fillStyle = ['#ffd93d', '#ff7f2a', '#e8382a', '#d6a6ff'][i % 4];
    ctx.beginPath();
    ctx.arc(cx, 632, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, '🌻', CANVAS_W / 2, 190, { size: 72, align: 'center' });
  text(ctx, 'SUNNYVALE GARDEN', CANVAS_W / 2, 260, { size: 56, color: '#fff', weight: '800', align: 'center' });
  text(ctx, 'A tiny gardening game — till, plant, water, harvest, sell.', CANVAS_W / 2, 300, { size: 20, color: '#d8f0c0', align: 'center' });
  text(ctx, 'Reach 150 coins in 28 days. Rain waters for free. Crops grow fastest in their season.', CANVAS_W / 2, 330, { size: 17, color: '#d8f0c0', align: 'center' });
  text(ctx, 'Mouse + keyboard:  1-5 tools  ·  Q/E change seed  ·  Space ends the day  ·  S opens the market', CANVAS_W / 2, 368, { size: 16, color: '#ffe9a3', align: 'center' });
  ctx.fillStyle = '#ff8c42';
  rr(ctx, CANVAS_W / 2 - 170, 410, 340, 72, 14);
  ctx.fill();
  text(ctx, '▶  Start Gardening', CANVAS_W / 2, 457, { size: 26, color: '#fff', weight: '800', align: 'center' });
  text(ctx, 'Original game made for the make.fun gardening bounty', CANVAS_W / 2, 540, { size: 14, color: '#b8d8a0', align: 'center' });
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(30,20,10,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 620;
  const h = 420;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  ctx.fillStyle = CREAM;
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  text(ctx, state.won ? '🏆  GOAL REACHED!' : '🌱  SEASON COMPLETE', x + w / 2, y + 70, { size: 36, weight: '800', align: 'center' });
  text(ctx, state.won
    ? `You grew a fortune: ${state.coins + basketValue(state)} coins — past the ${GOAL_COINS} goal!`
    : `You finished with ${state.coins + basketValue(state)} coins — the goal was ${GOAL_COINS}.`, x + w / 2, y + 112, { size: 17, align: 'center' });
  text(ctx, `Planted ${state.planted} · Harvested ${state.harvested} · Watered ${state.wateredCount} times · Earned ${state.earned} coins`, x + w / 2, y + 152, { size: 15, color: '#8a6d3b', align: 'center' });
  text(ctx, 'Press R to play again', x + w / 2, y + 196, { size: 18, weight: '700', align: 'center' });
  ctx.fillStyle = '#3f6b2f';
  rr(ctx, x + w / 2 - 130, y + 230, 260, 60, 12);
  ctx.fill();
  text(ctx, '↻  Play Again  (R)', x + w / 2, y + 268, { size: 20, color: '#fff', weight: '800', align: 'center' });
}

export function render(ctx, state) {
  const season = seasonOfDay(state.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Soft sun + clouds
  ctx.fillStyle = 'rgba(255,240,180,0.9)';
  ctx.beginPath();
  ctx.arc(1180, 60, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [[300, 60, 1], [520, 40, 0.7], [820, 70, 0.85]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawTopBar(ctx, state);
  drawBeds(ctx, state);
  drawPanel(ctx, state);
  drawToolInHand(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'market') drawMarket(ctx, state);
  if (state.over) drawGameOver(ctx, state);
}
