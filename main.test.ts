// ECHO COURT rule tests: node --test main.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ALL_CARDS, ARCHETYPES, CHAPTERS, HOUSES, MOONS, RIVALS, SCALE, TRAIT_NAMES,
  balanceReport, echoInterest, simulateDuel,
} from "./main.ts";

test("scale is real: 30 archetypes x 9 houses = 270 distinct cards", () => {
  assert.equal(ARCHETYPES.length, 30);
  assert.equal(HOUSES.length, 9);
  assert.equal(ALL_CARDS.length, 270);
  assert.equal(new Set(ALL_CARDS.map((c) => c.uid)).size, 270);
  assert.equal(new Set(ALL_CARDS.map((c) => c.name)).size, 270);
  assert.equal(SCALE.creatures + SCALE.spells, 270);
  assert.equal(SCALE.creatures, 153);
  assert.equal(SCALE.spells, 117);
});

test("42 rivals in 7 chapters, 7 bosses, 24 traits, 8 moons", () => {
  assert.equal(RIVALS.length, 42);
  assert.equal(new Set(RIVALS.map((r) => r.name)).size, 42);
  assert.equal(CHAPTERS.length, 7);
  for (let ch = 0; ch < 7; ch++) {
    assert.equal(RIVALS.filter((r) => r.chapter === ch).length, 6);
    assert.equal(RIVALS.filter((r) => r.chapter === ch && r.boss).length, 1);
  }
  assert.equal(SCALE.bosses, 7);
  assert.equal(TRAIT_NAMES.length, 24);
  assert.equal(MOONS.length, 8);
  // the final rival is the player themselves, every turn of them
  assert.equal(RIVALS[41].name, "YOU, FROM EVERY TURN");
  assert.equal(RIVALS[41].boss, true);
});

test("every house bends its archetype (no identical twins)", () => {
  for (const a of ARCHETYPES) {
    const variants = ALL_CARDS.filter((c) => c.arch === a.id);
    assert.equal(variants.length, 9);
    const fingerprints = new Set(variants.map((c) => `${c.atk}/${c.hp}/${c.extra}/${c.text}`));
    assert.ok(fingerprints.size >= 7, `${a.id} variants too similar`);
  }
});

test("echo decay: interest by generation, gen-4 dissolves", () => {
  assert.equal(echoInterest(0), 0);
  assert.equal(echoInterest(1), 1);
  assert.equal(echoInterest(2), 0);
  assert.equal(echoInterest(3), -1);
  // across many duels, some echoes really do fade away instead of returning
  let faded = 0;
  for (let k = 0; k < 60; k++) faded += simulateDuel(9000 + k, RIVALS[k % 42]).faded;
  assert.ok(faded > 0, "gen-4 echoes must dissolve in real duels");
});

test("duels are deterministic and the Echo Law actually fires", () => {
  const a = simulateDuel(42, RIVALS[7]);
  const b = simulateDuel(42, RIVALS[7]);
  assert.deepEqual(a, b);
  assert.ok(a.echoes > 0, "echoes must arm the other deck");
  assert.ok(a.cardsPlayed > 5);
  assert.ok(a.turns >= 3 && a.turns <= 60);
});

test("mirror court and rot bloom fire in real duels", () => {
  let mirrors = 0, blooms = 0;
  for (let k = 0; k < 80; k++) {
    const r = simulateDuel(31000 + k, RIVALS[k % 42]);
    mirrors += r.mirrorStrikes;
    blooms += r.blooms;
    assert.equal(r.blooms, r.rotBursts, "every rot burst blooms");
  }
  assert.ok(mirrors > 0, "mirror strikes must happen");
  assert.ok(blooms > 0, "rot must burst and bloom");
});

test("wager policy only stakes early chapters and settles honestly", () => {
  for (const rival of RIVALS) {
    const r = simulateDuel(777, rival);
    if (rival.chapter <= 1) assert.equal(r.wager, 4);
    else assert.equal(r.wager, 0);
    if (r.winner === "you") assert.equal(r.wagerNet, r.wager);
    if (r.winner === "foe") assert.equal(r.wagerNet, -r.wager);
  }
});

test("balance: 1680 duels, ramped chapters, wager and bosses measured", () => {
  const r = balanceReport();
  assert.equal(r.duels, 1680);
  assert.equal(r.youWins + r.foeWins + r.draws, 1680);
  const winRate = r.youWins / r.duels;
  assert.ok(winRate > 0.35 && winRate < 0.6, `starter win rate ${winRate}`);
  assert.equal(r.chapterWinRates.length, 7);
  assert.ok(r.chapterWinRates[0] > r.chapterWinRates[6],
    `chapter ramp ${r.chapterWinRates.join("/")}`);
  assert.ok(r.avgEchoes >= 4, `echo law should fire often, avg ${r.avgEchoes}`);
  assert.ok(r.avgFaded > 0, "echoes fade away");
  assert.ok(r.avgMirrorStrikes > 0, "mirror strikes happen");
  assert.ok(r.avgTurns >= 4 && r.avgTurns <= 30, `avg turns ${r.avgTurns}`);
  assert.equal(r.wagerDuels, 480);
  assert.ok(r.wagerNetHp > 0, `early-chapter wager policy should profit, net ${r.wagerNetHp}`);
  assert.ok(r.bossPhaseRate > 20 && r.bossPhaseRate < 95,
    `boss phase two rate ${r.bossPhaseRate}%`);
  assert.equal(r.distinctCardsPlayed, 270, "every card in the game gets played");
  assert.ok(r.distinctCardsInWins >= 200, "winning decks are diverse");
});
