# letter-exchange-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/labixiaoge/letter-exchange-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/labixiaoge/letter-exchange-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Letter Exchange — the word stock market.** Words are stocks. Every letter has a live price that drifts each round; you buy the letters you need, spell a real word from your hand, and sell it for coins. The twist: selling a word pumps its letters +20% — so do you cash in now, or hoard a letter, pump it yourself, then cash out? Ten rounds, start with 100 coins, one free hint per round. Beat 280 coins to make Word Wolf; 400+ makes you Market Maker.

## How to play

- **Buy** — every letter on the market board has a price. Click a letter to buy it into your hand (max 10 tiles). Rare letters (Q, Z, J, X) cost more.
- **Spell** — click tiles in your hand (or just type the letters) to build a word in the tray. Minimum 3 letters, and it must be a real word in the house dictionary (2,384 common English words, 3–8 letters).
- **Sell** — click SELL (or press Enter) to sell the word for coins: the sum of its letters' prices, times a length bonus (longer words pay more per letter). The letters you sold leave your hand — and their prices jump +20% on the board.
- **End round** — click END ROUND (or press N) to drift all prices, refill your hand to 7 tiles, and start the next round. After round 10 the closing bell rings and your final coins are rated.

## Controls

Mouse to click; keyboard to type letters. Enter = sell word · Backspace = take back a letter · H = hint (once per round, shows the best word your hand can spell) · N = end round · P = pause · Space/click = start.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network — the game is static files under `game/` and plays offline in desktop Chrome.

---

<sub>Entered on [make.fun](https://make.fun/?ref=j11gmnzr&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
