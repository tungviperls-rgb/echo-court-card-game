# echo-court-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/tungviperls-rgb/echo-court-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/tungviperls-rgb/echo-court-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**ECHO COURT — 216 cards that arm your enemy.** A card duel against 36 rivals in 6 chapters where **every card you play is copied into your opponent's deck** and comes back to hunt you: cast a spell or lose a creature and an Echo of it shuffles into the rival's deck, while their cards echo into yours. Your strongest card is a loan — it returns with interest. And cards you refuse to play **rot** in your hand, bursting for damage at 3 pips, so hoarding your best cards is a slow suicide. Eight rotating moon phases bless one of the 9 houses each turn, 18 rival traits bend the laws (the last rival echoes everything twice — and is you, from last turn), and 18 blessings reward every duel you survive.

The scale is real and countable in the code: **216 distinct cards** (24 archetypes × 9 houses, 126 creatures + 90 spells), **36 named rivals**, **6 chapters**, **18 traits**, **18 blessings**, **8 moon phases**. `main.ts` proves the design before handing it in: it runs 720 seeded AI-vs-AI duels through the exact Echo Law + Rot rules and prints the balance report, then writes the dossier.

## Run it

```sh
node main.ts            # 720-duel balance report + dossier into ./out (Node >= 22)
node --test main.test.ts
```

Play in the browser: open `game/index.html` — one self-contained file, no server, no network, no dependencies. Click a card, then a glowing slot; spells cast on click; End Turn strikes with your court. Progress (deck, blessings, chapter map) saves in localStorage.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
