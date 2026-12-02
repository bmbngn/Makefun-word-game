// CHAINWORD board — one clear job: the 5x5 letter grid and how it changes.
// A tile is { letter, value }. Selection order lives in game.js, not here.

// Seeded RNG (mulberry32) so ?seed=N replays the same board; unseeded = random.
export function makeRng(seed) {
  let a = (seed == null ? (Math.random() * 0xffffffff) >>> 0 : seed >>> 0);
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function drawLetter(rng, bag) {
  return bag[Math.floor(rng() * bag.length)];
}

// Fill a fresh board from the bag, guaranteeing at least minVowels vowels.
export function fillBoard(rng, bag, cells, vowels, minVowels, values) {
  const board = [];
  for (let i = 0; i < cells; i++) {
    const letter = drawLetter(rng, bag);
    board.push({ letter, value: values[letter] ?? 1 });
  }
  let vowelCount = board.filter((t) => vowels.has(t.letter)).length;
  let guard = 0;
  while (vowelCount < minVowels && guard++ < 200) {
    const i = Math.floor(rng() * cells);
    if (!vowels.has(board[i].letter)) {
      const v = 'AEIOU'[Math.floor(rng() * 5)];
      board[i] = { letter: v, value: values[v] ?? 1 };
      vowelCount++;
    }
  }
  return board;
}

// Refill exactly the given cell indexes with fresh letters from the bag.
export function refillCells(board, indexes, rng, bag, values) {
  for (const i of indexes) {
    const letter = drawLetter(rng, bag);
    board[i] = { letter, value: values[letter] ?? 1 };
  }
}

// Shuffle the letters of every cell NOT in keepIndexes (used by Shuffle).
export function shuffleBoard(board, keepIndexes, rng) {
  const keep = new Set(keepIndexes);
  const free = [];
  for (let i = 0; i < board.length; i++) if (!keep.has(i)) free.push(i);
  const letters = free.map((i) => board[i]);
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  free.forEach((cell, k) => { board[cell] = letters[k]; });
}

// Row/col of a cell index on a grid of width n.
export function rowCol(index, width) {
  return [Math.floor(index / width), index % width];
}

// True when two cells touch, including diagonally (not the same cell).
export function isAdjacent(a, b, width) {
  if (a === b) return false;
  const [ra, ca] = rowCol(a, width);
  const [rb, cb] = rowCol(b, width);
  return Math.abs(ra - rb) <= 1 && Math.abs(ca - cb) <= 1;
}

// All 8 neighbours of a cell, in bounds.
export function neighbours(index, width, cells) {
  const [r, c] = rowCol(index, width);
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < width && nc >= 0 && nc < width) out.push(nr * width + nc);
    }
  }
  return out;
}

// Find one valid word path on the board (used by the ?shot=play demo and hints).
// Returns { word, path } or null. Depth-first, pruned by word prefixes.
export function findWordPath(board, words, minWord, width) {
  const prefixes = new Set();
  for (const w of words) {
    for (let i = 1; i < w.length; i++) prefixes.add(w.slice(0, i));
  }
  const letters = board.map((t) => t.letter);
  function dfs(path, word) {
    if (word.length >= minWord && words.has(word)) return { word, path: [...path] };
    if (word.length >= 8) return null;
    const last = path[path.length - 1];
    for (const n of neighbours(last, width, board.length)) {
      if (path.includes(n)) continue;
      const next = word + letters[n];
      if (next.length < minWord || prefixes.has(next) || words.has(next)) {
        const hit = dfs([...path, n], next);
        if (hit) return hit;
      }
    }
    return null;
  }
  for (let start = 0; start < board.length; start++) {
    const hit = dfs([start], letters[start]);
    if (hit) return hit;
  }
  return null;
}
