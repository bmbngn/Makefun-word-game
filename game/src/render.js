// CHAINWORD render — one clear job: paint game state into the DOM. No rules here.
import { GRID, ROUND_SECONDS } from './config.js';
import { currentWord, startTiles, ratingFor } from './game.js';

const $ = (id) => document.getElementById(id);
const els = {};

export function bindElements() {
  for (const id of ['score', 'chain', 'time', 'timer', 'wordsFound', 'best', 'nextLetter',
    'nextTag', 'wordbox', 'feedback', 'grid', 'words', 'titleScreen', 'endScreen',
    'endScore', 'endRating', 'endStats', 'btnUndo', 'btnClear', 'btnShuffle',
    'btnSubmit', 'btnStart', 'btnAgain']) {
    els[id] = $(id);
  }
}

// Build the 25 tile buttons once; updateTileLetters keeps them in sync.
export function buildGrid(board, onTile) {
  els.grid.innerHTML = '';
  board.forEach((tile, i) => {
    const b = document.createElement('button');
    b.className = 'tile';
    b.type = 'button';
    b.dataset.index = String(i);
    b.setAttribute('aria-label', `letter ${tile.letter}`);
    b.addEventListener('click', () => onTile(i));
    els.grid.appendChild(b);
  });
  updateTileLetters(board);
}

export function updateTileLetters(board) {
  [...els.grid.children].forEach((b, i) => {
    b.innerHTML = `${board[i].letter}<span class="v">${board[i].value}</span>`;
  });
}

// Paint everything that changes during play.
export function render(state, best) {
  els.score.textContent = String(state.score);
  els.chain.textContent = formatMultiplier(state.chain);
  const t = Math.ceil(state.timeLeft);
  els.time.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  els.timer.classList.toggle('low', state.timeLeft <= 10 && state.phase === 'playing');
  els.wordsFound.textContent = String(state.wordsFound.length);
  els.best.textContent = `BEST ${best}`;
  els.nextLetter.textContent = state.requiredStart ?? '?';
  els.nextLetter.classList.toggle('free', state.requiredStart == null);
  els.nextTag.textContent = state.requiredStart == null
    ? 'FIRST WORD — ANY LETTER'
    : 'NEXT WORD STARTS WITH';
  const word = currentWord(state);
  els.wordbox.innerHTML = word === ''
    ? ''
    : `${word}<span class="pts">${word.length >= 3 ? '✓ spell it' : '…'}</span>`;
  const starts = new Set(startTiles(state));
  const selected = new Set(state.selected);
  [...els.grid.children].forEach((b, i) => {
    b.classList.toggle('sel', selected.has(i));
    b.classList.toggle('start', state.phase === 'playing' && state.selected.length === 0 && starts.has(i));
    b.classList.toggle('last', state.phase === 'playing' && state.selected.length > 0 && state.selected[state.selected.length - 1] === i);
  });
  els.btnShuffle.textContent = `🔀 Shuffle ×${state.shufflesLeft}`;
  els.btnShuffle.disabled = state.shufflesLeft <= 0 || state.phase !== 'playing';
  els.btnSubmit.disabled = state.phase !== 'playing' || state.selected.length === 0;
  els.btnUndo.disabled = state.phase !== 'playing' || state.selected.length === 0;
  els.btnClear.disabled = state.phase !== 'playing' || state.selected.length === 0;
  const recent = state.wordsFound.slice(-6);
  els.words.innerHTML = recent.length === 0
    ? 'Your words will chain up here.'
    : recent.map((w) => `<b>${w.word}</b> +${w.points}`).join(' · ');
}

export function showFeedback(message, kind) {
  els.feedback.textContent = message;
  els.feedback.className = kind === 'bad' ? 'bad' : kind === 'good' ? 'good' : '';
}

export function flashTiles(indexes, cls) {
  indexes.forEach((i) => {
    const b = els.grid.children[i];
    if (!b) return;
    b.classList.remove('pop', 'shake');
    void b.offsetWidth; // restart the animation
    b.classList.add(cls);
  });
}

export function showTitle() {
  els.titleScreen.classList.remove('hidden');
  els.endScreen.classList.add('hidden');
}

export function showEnd(state, best) {
  const rating = ratingFor(state.score);
  els.endScore.textContent = String(state.score);
  els.endRating.textContent = rating.name;
  els.endStats.innerHTML =
    `${rating.line}<br>Words found: <b>${state.wordsFound.length}</b> · ` +
    `Best chain: <b>${state.bestChain} words in a row</b> · ` +
    `Longest word: <b>${state.longestWord || '—'}</b><br>` +
    `Best on this device: <b>${best}</b>`;
  els.endScreen.classList.remove('hidden');
  els.titleScreen.classList.add('hidden');
}

export function hideScreens() {
  els.titleScreen.classList.add('hidden');
  els.endScreen.classList.add('hidden');
}

// Format the chain multiplier the way the HUD shows it.
export function formatMultiplier(chain) {
  const m = 1 + 0.25 * chain;
  return `×${Number.isInteger(m) ? m : m.toFixed(2)}`;
}

// Re-render the chain stat with the shared formatter (kept separate for tests).
export function renderChain(state) {
  els.chain.textContent = formatMultiplier(state.chain);
}
