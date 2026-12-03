// Boot, input and the one loop. The round lives in rules.js and the painting in render.js; this
// file only decides which screen is up, turns keys and clicks into rule calls, and runs the clock.
import { createRandom } from './random.js';
import { advance, createRound, fileWord, pickLetter, redrawTray, toggleTile, typedWord, undoLetter } from './rules.js';
import { drawHowTo, drawOver, drawPlay, updateClock } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'contraband.best';
/** Nothing longer than this counts against the clock: a hidden tab is not a penalty. */
const MAX_FRAME = 0.25;

const app = document.getElementById('app');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

let screen = 'howto';
let round = null;
let rng = null;
let best = readBest();
let paused = false;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

function paint() {
  if (screen === 'play') {
    drawPlay(app, round, best);
    updateClock(app, round);
  } else if (screen === 'over') {
    drawOver(app, round, best);
  } else {
    drawHowTo(app, best);
  }
}

function startRound() {
  rng = createRandom(Math.floor(Math.random() * 4294967296));
  round = createRound(rng);
  screen = 'play';
  paused = false;
  frame.last = performance.now();
  announce(`Round started. The contraband letter is ${round.taxLetter}. Eighty seconds.`);
  paint();
}

function finish() {
  screen = 'over';
  if (round.score > best) {
    best = round.score;
    saveBest(best);
  }
  announce(`Shift closed. Score ${round.score}, best ${best}. Press Enter to play again.`);
  paint();
}

function fileCurrent() {
  const result = fileWord(round, rng);
  if (result.reason === 'empty') return;
  if (result.ok) {
    const tag = result.entry.taxed ? 'taxed, double pay' : 'clean';
    announce(`${result.entry.word}: ${result.entry.points} points, ${tag}.`);
  } else {
    announce(`Rejected: ${result.reason}.`);
  }
  if (round.status === 'over') finish();
  else paint();
}

function redraw() {
  redrawTray(round, rng);
  announce('Tray redrawn, three seconds gone.');
  if (round.status === 'over') finish();
  else paint();
}

function onKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key;

  if (screen !== 'play') {
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      startRound();
    }
    return;
  }

  if (key === 'Backspace') {
    event.preventDefault();
    undoLetter(round);
    paint();
    return;
  }
  if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    fileCurrent();
    return;
  }
  if (key.length === 1) {
    const letter = key.toLowerCase();
    if (letter >= 'a' && letter <= 'z' && pickLetter(round, letter)) paint();
  }
}

function onClick(event) {
  const target = event.target.closest('[data-tile], [data-action]');
  if (target === null) return;
  if (target.dataset.action === 'start' || target.dataset.action === 'again') {
    startRound();
    return;
  }
  if (target.dataset.action === 'redraw') {
    redraw();
    return;
  }
  const id = Number(target.dataset.tile);
  if (target.classList.contains('tray-tile') && target.classList.contains('spent')) return;
  toggleTile(round, id);
  paint();
}

function frame(now) {
  requestAnimationFrame(frame);
  if (screen !== 'play' || paused || round === null || round.status !== 'playing') return;
  advance(round, Math.min((now - (frame.last ?? now)) / 1000, MAX_FRAME));
  frame.last = now;
  if (round.status === 'over') finish();
  else updateClock(app, round);
}

/** The screenshot scenes: stage the real round, paint twice, then tell the capture it is ready. */
function runShot(name) {
  const scene = stageShot(name);
  screen = scene.screen;
  round = scene.round;
  if (screen === 'over' && round.score > best) best = round.score;
  announce(`Screenshot scene: ${screen}.`);
  let painted = 0;
  const setup = () => {
    paint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(setup);
    else window.__shotReady = true;
  };
  requestAnimationFrame(setup);
}

document.addEventListener('keydown', onKeyDown);
app.addEventListener('click', onClick);
document.addEventListener('visibilitychange', () => {
  paused = document.hidden;
  frame.last = performance.now();
});

if (shot !== null) runShot(shot);
else {
  announce('Contraband. Type letters from the tray to spell words. Press Enter to start.');
  requestAnimationFrame(frame);
  paint();
}
