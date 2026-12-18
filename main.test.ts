// ECHO COURT rule tests: node --test main.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_CARDS, ARCHETYPES, HOUSES, MOONS, RIVALS, SCALE, TRAIT_NAMES, balanceReport, simulateDuel } from "./main.ts";

test("scale is real: 24 archetypes x 9 houses = 216 distinct cards", () => {
  assert.equal(ARCHETYPES.length, 24);
  assert.equal(HOUSES.length, 9);
  assert.equal(ALL_CARDS.length, 216);
  assert.equal(new Set(ALL_CARDS.map((c) => c.uid)).size, 216);
  assert.equal(new Set(ALL_CARDS.map((c) => c.name)).size, 216);
  assert.equal(SCALE.creatures + SCALE.spells, 216);
});

test("36 rivals in 6 chapters, 18 traits, 8 moons", () => {
  assert.equal(RIVALS.length, 36);
  assert.equal(new Set(RIVALS.map((r) => r.name)).size, 36);
  for (let ch = 0; ch < 6; ch++) assert.equal(RIVALS.filter((r) => r.chapter === ch).length, 6);
  assert.equal(TRAIT_NAMES.length, 18);
  assert.equal(MOONS.length, 8);
  // the final rival is the player themselves
  assert.equal(RIVALS[35].name, "YOU, FROM LAST TURN");
});

test("every house bends its archetype (no identical twins)", () => {
  for (const a of ARCHETYPES) {
    const variants = ALL_CARDS.filter((c) => c.arch === a.id);
    assert.equal(variants.length, 9);
    const fingerprints = new Set(variants.map((c) => `${c.atk}/${c.hp}/${c.extra}/${c.text}`));
    assert.ok(fingerprints.size >= 7, `${a.id} variants too similar`);
  }
});

test("duels are deterministic and the Echo Law actually fires", () => {
  const a = simulateDuel(42, RIVALS[7]);
  const b = simulateDuel(42, RIVALS[7]);
  assert.deepEqual(a, b);
  assert.ok(a.echoes > 0, "echoes must arm the other deck");
  assert.ok(a.cardsPlayed > 5);
  assert.ok(a.turns >= 3 && a.turns <= 60);
});

test("balance: 720 duels finish, both sides win sometimes, rot bites", () => {
  const r = balanceReport();
  assert.equal(r.duels, 720);
  assert.equal(r.youWins + r.foeWins + r.draws, 720);
  assert.ok(r.youWins > 100, `starter deck should win a real share, got ${r.youWins}`);
  assert.ok(r.foeWins > 100, `rivals should win a real share, got ${r.foeWins}`);
  assert.ok(r.avgEchoes >= 4, `echo law should fire often, avg ${r.avgEchoes}`);
  assert.ok(r.avgTurns >= 4 && r.avgTurns <= 30, `avg turns ${r.avgTurns}`);
});
