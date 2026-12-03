// Boot and the one loop: the world advances only on player actions (this is a turn-based
// market, not a real-time game), and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// ?seed=N fixes the market's dealing and drift. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER } from './world.js';
import { ACTION_BACKSPACE, ACTION_CONFIRM, ACTION_END_ROUND, ACTION_HINT, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, hitTest, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
// Debug handle for automated playtests (read-only state inspection).
window.__world = world;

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

function runShot(name) {
  const scene = stageShot(name, world);
  renderer.resize();
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce(`Playing. Round 1 of 10. ${world.state.coins} coins.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    announce(`Game over. Final coins ${world.state.coins}. Best ${best}.`);
  }

  function doAction(action) {
    if (!action) return;
    if (action.type === 'start') {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const { state } = world;
    if (action.type === 'buy') world.buyLetter(action.letter);
    else if (action.type === 'hand') world.addToTray(state.hand[action.index]);
    else if (action.type === 'untray') world.removeFromTray(action.index);
    else if (action.type === 'sell') {
      world.sellWord();
      if (state.over) endGame();
    } else if (action.type === 'hint') world.useHint();
    else if (action.type === 'end') {
      if (world.endRound() & EVENT_OVER) endGame();
      else announce(`Round ${state.round}. ${state.coins} coins.`);
    }
  }

  function onKey(letter) {
    if (screen !== SCREEN_PLAY) return;
    world.addToTray(letter);
  }

  const input = createInput(canvas, (x, y) => {
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    doAction(hitTest(x, y, world.state, screen));
  }, onKey);

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_BACKSPACE && world.state.tray.length > 0) {
        world.removeFromTray(world.state.tray.length - 1);
      }
      if (actions & ACTION_HINT) world.useHint();
      if (actions & ACTION_CONFIRM) world.sellWord();
      if (actions & ACTION_END_ROUND) {
        if (world.endRound() & EVENT_OVER) endGame();
      }
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    renderer.draw(world.state, screen, best);
  }

  function resize() {
    renderer.resize();
  }
  window.addEventListener('resize', resize);
  resize();

  announce('Letter Exchange. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
