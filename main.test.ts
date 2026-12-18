// ECHO COURT rule tests: node --test main.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ALL_CARDS, APPLAUSE_COST, ARCHETYPES, BLESSINGS, CHAPTERS, DIFFICULTIES,
  FAVOR_CAP, GHOST_CAP, HOUSES, INTERMISSION_TURN, MOONS, RIVALS, SCALE,
  SEAL_POWER, TAX_START_TURN, TRAIT_NAMES, VEIL_REVEAL_ATK,
  balanceReport, chordLevel, echoInterest, formationBonus, simulateDuel,
} from "./main.ts";

test("scale is real: 48 archetypes x 9 houses = 432 distinct cards", () => {
  assert.equal(ARCHETYPES.length, 48);
  assert.equal(HOUSES.length, 9);
  assert.equal(ALL_CARDS.length, 432);
  assert.equal(new Set(ALL_CARDS.map((c) => c.uid)).size, 432);
  assert.equal(new Set(ALL_CARDS.map((c) => c.name)).size, 432);
  assert.equal(SCALE.creatures + SCALE.spells, 432);
  assert.equal(SCALE.creatures, 234);
  assert.equal(SCALE.spells, 198);
});

test("60 rivals in 10 chapters, 10 bosses, 42 traits, 42 blessings, 8 moons", () => {
  assert.equal(RIVALS.length, 60);
  assert.equal(new Set(RIVALS.map((r) => r.name)).size, 60);
  assert.equal(CHAPTERS.length, 10);
  for (let ch = 0; ch < 10; ch++) {
    assert.equal(RIVALS.filter((r) => r.chapter === ch).length, 6);
    assert.equal(RIVALS.filter((r) => r.chapter === ch && r.boss).length, 1);
  }
  assert.equal(SCALE.bosses, 10);
  assert.equal(TRAIT_NAMES.length, 42);
  assert.equal(BLESSINGS.length, 42);
  assert.equal(MOONS.length, 8);
  // the final rival is the player themselves, applauded by themselves
  assert.equal(RIVALS[59].name, "YOU, IN THE FOURTH VERSE");
  assert.equal(RIVALS[59].boss, true);
  assert.equal(RIVALS[59].trait, "The Fourth Verse");
  // chapters VIII-X showcase the eighteen Second/Third/Fourth Verse traits
  assert.deepEqual(
    RIVALS.slice(42).map((r) => r.trait),
    ["Chordbreaker", "Bell Thief", "Tax Collector", "Rot Shepherd",
     "Grand Choirmaster", "The Final Verse",
     "Phalanx Breaker", "Ghost Tax", "Seal Thief", "Landlord of Ghosts",
     "The Unsealed Saint", "The Third Verse",
     "Favor Thief", "Veil Piercer", "No Intermission", "Applause Eater",
     "The Unveiled Saint", "The Fourth Verse"],
  );
});

test("every house bends its archetype (no identical twins)", () => {
  for (const a of ARCHETYPES) {
    const variants = ALL_CARDS.filter((c) => c.arch === a.id);
    assert.equal(variants.length, 9);
    const fingerprints = new Set(variants.map((c) => `${c.atk}/${c.hp}/${c.extra}/${c.text}`));
    assert.ok(fingerprints.size >= 7, `${a.id} variants too similar`);
  }
});

test("the Second Verse set exists in all 9 houses each", () => {
  for (const arch of ["vaultkeeper", "debtcollector", "choir", "recallbell", "encore", "courttax"]) {
    assert.equal(ALL_CARDS.filter((c) => c.arch === arch).length, 9, arch);
  }
  assert.ok(ALL_CARDS.every((c) => c.arch !== "recallbell" || c.recallSpell));
  assert.ok(ALL_CARDS.every((c) => c.arch !== "courttax" || c.shieldTax === 4));
});

test("the Third Verse set exists in all 9 houses each", () => {
  for (const arch of ["standardbearer", "ghostlandlord", "sealkeeper", "phalanx", "evict", "changeseats"]) {
    assert.equal(ALL_CARDS.filter((c) => c.arch === arch).length, 9, arch);
  }
  assert.ok(ALL_CARDS.every((c) => c.arch !== "ghostlandlord" || c.deathHaunt === 2));
  assert.ok(ALL_CARDS.every((c) => c.arch !== "sealkeeper" || c.refreshSeal));
  assert.ok(ALL_CARDS.every((c) => c.arch !== "standardbearer" || c.banner));
});

test("the Fourth Verse set exists in all 9 houses each", () => {
  for (const arch of ["courtfavourite", "veilweaver", "intermissionhost",
                      "ovation", "drawveil", "curtaincall"]) {
    assert.equal(ALL_CARDS.filter((c) => c.arch === arch).length, 9, arch);
  }
  assert.ok(ALL_CARDS.every((c) => c.arch !== "courtfavourite" || c.onPlayFavor === 2));
  assert.ok(ALL_CARDS.every((c) => c.arch !== "veilweaver" || c.onPlayVeil));
  assert.ok(ALL_CARDS.every((c) => c.arch !== "ovation" || c.favorGain === 2));
  assert.ok(ALL_CARDS.every((c) => c.arch !== "drawveil" || c.veilSpell));
  assert.ok(ALL_CARDS.every((c) => c.arch !== "curtaincall" || c.curtainCall));
});

test("favor, the veil and the intermission fire in real duels", () => {
  assert.equal(FAVOR_CAP, 6);
  assert.equal(APPLAUSE_COST, 4);
  assert.equal(VEIL_REVEAL_ATK, 2);
  assert.equal(INTERMISSION_TURN, 5);
  let favor = 0, applauses = 0, veils = 0, reveals = 0, intermissions = 0;
  for (let k = 0; k < 80; k++) {
    const r = simulateDuel(91000 + k, RIVALS[k % 60]);
    favor += r.favorEarned; applauses += r.applauses;
    veils += r.veils; reveals += r.veilReveals;
    intermissions += r.intermissions;
    assert.ok(r.intermissions <= 1, "one intermission per duel");
    assert.ok(r.veilReveals <= r.veils, "only veiled creatures are revealed");
    assert.ok(r.applauses * APPLAUSE_COST <= r.favorEarned + FAVOR_CAP,
      "applause is paid from earned favor, never invented");
  }
  assert.ok(favor > 400, `favor should flow, got ${favor} in 80 duels`);
  assert.ok(applauses > 40, `applause should be spent, got ${applauses} in 80 duels`);
  assert.ok(veils > 80, `veils should be drawn, got ${veils} in 80 duels`);
  assert.ok(reveals > 20, `veils should be revealed, got ${reveals} in 80 duels`);
  assert.ok(intermissions >= 70, `turn-5 intermission should be reached, got ${intermissions}/80`);
});

test("echo decay: interest by generation, gen-4 dissolves", () => {
  assert.equal(echoInterest(0), 0);
  assert.equal(echoInterest(1), 1);
  assert.equal(echoInterest(2), 0);
  assert.equal(echoInterest(3), -1);
  // across many duels, some echoes really do fade away instead of returning
  let faded = 0;
  for (let k = 0; k < 60; k++) faded += simulateDuel(9000 + k, RIVALS[k % 48]).faded;
  assert.ok(faded > 0, "gen-4 echoes must dissolve in real duels");
});

test("chord level counts repeat houses in one turn", () => {
  assert.equal(chordLevel([], "moon"), 0);
  assert.equal(chordLevel(["ember"], "moon"), 0);
  assert.equal(chordLevel(["moon"], "moon"), 1);
  assert.equal(chordLevel(["moon", "ember", "moon"], "moon"), 2);
});

test("house chords and grand chords sound in real duels", () => {
  let chords = 0, grand = 0;
  for (let k = 0; k < 80; k++) {
    const r = simulateDuel(41000 + k, RIVALS[k % 48]);
    chords += r.chords; grand += r.grandChords;
  }
  assert.ok(chords > 80, `chords should be routine, got ${chords} in 80 duels`);
  assert.ok(grand > 0, "grand chords must happen");
});

test("recall bells ring in real duels, at most a bounded number", () => {
  let recalls = 0;
  for (let k = 0; k < 80; k++) {
    const r = simulateDuel(52000 + k, RIVALS[k % 48]);
    recalls += r.recalls;
    // 2 free bells (one per side) plus recall spells echoing back and forth
    assert.ok(r.recalls <= 12, `recall runaway: ${r.recalls}`);
  }
  assert.ok(recalls > 40, `recall should be routine, got ${recalls} in 80 duels`);
});

test("court tax ends stalls: taxed duels finish, draws stay rare", () => {
  assert.equal(TAX_START_TURN, 10);
  let taxed = 0, draws = 0, longest = 0;
  for (let k = 0; k < 200; k++) {
    const r = simulateDuel(63000 + k, RIVALS[k % 48]);
    if (r.taxed) taxed++;
    if (r.winner === "draw") draws++;
    longest = Math.max(longest, r.turns);
    assert.ok(r.turns <= 30, `duel ran ${r.turns} turns despite the tax`);
  }
  assert.ok(taxed > 0, "overtime tax must be reached sometimes");
  assert.ok(draws <= 2, `draws should be rare, got ${draws}/200`);
  assert.ok(longest <= 30);
});

test("duels are deterministic and the Echo Law actually fires", () => {
  const a = simulateDuel(42, RIVALS[7]);
  const b = simulateDuel(42, RIVALS[7]);
  assert.deepEqual(a, b);
  assert.ok(a.echoes > 0, "echoes must arm the other deck");
  assert.ok(a.cardsPlayed > 5);
  assert.ok(a.turns >= 3 && a.turns <= 30);
});

test("mirror court and rot bloom fire in real duels", () => {
  let mirrors = 0, blooms = 0;
  for (let k = 0; k < 80; k++) {
    const r = simulateDuel(31000 + k, RIVALS[k % 48]);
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

test("difficulty really bends the duel: story easier than ninth", () => {
  assert.ok(DIFFICULTIES.story.foeHp < DIFFICULTIES.court.foeHp);
  assert.ok(DIFFICULTIES.ninth.foeHp > DIFFICULTIES.court.foeHp);
  let story = 0, ninth = 0;
  for (let k = 0; k < 240; k++) {
    const rival = RIVALS[k % 48];
    if (simulateDuel(88000 + k, rival, "story").winner === "you") story++;
    if (simulateDuel(88000 + k, rival, "ninth").winner === "you") ninth++;
  }
  assert.ok(story > ninth, `story ${story} should beat ninth ${ninth}`);
});

test("formation bonus counts living neighbours, wings included", () => {
  const c = {};
  assert.equal(formationBonus([null, null, null, null], 1), 0);
  assert.equal(formationBonus([c, null, null, null], 0), 0);
  assert.equal(formationBonus([c, c, null, null], 0), 1);
  assert.equal(formationBonus([c, c, c, null], 1), 2);
  assert.equal(formationBonus([null, c, null, c], 3), 0);
  assert.equal(formationBonus([null, null, c, c], 3), 1);
});

test("formation, haunting and the seal fire in real duels", () => {
  let formation = 0, made = 0, eaten = 0, seals = 0, sealedPlayed = 0;
  for (let k = 0; k < 80; k++) {
    const r = simulateDuel(71000 + k, RIVALS[k % 54]);
    formation += r.formationStrikes;
    made += r.ghostsCreated; eaten += r.ghostsConsumed;
    seals += r.seals; sealedPlayed += r.sealedPlayed;
    assert.ok(r.ghostsConsumed <= r.ghostsCreated + 8,
      "ghosts are inherited, not invented");
    assert.ok(r.sealedPlayed <= r.seals, "only sealed cards play sealed");
  }
  assert.ok(formation > 400, `formation should be routine, got ${formation} in 80 duels`);
  assert.ok(made > 400, `slots should haunt often, got ${made} ghosts in 80 duels`);
  assert.ok(eaten > 200, `ghosts should be inherited, got ${eaten} in 80 duels`);
  assert.ok(seals >= 100, `both duelists should usually seal, got ${seals} in 80 duels`);
  assert.ok(sealedPlayed > 60, `sealed cards should get played, got ${sealedPlayed}`);
  assert.equal(GHOST_CAP, 3);
  assert.equal(SEAL_POWER, 2);
});

test("balance: 3000 duels, ramped chapters, every law measured", () => {
  const r = balanceReport();
  assert.equal(r.duels, 3000);
  assert.equal(r.youWins + r.foeWins + r.draws, 3000);
  assert.ok(r.draws <= 12, `draws ${r.draws}/3000`);
  const winRate = r.youWins / r.duels;
  assert.ok(winRate > 0.45 && winRate < 0.55, `starter win rate ${winRate}`);
  assert.equal(r.chapterWinRates.length, 10);
  assert.ok(r.chapterWinRates[0] > r.chapterWinRates[9],
    `chapter ramp ${r.chapterWinRates.join("/")}`);
  assert.ok(r.chapterWinRates[0] > 55, "chapter I should favour the starter");
  assert.ok(r.chapterWinRates[9] < 45, "chapter X should be a wall");
  assert.ok(r.avgEchoes >= 10, `echo law should fire often, avg ${r.avgEchoes}`);
  assert.ok(r.avgFaded > 0, "echoes fade away");
  assert.ok(r.avgMirrorStrikes > 0, "mirror strikes happen");
  assert.ok(r.avgChords >= 2, `chords per duel ${r.avgChords}`);
  assert.ok(r.avgGrandChords > 0, "grand chords happen");
  assert.ok(r.avgRecalls >= 1, `recalls per duel ${r.avgRecalls}`);
  assert.ok(r.taxedRate > 5 && r.taxedRate < 80, `taxed rate ${r.taxedRate}%`);
  assert.ok(r.avgTurns >= 5 && r.avgTurns <= 16, `avg turns ${r.avgTurns}`);
  assert.equal(r.wagerDuels, 600);
  assert.ok(r.wagerNetHp > 0, `early-chapter wager policy should profit, net ${r.wagerNetHp}`);
  assert.ok(r.bossPhaseRate > 20 && r.bossPhaseRate < 95,
    `boss phase two rate ${r.bossPhaseRate}%`);
  assert.ok(r.avgFormationStrikes >= 5, `formation strikes per duel ${r.avgFormationStrikes}`);
  assert.ok(r.avgGhostsCreated >= 5, `ghosts per duel ${r.avgGhostsCreated}`);
  assert.ok(r.avgGhostsConsumed >= 3, `ghosts inherited per duel ${r.avgGhostsConsumed}`);
  assert.ok(r.avgSeals >= 1.5, `seals per duel ${r.avgSeals}`);
  assert.ok(r.avgSealedPlayed >= 1, `sealed cards played per duel ${r.avgSealedPlayed}`);
  assert.ok(r.avgFavorEarned >= 5, `favor per duel ${r.avgFavorEarned}`);
  assert.ok(r.avgApplauses >= 1, `applauses per duel ${r.avgApplauses}`);
  assert.ok(r.avgVeils >= 1, `veils per duel ${r.avgVeils}`);
  assert.ok(r.avgVeilReveals > 0, `veil reveals per duel ${r.avgVeilReveals}`);
  assert.ok(r.intermissionRate > 90, `intermission rate ${r.intermissionRate}%`);
  assert.equal(r.sweepDuels, 3600);
  assert.ok(r.difficultyWinRates.story > r.difficultyWinRates.court,
    `story ${r.difficultyWinRates.story} vs court ${r.difficultyWinRates.court}`);
  assert.ok(r.difficultyWinRates.court > r.difficultyWinRates.ninth,
    `court ${r.difficultyWinRates.court} vs ninth ${r.difficultyWinRates.ninth}`);
  assert.equal(r.distinctCardsPlayed, 432, "every card in the game gets played");
  assert.ok(r.distinctCardsInWins >= 380, "winning decks are diverse");
});
