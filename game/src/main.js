// CHAINWORD main — one clear job: wire input, the clock and the screens together.
import { ROUND_SECONDS } from './config.js';
import {
  newGame, tapTile, undoStep, clearSelection, submitWord, shuffle, tick,
  loadBest, saveBest, demoWordPath, currentWord,
} from './game.js';
import {
  bindElements, buildGrid, updateTileLetters, render, showFeedback,
  flashTiles, showTitle, showEnd, hideScreens, formatMultiplier,
} from './render.js';

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const seed = seedParam == null ? null : Number(seedParam);

let state = newGame(seed);
let best = loadBest();
let timerId = null;
let lastTick = 0;

bindElements();
buildGrid(state.board, onTile);
render(state, best);
showTitle();

// ---- input ----

function onTile(index) {
  if (state.phase !== 'playing') return;
  const result = tapTile(state, index);
  if (result === 'picked') showFeedback('', '');
  render(state, best);
}

function onSubmit() {
  if (state.phase !== 'playing' || state.selected.length === 0) return;
  const used = [...state.selected];
  const result = submitWord(state);
  if (result.ok) {
    flashTiles(used, 'pop');
    showFeedback(`+${result.points} — ${result.word}! Chain ${formatMultiplier(state.chain)}`, 'good');
    updateTileLetters(state.board);
  } else {
    flashTiles(used, 'shake');
    showFeedback(`Nope — ${result.reason}. −2s, chain broken.`, 'bad');
  }
  render(state, best);
}

function onShuffle() {
  if (shuffle(state)) {
    updateTileLetters(state.board);
    showFeedback('Board shuffled.', '');
    render(state, best);
  }
}

function startGame() {
  state = newGame(seed);
  best = loadBest();
  buildGrid(state.board, onTile);
  state.phase = 'playing';
  state.startedAt = performance.now();
  hideScreens();
  showFeedback('Spell your first word — any letter goes!', 'good');
  render(state, best);
  lastTick = performance.now();
  clearInterval(timerId);
  timerId = setInterval(() => {
    const now = performance.now();
    const dt = (now - lastTick) / 1000;
    lastTick = now;
    if (tick(state, dt)) endGame();
    render(state, best);
  }, 250);
}

function endGame() {
  clearInterval(timerId);
  state.phase = 'over';
  best = saveBest(state.score);
  showEnd(state, best);
  render(state, best);
}

document.getElementById('btnStart').addEventListener('click', startGame);
document.getElementById('btnAgain').addEventListener('click', startGame);
document.getElementById('btnSubmit').addEventListener('click', onSubmit);
document.getElementById('btnUndo').addEventListener('click', () => { undoStep(state); render(state, best); });
document.getElementById('btnClear').addEventListener('click', () => { clearSelection(state); render(state, best); });
document.getElementById('btnShuffle').addEventListener('click', onShuffle);

document.addEventListener('keydown', (e) => {
  if (state.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) { startGame(); return; }
  if (state.phase === 'over' && (e.key === 'Enter' || e.key === 'r' || e.key === 'R')) { startGame(); return; }
  if (state.phase !== 'playing') return;
  if (e.key === 'Enter') onSubmit();
  else if (e.key === 'Backspace') { undoStep(state); render(state, best); }
  else if (e.key === 'Escape') { clearSelection(state); render(state, best); }
  else if (e.key === 's' || e.key === 'S') onShuffle();
  else if (e.key === 'r' || e.key === 'R') startGame();
});

// ---- screenshot hooks (?shot=start | play | end) and test handle ----
// ?shot=play starts a seeded game and selects one real word, so the shot
// shows a round in progress with feedback. ?shot=end shows the end screen.
window.__chainword = {
  get state() { return state; },
  get best() { return best; },
  startGame, onSubmit, onShuffle,
  tapTile: (i) => { onTile(i); return state.selected; },
  currentWord: () => currentWord(state),
  submitWord: () => { onSubmit(); return state.wordsFound[state.wordsFound.length - 1] ?? null; },
};

const shot = params.get('shot');
if (shot === 'play') {
  startGame();
  const found = demoWordPath(state);
  if (found) {
    found.path.forEach((i) => onTile(i));
    const used = [...state.selected];
    const result = submitWord(state);
    if (result.ok) {
      flashTiles(used, 'pop');
      showFeedback(`+${result.points} — ${result.word}! Chain ${formatMultiplier(state.chain)}`, 'good');
      updateTileLetters(state.board);
    }
    render(state, best);
  }
} else if (shot === 'end') {
  startGame();
  state.score = 847;
  state.wordsFound = [
    { word: 'CHAIN', points: 120 }, { word: 'NEST', points: 95 },
    { word: 'TIDE', points: 140 }, { word: 'ECHO', points: 110 },
    { word: 'ORBIT', points: 210 },
  ];
  state.bestChain = 5;
  state.longestWord = 'ORBIT';
  state.timeLeft = 0;
  endGame();
}
