// LETTER EXCHANGE — the word stock market.
// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

export const GAME = {
  rounds: 10,
  startCoins: 100,
  handSize: 7,
  handMax: 10,
  minWord: 3,
  maxWord: 8,
  /** Rating tiers on final coins. */
  ratings: [
    { min: 400, title: 'MARKET MAKER', blurb: 'You own the floor. The letters work for you now.' },
    { min: 280, title: 'WORD WOLF', blurb: 'Sharp trades, sharp words. Wall Street is watching.' },
    { min: 180, title: 'FLOOR TRADER', blurb: 'Solid. You beat the market — most days.' },
    { min: 0, title: 'ROOKIE BROKER', blurb: 'The market humbled you. Come back and pump those letters.' },
  ],
};

/** Starting price of each letter, by rarity (Scrabble-flavoured). */
export const BASE_PRICE = {
  A: 3, B: 8, C: 7, D: 6, E: 2, F: 9, G: 7, H: 8, I: 2, J: 16, K: 12, L: 5, M: 8,
  N: 4, O: 3, P: 9, Q: 20, R: 4, S: 3, T: 2, U: 5, V: 12, W: 11, X: 18, Y: 8, Z: 20,
};

/** How often each letter is drawn, by English frequency (weights sum to 1000). */
export const DRAW_WEIGHT = {
  A: 82, B: 15, C: 28, D: 43, E: 127, F: 22, G: 20, H: 61, I: 70, J: 2, K: 8, L: 40,
  M: 24, N: 67, O: 75, P: 19, Q: 1, R: 60, S: 63, T: 91, U: 28, V: 10, W: 24, X: 2, Y: 20, Z: 1,
};

/** Price drift each round: multiply by 1 +/- this much. */
export const DRIFT = 0.16;
/** Price jump for every letter in a word you sell (the demand spike). */
export const SPIKE = 1.2;
/** Value multiplier by word length. Longer words pay more per letter. */
export const LENGTH_MULT = { 3: 1.0, 4: 1.15, 5: 1.35, 6: 1.6, 7: 1.9, 8: 2.2 };

export const PALETTE = {
  backdrop: '#0d1b16',
  felt: '#12241d',
  panel: '#16291f',
  panelEdge: '#2a4a38',
  gold: '#f2c94c',
  goldDim: '#b8932e',
  green: '#3fce7c',
  red: '#e5534b',
  teal: '#4fc3c7',
  text: '#eef5ef',
  muted: '#8ba394',
  tile: '#f5efe0',
  tileEdge: '#c9b98a',
  tileText: '#1d2b24',
  button: '#1f7a4d',
  buttonEdge: '#3fce7c',
  danger: '#8c2f2a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best final-coins score is kept between visits (this browser only). */
export const BEST_KEY = 'letter-exchange.best';
