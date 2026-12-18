# echo-court-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/tungviperls-rgb/echo-court-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/tungviperls-rgb/echo-court-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**ECHO COURT — 270 cards that arm your enemy, and fade.** A card duel against 42 rivals in 7 chapters (7 chapter bosses with a phase two) where **every card you play is copied into your opponent's deck** and comes back to hunt you: cast a spell or lose a creature and an Echo of it shuffles into the rival's deck, while their cards echo into yours. Your strongest card is a loan — it returns with interest. But loans decay: a gen-1 echo returns +1 attack, gen-2 plain, gen-3 weakened, and a gen-4 echo **dissolves on the draw**, healing its holder, so feeding the rival cheap cards to dilute their deck is a real strategy. Cards you refuse to play **rot** in your hand and burst at 3 pips — then **bloom** for shield and ink, so hoarding is a gamble instead of a suicide. A creature striking its own archetype across the **Mirror Court** resonates for +2, so placement is a duel of mirrors. And before each duel you can take the **Court's Wager**: stake 4 or 8 campaign health on yourself — win and the court pays it back double with a wider draft, lose and it keeps it. Eight rotating moon phases bless one of the 9 houses each turn, 24 rival traits bend the laws (the final rival is you, from every turn), and 24 blessings reward every duel you survive.

The scale is real and countable in the code: **270 distinct cards** (30 archetypes × 9 houses, 153 creatures + 117 spells), **42 named rivals**, **7 chapters**, **7 bosses**, **24 traits**, **24 blessings**, **8 moon phases**. `main.ts` proves the design before handing it in: it runs 1,680 seeded AI-vs-AI duels (every rival, 40 rematches each) through the exact Echo Law, Decay, Rot Bloom, Mirror Court, Wager and boss rules and prints the balance report — starter win rate by chapter, wager profit, boss phase-two rate, and card diversity — then writes the dossier.

## Run it

```sh
node main.ts            # 1680-duel balance report + dossier into ./out (Node >= 22)
node --test main.test.ts
```

Play in the browser: open `game/index.html` — one self-contained file, no server, no network, no dependencies. Pick a wager on the menu, click a card, then a glowing slot; spells cast on click; End Turn strikes with your court. Progress (deck, blessings, wager, chapter map) saves in localStorage.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
