// CHAINWORD config — one clear job: every tunable number in one place.
export const GRID = 5;
export const CELLS = GRID * GRID;
export const MIN_WORD = 3;
export const ROUND_SECONDS = 90;
export const WRONG_PENALTY_SECONDS = 2;
export const SHUFFLES_PER_GAME = 3;
export const MIN_VOWELS_ON_BOARD = 7;

// Scrabble-style letter values: rare letters pay more.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// Letter bag weights (rough English frequency): drawing from this bag fills
// the board and refills spelled tiles. Vowels are common on purpose.
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIJJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

// Length bonuses on top of letter values, before the chain multiplier.
export const LENGTH_BONUS = { 3: 0, 4: 20, 5: 50, 6: 100, 7: 160, 8: 240 };

// Chain multiplier: each consecutive valid word adds a quarter, capped at x3.
export function chainMultiplier(chain) {
  return Math.min(3, 1 + 0.25 * chain);
}

// End-of-round ratings by score.
export const RATINGS = [
  [0, 'WORDLING', 'A fine first chain — the letters will come.'],
  [300, 'WORDSMITH', 'Solid chaining. The board is starting to fear you.'],
  [700, 'CHAIN MASTER', 'Long chains, sharp eyes. Beautiful wordplay.'],
  [1200, 'LEXICON LEGEND', 'A legendary run — every word found its link.'],
];
