// CHAINWORD game — one clear job: the rules, the score and the clock. No DOM here.
// render.js reads this state and paints it; main.js feeds it input.

import {
  GRID, CELLS, MIN_WORD, ROUND_SECONDS, WRONG_PENALTY_SECONDS,
  SHUFFLES_PER_GAME, MIN_VOWELS_ON_BOARD, LETTER_BAG, LETTER_VALUES,
  LENGTH_BONUS, chainMultiplier, RATINGS,
} from './config.js';
import { makeRng, fillBoard, refillCells, shuffleBoard, isAdjacent, findWordPath } from './board.js';
import { isWord, WORDS } from './words.js';

export function newGame(seed) {
  const rng = makeRng(seed);
  return {
    rng,
    board: fillBoard(rng, LETTER_BAG, CELLS, new Set(['A', 'E', 'I', 'O', 'U']), MIN_VOWELS_ON_BOARD, LETTER_VALUES),
    selected: [],          // cell indexes, in tap order
    requiredStart: null,   // first word is free; after that, last letter of previous word
    score: 0,
    chain: 0,              // consecutive valid words
    bestChain: 0,
    wordsFound: [],        // { word, points } newest last
    longestWord: '',
    shufflesLeft: SHUFFLES_PER_GAME,
    timeLeft: ROUND_SECONDS,
    phase: 'title',        // title | playing | over
    startedAt: 0,
    lastPoints: 0,         // points of the most recent accepted word
  };
}

// The word the current selection spells.
export function currentWord(state) {
  return state.selected.map((i) => state.board[i].letter).join('');
}

// Tiles a new word may start from: every tile on the first word, else tiles
// whose letter equals the required start letter.
export function startTiles(state) {
  if (state.requiredStart == null) return state.board.map((_, i) => i);
  const out = [];
  state.board.forEach((t, i) => { if (t.letter === state.requiredStart) out.push(i); });
  return out;
}

// Can this tile be tapped next? Empty selection: must be a start tile.
// Otherwise: adjacent to the last picked tile and not already picked.
export function canTap(state, index) {
  if (state.phase !== 'playing') return false;
  if (state.selected.length === 0) return startTiles(state).includes(index);
  const last = state.selected[state.selected.length - 1];
  return !state.selected.includes(index) && isAdjacent(last, index, GRID);
}

// Tap a tile. Tapping the last picked tile undoes one step.
// Returns 'picked' | 'undone' | 'ignored'.
export function tapTile(state, index) {
  if (state.phase !== 'playing') return 'ignored';
  const n = state.selected.length;
  if (n > 0 && state.selected[n - 1] === index) {
    state.selected.pop();
    return 'undone';
  }
  if (!canTap(state, index)) return 'ignored';
  state.selected.push(index);
  return 'picked';
}

export function undoStep(state) {
  state.selected.pop();
}

export function clearSelection(state) {
  state.selected = [];
}

// Score for a word of this length from these letter values, before multiplier.
export function wordBasePoints(word, values) {
  const letters = [...word].reduce((sum, ch) => sum + (values[ch] ?? 1), 0);
  return letters + (LENGTH_BONUS[Math.min(word.length, 8)] ?? 240);
}

// Submit the current selection. Returns { ok, word, points, reason }.
// A bad word breaks the chain and costs time; a good word pays and refills.
export function submitWord(state) {
  const word = currentWord(state);
  if (state.phase !== 'playing') return { ok: false, word, points: 0, reason: 'not playing' };
  if (word.length < MIN_WORD) {
    breakChain(state);
    return { ok: false, word, points: 0, reason: `too short — ${MIN_WORD}+ letters` };
  }
  if (state.requiredStart != null && word[0] !== state.requiredStart) {
    breakChain(state);
    return { ok: false, word, points: 0, reason: `must start with ${state.requiredStart}` };
  }
  if (!isWord(word)) {
    breakChain(state);
    return { ok: false, word, points: 0, reason: 'not a word' };
  }
  const mult = chainMultiplier(state.chain);
  const points = Math.round(wordBasePoints(word, LETTER_VALUES) * mult);
  state.score += points;
  state.lastPoints = points;
  state.chain += 1;
  state.bestChain = Math.max(state.bestChain, state.chain);
  state.wordsFound.push({ word, points });
  if (word.length > state.longestWord.length) state.longestWord = word;
  const used = [...state.selected];
  state.requiredStart = word[word.length - 1];
  state.selected = [];
  refillCells(state.board, used, state.rng, LETTER_BAG, LETTER_VALUES);
  return { ok: true, word, points, reason: '' };
}

function breakChain(state) {
  state.chain = 0;
  state.selected = [];
  state.timeLeft = Math.max(0, state.timeLeft - WRONG_PENALTY_SECONDS);
}

// Shuffle the unselected letters. Returns false when no shuffles remain.
export function shuffle(state) {
  if (state.phase !== 'playing' || state.shufflesLeft <= 0) return false;
  shuffleBoard(state.board, state.selected, state.rng);
  state.shufflesLeft -= 1;
  return true;
}

// Advance the clock by dt seconds. Returns true the moment time runs out.
export function tick(state, dt) {
  if (state.phase !== 'playing') return false;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft <= 0) {
    state.phase = 'over';
    return true;
  }
  return false;
}

// End-of-round rating for a score.
export function ratingFor(score) {
  let rating = RATINGS[0];
  for (const r of RATINGS) if (score >= r[0]) rating = r;
  return { name: rating[1], line: rating[2] };
}

// Best score kept on this device.
export function loadBest() {
  try { return Number(localStorage.getItem('chainword-best') ?? 0) || 0; } catch { return 0; }
}

export function saveBest(score) {
  try {
    const best = loadBest();
    if (score > best) localStorage.setItem('chainword-best', String(score));
    return Math.max(best, score);
  } catch { return score; }
}

// One valid word path on the current board, for the ?shot=play demo.
export function demoWordPath(state) {
  return findWordPath(state.board, WORDS, MIN_WORD, GRID);
}
