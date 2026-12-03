# CONTRABAND — a word game for make.fun

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/BangDills/wordgame-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/BangDills/wordgame-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Contraband** is an original one-round word game for desktop Chrome. You are handed
a 12-letter tray and a *contraband letter*; words you spell from the tray pay by length,
and any word carrying the contraband letter pays double but costs two seconds of the
clock. Every taxed word rotates the contraband letter and adds a new tile.

- **Play:** spell 3–8 letter words from the tray. Type the letters, or click tiles.
  `Enter` files a word, `Backspace` undoes a letter, `Redraw` swaps the tray for 3 s.
- **Twist:** the contraband letter is your risk/reward — double pay, real time cost.
- **End:** when the clock runs out you see your score, words filed, taxes paid and a
  personal best. `Enter` plays again.

Serve `game/` with any static HTTP server and open `index.html` (or `node serve.ts`).

```sh
python3 -m http.server 8099   # then open http://localhost:8099/game/index.html
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

Built for [make.fun](https://make.fun).
