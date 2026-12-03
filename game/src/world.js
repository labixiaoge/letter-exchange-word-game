// The market itself: prices, the hand, the word tray, coins and rounds. Pure logic, no drawing.
import { BASE_PRICE, DRAW_WEIGHT, DRIFT, GAME, SPIKE } from './config.js';
import { bestWord, isWord, wordValue } from './dictionary.js';

export const EVENT_NONE = 0;
export const EVENT_SOLD = 1;
export const EVENT_BOUGHT = 2;
export const EVENT_OVER = 4;
export const EVENT_BAD_WORD = 8;
export const EVENT_HINT = 16;

const LETTERS = Object.keys(BASE_PRICE);

/** Weighted draw bag, rebuilt once per game. */
function buildBag() {
  const bag = [];
  for (const letter of LETTERS) {
    for (let i = 0; i < DRAW_WEIGHT[letter]; i += 1) bag.push(letter);
  }
  return bag;
}

export function createWorld(random) {
  const bag = buildBag();
  const state = {
    round: 1,
    coins: GAME.startCoins,
    hand: [],
    tray: [], // letters of the word being built, in order
    prices: { ...BASE_PRICE },
    prevPrices: { ...BASE_PRICE },
    sold: [], // { word, value, round } most recent first
    feed: [], // { text, kind } most recent first, max 6
    hint: null, // { word, value } or null
    hintUsed: false,
    soldThisGame: 0,
    earnedThisGame: 0,
    spentThisGame: 0,
    over: false,
    lastSale: null, // { word, value } for the sale flash
    lastBuy: null, // letter just bought, for the flash
    message: '',
    messageKind: '',
  };

  function drawLetter() {
    return bag[random.int(bag.length)];
  }

  function drawUp() {
    while (state.hand.length < GAME.handSize) state.hand.push(drawLetter());
  }

  function pushFeed(text, kind) {
    state.feed.unshift({ text, kind: kind ?? '' });
    if (state.feed.length > 6) state.feed.length = 6;
  }

  function setMessage(text, kind) {
    state.message = text;
    state.messageKind = kind ?? '';
  }

  function reset() {
    state.round = 1;
    state.coins = GAME.startCoins;
    state.hand = [];
    state.tray = [];
    state.prices = { ...BASE_PRICE };
    state.prevPrices = { ...BASE_PRICE };
    state.sold = [];
    state.feed = [];
    state.hint = null;
    state.hintUsed = false;
    state.soldThisGame = 0;
    state.earnedThisGame = 0;
    state.spentThisGame = 0;
    state.over = false;
    state.lastSale = null;
    state.lastBuy = null;
    drawUp();
    pushFeed('Opening bell! 10 rounds. Make the market pay.', 'good');
    setMessage('Spell a word from your hand, then sell it.', '');
  }

  /** Current word in the tray, as a string. */
  function trayWord() {
    return state.tray.join('');
  }

  function trayValue() {
    const word = trayWord();
    return word.length >= GAME.minWord && isWord(word) ? wordValue(word, state.prices) : 0;
  }

  /** Take a letter from the hand into the tray. Returns false when it is not there. */
  function addToTray(letter) {
    if (state.over) return false;
    const index = state.hand.indexOf(letter);
    if (index === -1) return false;
    if (state.tray.length >= GAME.maxWord) return false;
    state.hand.splice(index, 1);
    state.tray.push(letter);
    state.lastSale = null;
    return true;
  }

  /** Put a tray letter back into the hand. */
  function removeFromTray(index) {
    if (index < 0 || index >= state.tray.length) return false;
    state.hand.push(state.tray[index]);
    state.tray.splice(index, 1);
    state.lastSale = null;
    return true;
  }

  function clearTray() {
    while (state.tray.length > 0) removeFromTray(0);
  }

  /** Sell the tray word. Returns an event flag. */
  function sellWord() {
    if (state.over) return EVENT_NONE;
    const word = trayWord();
    if (word.length < GAME.minWord) {
      setMessage(`Too short — words need at least ${GAME.minWord} letters.`, 'bad');
      return EVENT_BAD_WORD;
    }
    if (!isWord(word)) {
      setMessage(`"${word}" is not in the house dictionary.`, 'bad');
      return EVENT_BAD_WORD;
    }
    const value = wordValue(word, state.prices);
    state.coins += value;
    state.soldThisGame += 1;
    state.earnedThisGame += value;
    state.sold.unshift({ word, value, round: state.round });
    state.lastSale = { word, value };
    // The twist: selling a word pumps its letters — demand spike, shown on the board.
    const spiked = [];
    for (const ch of word.toUpperCase()) {
      state.prices[ch] = Math.max(1, Math.round(state.prices[ch] * SPIKE));
      spiked.push(ch);
    }
    pushFeed(`SOLD ${word} +${value} coins — ${[...new Set(spiked)].join(' ')} spike +20%`, 'good');
    setMessage(`Sold ${word} for ${value} coins! Its letters just got pricier.`, 'good');
    state.tray = [];
    state.hint = null;
    return EVENT_SOLD;
  }

  /** Buy one letter off the board at its price. Returns an event flag. */
  function buyLetter(letter) {
    if (state.over) return EVENT_NONE;
    const price = state.prices[letter];
    if (state.hand.length >= GAME.handMax) {
      setMessage('Your hand is full (10 tiles). Sell a word first.', 'bad');
      return EVENT_BAD_WORD;
    }
    if (state.coins < price) {
      setMessage(`Not enough coins — ${letter} costs ${price}.`, 'bad');
      return EVENT_BAD_WORD;
    }
    state.coins -= price;
    state.spentThisGame += price;
    state.hand.push(letter);
    state.lastBuy = letter;
    pushFeed(`Bought ${letter} for ${price} coins`, '');
    setMessage(`Bought ${letter} for ${price} coins.`, '');
    return EVENT_BOUGHT;
  }

  /** One free hint per round: the best word your hand can spell right now. */
  function useHint() {
    if (state.over) return EVENT_NONE;
    if (state.hintUsed) {
      setMessage('Hint already used this round.', 'bad');
      return EVENT_BAD_WORD;
    }
    state.hintUsed = true;
    const found = bestWord(state.hand, state.prices);
    state.hint = found;
    if (found) setMessage(`Hint: ${found.word.toUpperCase()} would sell for ${found.value} coins.`, 'good');
    else setMessage('No word in your hand — buy a letter or end the round.', 'bad');
    return EVENT_HINT;
  }

  /** End the round: prices drift, hand refills, next round (or game over). */
  function endRound() {
    if (state.over) return EVENT_NONE;
    clearTray();
    state.prevPrices = { ...state.prices };
    for (const letter of LETTERS) {
      const drift = 1 + (random.next() - 0.5) * 2 * DRIFT;
      state.prices[letter] = Math.max(1, Math.round(state.prices[letter] * drift));
    }
    state.hint = null;
    state.hintUsed = false;
    state.lastSale = null;
    state.lastBuy = null;
    if (state.round >= GAME.rounds) {
      state.over = true;
      pushFeed(`Closing bell! Final coins: ${state.coins}`, 'good');
      setMessage('Game over.', 'good');
      return EVENT_OVER;
    }
    state.round += 1;
    drawUp();
    pushFeed(`Round ${state.round} — prices drifted, hand refilled`, '');
    setMessage(`Round ${state.round} of ${GAME.rounds}. Prices moved — check the board.`, '');
    return EVENT_NONE;
  }

  /** Rating for the final coins. */
  function rating() {
    for (const tier of GAME.ratings) {
      if (state.coins >= tier.min) return tier;
    }
    return GAME.ratings[GAME.ratings.length - 1];
  }

  reset();

  return {
    state,
    reset,
    trayWord,
    trayValue,
    addToTray,
    removeFromTray,
    clearTray,
    sellWord,
    buyLetter,
    useHint,
    endRound,
    rating,
  };
}
