// Sunnyvale Garden — boot + frame loop. Parses ?seed=, ?shot= and ?auto=,
// wires mouse/keyboard, renders every animation frame, and exposes the game
// for tests as window.__game.
import { CANVAS_H, CANVAS_W } from './config.js';
import { makeRng } from './random.js';
import { newGame } from './state.js';
import { render } from './render.js';
import { canvasPoint, handleClick, handleKey, plotFromPoint } from './input.js';
import { stageShot } from './shots.js';
import { autopilotDay } from './autopilot.js';
import { playSound } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? '11') || 11;
const rng = makeRng(seed);
const state = newGame(seed);
const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const shot = params.get('shot');
if (shot) {
  stageShot(state, shot);
  state.screen = shot === 'title' ? 'title' : state.screen;
} else {
  state.screen = 'title';
}

let lastSound = null;
const onSound = (name) => { lastSound = name; };

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(canvas, event);
  state.mouse = p;
  state.hover = plotFromPoint(p);
});
canvas.addEventListener('mouseleave', () => {
  state.mouse = null;
  state.hover = null;
});
canvas.addEventListener('click', (event) => {
  const p = canvasPoint(canvas, event);
  const result = handleClick(state, rng, p, onSound);
  if (result === 'restart') location.reload();
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  const result = handleKey(state, rng, event.key, onSound);
  if (result === 'restart') location.reload();
});

// Autopilot mode (?auto=1): play one day per second, for demos and tests.
if (params.get('auto') === '1') {
  state.screen = 'play';
  let day = 0;
  const timer = setInterval(() => {
    if (state.over || day >= 28) {
      clearInterval(timer);
      window.__autoDone = true;
      return;
    }
    autopilotDay(state, rng);
    day += 1;
  }, 100);
}

function frame() {
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks: the playtest and screenshot runner read these.
window.__game = { state, rng, seed, playSound };
window.__shotReady = true;
