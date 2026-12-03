// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from
// a fresh world, steered by a simple autopilot (sell the best word in hand, buy a cheap useful
// letter, end the round), so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { GAME } from './config.js';
import { bestWord } from './dictionary.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { EVENT_OVER } from './world.js';

/** One autopilot round: sell every word worth selling, buy one cheap letter, end the round. */
function autopilotRound(world) {
  const { state } = world;
  for (let i = 0; i < 4; i += 1) {
    const found = bestWord(state.hand, state.prices);
    if (!found || found.value < 12) break;
    // Spell the word into the tray, then sell it.
    for (const ch of found.word.toUpperCase()) world.addToTray(ch);
    world.sellWord();
  }
  // Buy the cheapest letter that completes a word in hand, if we can afford it.
  if (state.hand.length < GAME.handMax && state.coins > 30) {
    let cheapest = null;
    for (const letter of Object.keys(state.prices)) {
      if (state.hand.includes(letter)) continue;
      if (state.coins < state.prices[letter]) continue;
      const withLetter = [...state.hand, letter];
      const found = bestWord(withLetter, state.prices);
      if (found && found.value >= 15 && (cheapest === null || state.prices[letter] < state.prices[cheapest])) cheapest = letter;
    }
    if (cheapest !== null) world.buyLetter(cheapest);
  }
  return world.endRound();
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const rounds = name === 'end' ? GAME.rounds : 4;
  for (let round = 0; round < rounds; round += 1) {
    if (autopilotRound(world) === EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: over ? world.state.coins : 0 };
}
