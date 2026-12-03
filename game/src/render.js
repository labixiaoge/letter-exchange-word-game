// Every pixel the player sees: the trading floor, the market board, the hand, the word tray,
// the title screen with the rules, and the game-over screen. All geometry lives here, so the
// input layer asks this file what a click hit.
import { BASE_PRICE, FIELD, FONT, GAME, PALETTE } from './config.js';
import { isWord, wordValue } from './dictionary.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const LETTERS = Object.keys(BASE_PRICE);

// ---- layout ----
const MARKET = { x: 24, y: 76, w: 636, h: 252 };
const MARKET_TILE = { w: 41, h: 84, gapX: 5, gapY: 10, x0: MARKET.x + 12, y0: MARKET.y + 40 };
const TRAY = { x: 24, y: 344, w: 636, h: 128 };
const HAND = { x: 24, y: 488, w: 636, h: 128 };
const HAND_TILE = { w: 54, h: 64, gap: 8 };
const RIGHT = { x: 684, y: 76, w: 572, h: 592 };
const SELL_BTN = { x: TRAY.x + TRAY.w - 172, y: TRAY.y + 60, w: 156, h: 52 };
const HINT_BTN = { x: RIGHT.x + 16, y: RIGHT.y + 430, w: 268, h: 54 };
const END_BTN = { x: RIGHT.x + 288, y: RIGHT.y + 430, w: 268, h: 54 };
const START_BTN = { x: 440, y: 560, w: 400, h: 64 };
const AGAIN_BTN = { x: 440, y: 556, w: 400, h: 64 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight ?? 400} ${size}px ${FONT}`;
  ctx.textAlign = align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (title) {
    text(ctx, title, x + 14, y + 20, 15, PALETTE.muted, 700);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 34);
    ctx.lineTo(x + w - 14, y + 34);
    ctx.stroke();
  }
}

/** Where a click lands: an action the game loop can run, or null. */
export function hitTest(x, y, state, screen) {
  if (screen === SCREEN_TITLE) {
    if (x >= START_BTN.x && x <= START_BTN.x + START_BTN.w && y >= START_BTN.y && y <= START_BTN.y + START_BTN.h) return { type: 'start' };
    return null;
  }
  if (screen === SCREEN_OVER) {
    if (x >= AGAIN_BTN.x && x <= AGAIN_BTN.x + AGAIN_BTN.w && y >= AGAIN_BTN.y && y <= AGAIN_BTN.y + AGAIN_BTN.h) return { type: 'start' };
    return null;
  }
  if (screen !== SCREEN_PLAY) return null;
  // Market board: 13 columns x 2 rows of letter tiles.
  for (let i = 0; i < 26; i += 1) {
    const col = i % 13;
    const row = Math.floor(i / 13);
    const tx = MARKET_TILE.x0 + col * (MARKET_TILE.w + MARKET_TILE.gapX);
    const ty = MARKET_TILE.y0 + row * (MARKET_TILE.h + MARKET_TILE.gapY);
    if (x >= tx && x <= tx + MARKET_TILE.w && y >= ty && y <= ty + MARKET_TILE.h) return { type: 'buy', letter: LETTERS[i] };
  }
  // Tray tiles (click one to send it back to the hand).
  const trayW = state.tray.length * 62;
  const trayX0 = TRAY.x + 20;
  for (let i = 0; i < state.tray.length; i += 1) {
    const tx = trayX0 + i * 62;
    if (x >= tx && x <= tx + 54 && y >= TRAY.y + 56 && y <= TRAY.y + 56 + 56) return { type: 'untray', index: i };
  }
  void trayW;
  // Sell button.
  if (x >= SELL_BTN.x && x <= SELL_BTN.x + SELL_BTN.w && y >= SELL_BTN.y && y <= SELL_BTN.y + SELL_BTN.h) return { type: 'sell' };
  // Hand tiles.
  const handW = state.hand.length * (HAND_TILE.w + HAND_TILE.gap) - HAND_TILE.gap;
  const handX0 = HAND.x + (HAND.w - handW) / 2;
  for (let i = 0; i < state.hand.length; i += 1) {
    const tx = handX0 + i * (HAND_TILE.w + HAND_TILE.gap);
    if (x >= tx && x <= tx + HAND_TILE.w && y >= HAND.y + 52 && y <= HAND.y + 52 + HAND_TILE.h) return { type: 'hand', index: i };
  }
  // Hint / end-round buttons.
  if (x >= HINT_BTN.x && x <= HINT_BTN.x + HINT_BTN.w && y >= HINT_BTN.y && y <= HINT_BTN.y + HINT_BTN.h) return { type: 'hint' };
  if (x >= END_BTN.x && x <= END_BTN.x + END_BTN.w && y >= END_BTN.y && y <= END_BTN.y + END_BTN.h) return { type: 'end' };
  return null;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawLetterTile(x, y, w, h, letter, price, prevPrice, afford, flash) {
    const up = price > prevPrice;
    const down = price < prevPrice;
    ctx.fillStyle = PALETTE.tile;
    rr(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = flash ? PALETTE.gold : PALETTE.tileEdge;
    ctx.lineWidth = flash ? 3 : 1.5;
    ctx.stroke();
    text(ctx, letter, x + w / 2, y + h / 2 - 16, 26, PALETTE.tileText, 800, 'center');
    text(ctx, String(price), x + w / 2, y + h / 2 + 12, 15, afford ? PALETTE.tileText : PALETTE.red, 700, 'center');
    const arrow = up ? '▲' : down ? '▼' : '·';
    text(ctx, arrow, x + w / 2, y + h / 2 + 30, 12, up ? '#1f7a4d' : down ? PALETTE.red : PALETTE.muted, 700, 'center');
  }

  function drawHeader(state, best) {
    ctx.fillStyle = '#0a140f';
    ctx.fillRect(0, 0, FIELD.width, 62);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.lineTo(FIELD.width, 62);
    ctx.stroke();
    text(ctx, 'LETTER', 28, 32, 26, PALETTE.gold, 800);
    text(ctx, 'EXCHANGE', 128, 32, 26, PALETTE.text, 800);
    text(ctx, 'the word stock market', 330, 34, 14, PALETTE.muted, 400);
    // Round pips.
    for (let i = 0; i < GAME.rounds; i += 1) {
      const cx = 640 + i * 22;
      ctx.beginPath();
      ctx.arc(cx, 32, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < state.round ? PALETTE.gold : PALETTE.panelEdge;
      ctx.fill();
      if (i === state.round - 1) {
        ctx.strokeStyle = PALETTE.text;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    text(ctx, `ROUND ${Math.min(state.round, GAME.rounds)}/${GAME.rounds}`, 640, 14, 11, PALETTE.muted, 700, 'left');
    text(ctx, `◉ ${state.coins} coins`, 1080, 26, 22, PALETTE.gold, 800, 'left');
    text(ctx, `best ${best}`, 1080, 48, 12, PALETTE.muted, 400, 'left');
  }

  function drawMarket(state) {
    panel(ctx, MARKET.x, MARKET.y, MARKET.w, MARKET.h, 'THE MARKET  ·  click a letter to buy it');
    for (let i = 0; i < 26; i += 1) {
      const letter = LETTERS[i];
      const col = i % 13;
      const row = Math.floor(i / 13);
      const tx = MARKET_TILE.x0 + col * (MARKET_TILE.w + MARKET_TILE.gapX);
      const ty = MARKET_TILE.y0 + row * (MARKET_TILE.h + MARKET_TILE.gapY);
      const flash = state.lastSale !== null && state.lastSale.word.includes(letter);
      drawLetterTile(tx, ty, MARKET_TILE.w, MARKET_TILE.h, letter, state.prices[letter], state.prevPrices[letter], state.coins >= state.prices[letter], flash);
    }
    text(ctx, 'Prices drift every round. Letters in a word you sell jump +20%.', MARKET.x + 14, MARKET.y + MARKET.h - 14, 13, PALETTE.muted, 400);
  }

  function drawTray(state) {
    panel(ctx, TRAY.x, TRAY.y, TRAY.w, TRAY.h, 'YOUR WORD  ·  click a tile to send it back');
    const word = state.tray.join('');
    const valid = word.length >= GAME.minWord && isWord(word);
    for (let i = 0; i < state.tray.length; i += 1) {
      const tx = TRAY.x + 20 + i * 62;
      const ty = TRAY.y + 56;
      ctx.fillStyle = valid ? '#1d4a2e' : PALETTE.tile;
      rr(ctx, tx, ty, 54, 56, 8);
      ctx.fill();
      ctx.strokeStyle = valid ? PALETTE.green : PALETTE.tileEdge;
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, state.tray[i], tx + 27, ty + 29, 28, valid ? PALETTE.green : PALETTE.tileText, 800, 'center');
    }
    if (state.tray.length === 0) text(ctx, 'Click tiles from your hand to spell a word…', TRAY.x + 20, TRAY.y + 84, 16, PALETTE.muted, 400);
    // Sell button + value readout.
    const value = valid ? wordValue(word, state.prices) : 0;
    ctx.fillStyle = valid ? PALETTE.button : '#2a3a32';
    rr(ctx, SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h, 10);
    ctx.fill();
    ctx.strokeStyle = valid ? PALETTE.buttonEdge : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, valid ? `SELL +${value}` : 'SELL', SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + 20, 20, valid ? '#ffffff' : PALETTE.muted, 800, 'center');
    text(ctx, valid ? '✓ real word' : word.length > 0 ? 'not a word yet' : '3+ letters', SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + 40, 12, valid ? '#bfe9cd' : PALETTE.muted, 400, 'center');
    if (state.hint) text(ctx, `💡 ${state.hint.word.toUpperCase()} sells for ${state.hint.value}`, TRAY.x + 20, TRAY.y + TRAY.h - 12, 14, PALETTE.gold, 700);
  }

  function drawHand(state) {
    panel(ctx, HAND.x, HAND.y, HAND.w, HAND.h, `YOUR HAND  ·  ${state.hand.length}/${GAME.handMax} tiles  ·  type letters or click`);
    const handW = state.hand.length * (HAND_TILE.w + HAND_TILE.gap) - HAND_TILE.gap;
    const x0 = HAND.x + (HAND.w - handW) / 2;
    for (let i = 0; i < state.hand.length; i += 1) {
      const letter = state.hand[i];
      const tx = x0 + i * (HAND_TILE.w + HAND_TILE.gap);
      const ty = HAND.y + 52;
      const flash = state.lastBuy === letter;
      ctx.fillStyle = PALETTE.tile;
      rr(ctx, tx, ty, HAND_TILE.w, HAND_TILE.h, 8);
      ctx.fill();
      ctx.strokeStyle = flash ? PALETTE.gold : PALETTE.tileEdge;
      ctx.lineWidth = flash ? 3 : 1.5;
      ctx.stroke();
      text(ctx, letter, tx + HAND_TILE.w / 2, ty + 24, 28, PALETTE.tileText, 800, 'center');
      text(ctx, String(state.prices[letter]), tx + HAND_TILE.w / 2, ty + 50, 14, PALETTE.tileText, 700, 'center');
    }
  }

  function drawRight(state) {
    panel(ctx, RIGHT.x, RIGHT.y, RIGHT.w, RIGHT.h, 'THE FLOOR');
    // Feed.
    let fy = RIGHT.y + 56;
    for (const item of state.feed) {
      text(ctx, item.text, RIGHT.x + 16, fy, 14, item.kind === 'good' ? PALETTE.green : PALETTE.text, 400);
      fy += 24;
    }
    // Stats row.
    const sy = RIGHT.y + 216;
    const stats = [
      ['WORDS SOLD', String(state.soldThisGame)],
      ['EARNED', `+${state.earnedThisGame}`],
      ['SPENT', `−${state.spentThisGame}`],
    ];
    for (let i = 0; i < 3; i += 1) {
      const bx = RIGHT.x + 16 + i * 182;
      ctx.fillStyle = '#0f1f18';
      rr(ctx, bx, sy, 172, 62, 10);
      ctx.fill();
      text(ctx, stats[i][0], bx + 86, sy + 18, 12, PALETTE.muted, 700, 'center');
      text(ctx, stats[i][1], bx + 86, sy + 42, 22, PALETTE.gold, 800, 'center');
    }
    // Recent sales.
    text(ctx, 'RECENT SALES', RIGHT.x + 16, RIGHT.y + 312, 13, PALETTE.muted, 700);
    let ry = RIGHT.y + 336;
    if (state.sold.length === 0) text(ctx, 'Nothing sold yet — the floor is waiting.', RIGHT.x + 16, ry, 14, PALETTE.muted, 400);
    for (const sale of state.sold.slice(0, 4)) {
      text(ctx, `${sale.word.toUpperCase()}`, RIGHT.x + 16, ry, 16, PALETTE.text, 700);
      text(ctx, `+${sale.value} coins · round ${sale.round}`, RIGHT.x + 300, ry, 14, PALETTE.green, 400);
      ry += 26;
    }
    // Buttons.
    const hintLabel = state.hintUsed ? 'HINT USED' : '💡  HINT  (H)';
    ctx.fillStyle = state.hintUsed ? '#2a3a32' : '#274a63';
    rr(ctx, HINT_BTN.x, HINT_BTN.y, HINT_BTN.w, HINT_BTN.h, 10);
    ctx.fill();
    ctx.strokeStyle = state.hintUsed ? PALETTE.panelEdge : PALETTE.teal;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, hintLabel, HINT_BTN.x + HINT_BTN.w / 2, HINT_BTN.y + 27, 18, state.hintUsed ? PALETTE.muted : '#ffffff', 700, 'center');
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, END_BTN.x, END_BTN.y, END_BTN.w, END_BTN.h, 10);
    ctx.fill();
    text(ctx, 'END ROUND  (N) →', END_BTN.x + END_BTN.w / 2, END_BTN.y + 27, 18, '#1d2b24', 800, 'center');
    // Twist reminder.
    const ty = RIGHT.y + 512;
    ctx.fillStyle = '#241d08';
    rr(ctx, RIGHT.x + 16, ty, RIGHT.w - 32, 62, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldDim;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, 'THE TWIST', RIGHT.x + 30, ty + 18, 13, PALETTE.gold, 800);
    text(ctx, 'Selling a word pumps its letters +20%. Buy low, spell, sell high —', RIGHT.x + 30, ty + 38, 14, PALETTE.text, 400);
    text(ctx, 'or hoard a letter, pump it yourself, then cash out.', RIGHT.x + 30, ty + 56, 14, PALETTE.text, 400);
  }

  function drawMessage(state) {
    const color = state.messageKind === 'good' ? PALETTE.green : state.messageKind === 'bad' ? PALETTE.red : PALETTE.muted;
    text(ctx, state.message, 28, 644, 15, color, 600);
    text(ctx, 'Enter sell · Backspace undo · H hint · N end round · P pause', 28, 670, 13, PALETTE.muted, 400);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Faint ticker of letter prices across the top.
    ctx.fillStyle = '#0a140f';
    ctx.fillRect(0, 0, FIELD.width, 40);
    let tx = 20;
    for (const letter of LETTERS) {
      text(ctx, `${letter} ${state.prices[letter]}`, tx, 21, 14, PALETTE.muted, 700);
      tx += 48;
    }
    // Two-colour title, centred as one line: measure first so the halves never collide.
    ctx.font = `800 84px ${FONT}`;
    const wLetter = ctx.measureText('LETTER').width;
    const wExchange = ctx.measureText('EXCHANGE').width;
    const gap = 24;
    const titleX = 640 - (wLetter + gap + wExchange) / 2;
    text(ctx, 'LETTER', titleX, 150, 84, PALETTE.gold, 800);
    text(ctx, 'EXCHANGE', titleX + wLetter + gap, 150, 84, PALETTE.text, 800);
    text(ctx, 'THE WORD STOCK MARKET', 640, 205, 24, PALETTE.teal, 700, 'center');
    text(ctx, 'Words are stocks. Spell one, sell it — and watch its letters get more expensive.', 640, 240, 17, PALETTE.muted, 400, 'center');
    // Three rule cards.
    const cards = [
      ['1 · BUY', 'Letters have prices.\nClick the board to buy\nthe ones you need.'],
      ['2 · SPELL', 'Click your hand (or type)\nto build a real word.\n3 letters minimum.'],
      ['3 · SELL', 'Sell the word for coins.\nIts letters spike +20% —\nbuy low, sell high.'],
    ];
    for (let i = 0; i < 3; i += 1) {
      const cx = 190 + i * 310;
      ctx.fillStyle = PALETTE.panel;
      rr(ctx, cx, 290, 280, 150, 14);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, cards[i][0], cx + 140, 318, 20, PALETTE.gold, 800, 'center');
      const lines = cards[i][1].split('\n');
      lines.forEach((line, j) => text(ctx, line, cx + 140, 352 + j * 24, 15, PALETTE.text, 400, 'center'));
    }
    text(ctx, `10 rounds · start with ${GAME.startCoins} coins · 1 hint per round · beat ${GAME.ratings[1].min} coins to make ${GAME.ratings[1].title}`, 640, 472, 16, PALETTE.text, 600, 'center');
    text(ctx, 'Controls: mouse to click · keyboard to type letters · Enter sell · Backspace undo · H hint · N end round · P pause', 640, 500, 14, PALETTE.muted, 400, 'center');
    if (best > 0) text(ctx, `Your best: ${best} coins`, 640, 532, 16, PALETTE.gold, 700, 'center');
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, START_BTN.x, START_BTN.y, START_BTN.w, START_BTN.h, 12);
    ctx.fill();
    text(ctx, '▶  RING THE BELL — PLAY', START_BTN.x + START_BTN.w / 2, START_BTN.y + 33, 22, '#1d2b24', 800, 'center');
  }

  function drawOver(state, best) {
    drawPlay(state, best, true);
    ctx.fillStyle = 'rgba(6, 12, 9, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const tier = GAME.ratings.find((t) => state.coins >= t.min) ?? GAME.ratings[GAME.ratings.length - 1];
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 340, 110, 600, 420, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'CLOSING BELL', 640, 160, 20, PALETTE.muted, 700, 'center');
    text(ctx, `${state.coins} coins`, 640, 220, 64, PALETTE.gold, 800, 'center');
    text(ctx, tier.title, 640, 272, 30, PALETTE.green, 800, 'center');
    text(ctx, tier.blurb, 640, 306, 16, PALETTE.text, 400, 'center');
    text(ctx, `Words sold: ${state.soldThisGame}   ·   Earned: +${state.earnedThisGame}   ·   Spent: −${state.spentThisGame}`, 640, 348, 16, PALETTE.muted, 400, 'center');
    if (state.sold.length > 0) {
      const bestSale = [...state.sold].sort((a, b) => b.value - a.value)[0];
      text(ctx, `Best sale: ${bestSale.word.toUpperCase()} for +${bestSale.value} coins`, 640, 378, 16, PALETTE.text, 600, 'center');
    }
    text(ctx, state.coins > best ? '★ New best score!' : `Best: ${best} coins`, 640, 410, 16, PALETTE.gold, 700, 'center');
    text(ctx, 'The market never sleeps. Come back and pump those letters.', 640, 448, 14, PALETTE.muted, 400, 'center');
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, AGAIN_BTN.x, AGAIN_BTN.y, AGAIN_BTN.w, AGAIN_BTN.h, 12);
    ctx.fill();
    text(ctx, '↻  PLAY AGAIN', AGAIN_BTN.x + AGAIN_BTN.w / 2, AGAIN_BTN.y + 33, 22, '#1d2b24', 800, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(6, 12, 9, 0.75)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, '❚❚  PAUSED', 640, 330, 48, PALETTE.text, 800, 'center');
    text(ctx, 'Press P or click to resume', 640, 380, 18, PALETTE.muted, 400, 'center');
  }

  function drawPlay(state, best, dimmed) {
    void dimmed;
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Faint dot grid on the felt.
    ctx.fillStyle = '#16291f';
    for (let gx = 20; gx < FIELD.width; gx += 40) {
      for (let gy = 80; gy < FIELD.height; gy += 40) ctx.fillRect(gx, gy, 2, 2);
    }
    drawHeader(state, best);
    drawMarket(state);
    drawTray(state);
    drawHand(state);
    drawRight(state);
    drawMessage(state);
  }

  function draw(state, screen, best) {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else {
      drawPlay(state, best);
      if (screen === SCREEN_PAUSED) drawPaused();
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }

  return { draw, resize };
}
