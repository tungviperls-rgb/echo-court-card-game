// ECHO COURT — a card duel where every card you play arms your enemy.
// 216 cards (24 archetypes x 9 houses), 36 rivals in 6 chapters, 18 rival
// traits, 18 blessings, 8 moon phases, and two laws no other card game has:
//   THE ECHO LAW — cast a spell or lose a creature and an Echo copy of that
//     card shuffles into your opponent's deck, to be played back at you.
//     Your strongest card is a loan; it returns with interest.
//   THE ROT — cards left unplayed in hand gain a rot pip each turn and burst
//     for 2 damage to their holder at 3 pips. Hoarding is slow suicide.
//
// Entrypoint (Node 22, standard library only), two jobs:
//   1. Prove the design: run 720 seeded AI-vs-AI duels through the same rules
//      the browser game uses and print the balance report (deterministic).
//   2. Hand in: copy game/ + screenshots/ to the output directory
//      (/output in the grader; MAKEFUN_OUTPUT_DIR stands in for it locally,
//      ./out otherwise) and write dossier.json with the vendored library.
//        node main.ts                      # balance report + ./out dossier
//        MAKEFUN_OUTPUT_DIR=out node main.ts
// Play: open game/index.html in any desktop browser (no server, no network).
// Test: node --test main.test.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

// ---------------------------------------------------------------- houses
export interface House {
  id: string; name: string; icon: string; gift: string;
  atk: number; hp: number; extra: string;
}
export const HOUSES: House[] = [
  { id: "ember", name: "Ember", icon: "🔥", gift: "+1 attack", atk: 1, hp: 0, extra: "" },
  { id: "tide", name: "Tide", icon: "🌊", gift: "draw a card", atk: 0, hp: 0, extra: "draw" },
  { id: "thorn", name: "Thorn", icon: "🌹", gift: "reflects 1 damage", atk: 0, hp: 1, extra: "thorns" },
  { id: "moon", name: "Moon", icon: "🌙", gift: "+3 shield to you", atk: 0, hp: 0, extra: "shield" },
  { id: "grave", name: "Grave", icon: "💀", gift: "echo strikes harder", atk: 1, hp: 0, extra: "graveEcho" },
  { id: "glass", name: "Glass", icon: "💎", gift: "+2 attack, -1 health", atk: 2, hp: -1, extra: "" },
  { id: "honey", name: "Honey", icon: "🍯", gift: "heal 2", atk: 0, hp: 1, extra: "heal" },
  { id: "iron", name: "Iron", icon: "⚙️", gift: "+3 health", atk: 0, hp: 3, extra: "" },
  { id: "storm", name: "Storm", icon: "⚡", gift: "1 damage to a random foe", atk: 0, hp: 0, extra: "zap" },
];

// ------------------------------------------------------------ archetypes
export interface Archetype {
  id: string; name: string; glyph: string; kind: "creature" | "spell";
  cost: number; atk?: number; hp?: number; dmg?: number; heal?: number;
  shield?: number; draw?: number; rot?: number; dmgAll?: number;
  gamble?: boolean; swap?: boolean; echoStorm?: number; text: string;
}
export const ARCHETYPES: Archetype[] = [
  { id: "moth", name: "Lantern Moth", glyph: "🦋", kind: "creature", cost: 1, atk: 2, hp: 1, text: "A moth that carries other people's light." },
  { id: "squire", name: "Teacup Squire", glyph: "🍵", kind: "creature", cost: 1, atk: 1, hp: 3, text: "Sworn to defend the last warm cup." },
  { id: "fox", name: "Clockwork Fox", glyph: "🦊", kind: "creature", cost: 2, atk: 3, hp: 2, text: "Wound up at dawn; bites by noon." },
  { id: "owl", name: "Ledger Owl", glyph: "🦉", kind: "creature", cost: 2, atk: 2, hp: 3, text: "It has read your deck. All of it." },
  { id: "knight", name: "Paper Knight", glyph: "♞", kind: "creature", cost: 3, atk: 4, hp: 3, text: "Folded from a surrender letter." },
  { id: "witch", name: "Salt Witch", glyph: "🧙", kind: "creature", cost: 3, atk: 3, hp: 4, text: "She seasons every curse twice." },
  { id: "golem", name: "Bookshelf Golem", glyph: "📚", kind: "creature", cost: 4, atk: 3, hp: 7, text: "Every spine is a rib. Every rib, a chapter." },
  { id: "serpent", name: "Ink Serpent", glyph: "🐍", kind: "creature", cost: 4, atk: 5, hp: 3, text: "It swims in the margins of your hand." },
  { id: "duelist", name: "Mirror Duelist", glyph: "🪞", kind: "creature", cost: 3, atk: 3, hp: 3, text: "Fights whoever you were last turn." },
  { id: "bard", name: "Funeral Bard", glyph: "🎻", kind: "creature", cost: 2, atk: 2, hp: 2, text: "His encore is always for the fallen." },
  { id: "turtle", name: "Fortress Turtle", glyph: "🐢", kind: "creature", cost: 5, atk: 2, hp: 10, text: "A city that learned to walk away." },
  { id: "phoenix", name: "Ash Phoenix", glyph: "🐦‍🔥", kind: "creature", cost: 6, atk: 7, hp: 5, text: "It remembers every fire it died in." },
  { id: "judge", name: "The Ninth Judge", glyph: "⚖️", kind: "creature", cost: 7, atk: 8, hp: 8, text: "The court rises. The court always rises." },
  { id: "cat", name: "Thief of Bells", glyph: "🐈‍⬛", kind: "creature", cost: 2, atk: 4, hp: 1, text: "Nine lives, all of them stolen." },
  { id: "bolt", name: "Borrowed Lightning", glyph: "🌩️", kind: "spell", cost: 2, dmg: 3, text: "Deal 3 damage to the rival. It will be returned." },
  { id: "feast", name: "Midnight Feast", glyph: "🍰", kind: "spell", cost: 2, heal: 5, text: "Heal 5. Someone else pays the bill later." },
  { id: "wall", name: "Wall of Names", glyph: "🧱", kind: "spell", cost: 1, shield: 6, text: "Gain 6 shield, bricked from old signatures." },
  { id: "steal", name: "Pickpocket Psalm", glyph: "🕊️", kind: "spell", cost: 2, draw: 2, text: "Draw 2 cards. The psalm takes a verse back." },
  { id: "curse", name: "Rot Blessing", glyph: "🍂", kind: "spell", cost: 2, rot: 2, text: "Every card in the rival's hand gains 2 rot." },
  { id: "purge", name: "Court Adjourned", glyph: "🔔", kind: "spell", cost: 4, dmgAll: 3, text: "Deal 3 damage to every rival creature." },
  { id: "gamble", name: "Loaded Dice", glyph: "🎲", kind: "spell", cost: 1, gamble: true, text: "Deal 1-6 damage to the rival. The dice remember." },
  { id: "swap", name: "Trade Faces", glyph: "🎭", kind: "spell", cost: 3, swap: true, text: "Swap your shield with the rival's. Masks off." },
  { id: "echo2", name: "Double Echo", glyph: "🔮", kind: "spell", cost: 3, echoStorm: 2, text: "Two random cards from your deck echo into the rival's - then draw 2." },
  { id: "verdict", name: "Final Verdict", glyph: "📜", kind: "spell", cost: 6, dmg: 9, text: "Deal 9 damage to the rival. No appeal. (It echoes.)" },
];

// ------------------------------------------------------- the 216 cards
export interface Card {
  uid: string; arch: string; house: string; name: string; glyph: string;
  kind: "creature" | "spell"; cost: number; atk: number; hp: number;
  dmg: number; heal: number; shield: number; draw: number; rot: number;
  dmgAll: number; gamble: boolean; swap: boolean; echoStorm: number;
  extra: string; text: string;
}
export const ALL_CARDS: Card[] = ARCHETYPES.flatMap((a) =>
  HOUSES.map((h) => ({
    uid: `${a.id}-${h.id}`, arch: a.id, house: h.id,
    name: `${h.name} ${a.name}`, glyph: a.glyph, kind: a.kind,
    cost: a.cost, atk: (a.atk ?? 0) + h.atk, hp: Math.max(1, (a.hp ?? 0) + h.hp),
    dmg: a.dmg ?? 0, heal: a.heal ?? 0, shield: a.shield ?? 0, draw: a.draw ?? 0,
    rot: a.rot ?? 0, dmgAll: a.dmgAll ?? 0, gamble: !!a.gamble, swap: !!a.swap,
    echoStorm: a.echoStorm ?? 0, extra: h.extra,
    text: `${a.text} House gift: ${h.gift}.`,
  })),
);
export const CARD_BY_UID = new Map(ALL_CARDS.map((c) => [c.uid, c]));

// ------------------------------------------------- moons, traits, rivals
export const MOONS = [
  { icon: "🌑", name: "New Moon", house: "grave" },
  { icon: "🌒", name: "Waxing Crescent", house: "tide" },
  { icon: "🌓", name: "First Quarter", house: "storm" },
  { icon: "🌔", name: "Waxing Gibbous", house: "honey" },
  { icon: "🌕", name: "Full Moon", house: "moon" },
  { icon: "🌖", name: "Waning Gibbous", house: "ember" },
  { icon: "🌗", name: "Last Quarter", house: "glass" },
  { icon: "🌘", name: "Waning Crescent", house: "thorn" },
] as const;

export const TRAIT_NAMES = [
  "Greedy Echo", "Iron Petticoat", "Tea Vampire", "Rot Farmer", "Ink Thief",
  "Mirror Skin", "Card Hoarder", "Polite Berserk", "Thorn Gardener",
  "Echo Banker", "Loaded Host", "The Widow's Tax", "Choir of Bells",
  "Second Duelist", "Frost Etiquette", "Endless Feast", "Friend of Judges",
  "The Last Echo",
] as const;

export const BLESSING_COUNT = 18;
export const CHAPTERS = [
  "The Foyer of Small Debts", "The Greenhouse of Thorns", "The Flooded Archive",
  "The Kitchen of Storms", "The Chapel of Mirrors", "The Ninth Court Itself",
] as const;

export const RIVAL_NAMES: Array<[string, string]> = [
  ["Pippa Ledger", "collector of unpaid compliments"], ["Old Bram Teacup", "he counts every sip you owe"],
  ["Sister Vex", "she rings a bell for every lie"], ["The Doorman", "no one leaves owing nothing"],
  ["Madame Rot", "her garden is your hand"], ["Captain Ink", "he sails the margins"],
  ["Thornmother Ada", "every rose here is armed"], ["The Gardener's Ghost", "still pruning, still furious"],
  ["Lord Bramble", "his crown is a hedge maze"], ["Vera Venom", "perfumer of poisons"],
  ["The Beekeeper", "his bees read minds"], ["Widow Wisteria", "she married the whole greenhouse"],
  ["Archivist Fen", "he files people under 'drowned'"], ["The Tide Librarian", "shhh. the water is reading"],
  ["Professor Brine", "tenured in sinking"], ["Mama Monsoon", "she brings her own weather"],
  ["The Sunken Judge", "his gavel is an anchor"], ["Eel-Eyed Ezra", "he slips every verdict"],
  ["Chef Tempest", "his soup has a forecast"], ["Grandma Lightning", "she knits thunder"],
  ["The Oven Saint", "patron of burnt offerings"], ["Sir Sizzle", "duelist of the breakfast table"],
  ["Madame Monsoon Jr.", "heir to the storm kitchen"], ["The Last Waiter", "your bill has arrived"],
  ["Mirror-Mother", "she is you, but earlier"], ["The Glass Cardinal", "transparent, therefore holy"],
  ["Duchess Double", "both of her are watching"], ["Saint Reflection", "pray, and she prays back"],
  ["The Twin Thief", "he steals the other one"], ["Bishop Backwards", "his sermons run in reverse"],
  ["The First Echo", "the card that started it all"], ["Queen of Returned Things", "nothing given is gone"],
  ["The Ninth Judge", "the court rises"], ["Herald of Rot", "he announces your decay"],
  ["The Moon's Landlord", "rent is due in echoes"], ["YOU, FROM LAST TURN", "the final rival is your own echo"],
];
export interface Rival { index: number; name: string; title: string; chapter: number; hp: number; trait: string; houseBias: string }
export const RIVALS: Rival[] = RIVAL_NAMES.map(([name, title], i) => ({
  index: i, name, title, chapter: Math.floor(i / 6),
  hp: 22 + Math.floor(i / 6) * 6 + (i % 6) * 2,
  trait: TRAIT_NAMES[i % TRAIT_NAMES.length],
  houseBias: HOUSES[i % HOUSES.length].id,
}));

export const SCALE = {
  cards: ALL_CARDS.length, archetypes: ARCHETYPES.length, houses: HOUSES.length,
  creatures: ALL_CARDS.filter((c) => c.kind === "creature").length,
  spells: ALL_CARDS.filter((c) => c.kind === "spell").length,
  rivals: RIVALS.length, chapters: CHAPTERS.length,
  traits: TRAIT_NAMES.length, blessings: BLESSING_COUNT, moons: MOONS.length,
} as const;

// ------------------------------------------------------- seeded simulation
/** Deterministic PRNG (mulberry32): same seed, same duels, every run. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Instance extends Card { rotPips: number; curHp: number; sick: boolean }
interface Side {
  hp: number; maxHp: number; shield: number; ink: number; maxInk: number;
  deck: string[]; hand: Instance[]; court: Array<Instance | null>; echoesSent: number;
}
export interface DuelResult {
  winner: "you" | "foe" | "draw"; turns: number; echoes: number;
  rotBursts: number; cardsPlayed: number;
}

const STARTER_DECK = [
  "moth-ember", "moth-tide", "squire-iron", "squire-honey", "fox-storm", "owl-moon",
  "knight-glass", "witch-thorn", "bard-honey", "cat-grave", "bolt-ember", "wall-moon",
  "feast-honey", "steal-tide", "curse-grave", "duelist-moon", "serpent-glass", "gamble-storm",
];

/** One full AI-vs-AI duel under the exact Echo Law + Rot rules of the game. */
export function simulateDuel(seed: number, rival: Rival): DuelResult {
  const rand = rng(seed);
  const ri = (n: number) => Math.floor(rand() * n);
  const shuffle = <T,>(a: T[]): T[] => {
    for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const rivalDeck = (): string[] => {
    const pool = ALL_CARDS.filter((c) => c.cost <= rival.chapter + 4);
    const deck: string[] = [];
    while (deck.length < 18) {
      const c = rand() < 0.45
        ? pool.filter((x) => x.house === rival.houseBias)[ri(pool.filter((x) => x.house === rival.houseBias).length)]
        : pool[ri(pool.length)];
      if (deck.filter((x) => x === c.uid).length < 2) deck.push(c.uid);
    }
    return deck;
  };
  const mk = (raw: string): Instance => {
    // Echoes are marked in-deck and return with interest: +1 attack.
    const isEcho = raw.startsWith("echo:");
    const base = CARD_BY_UID.get(isEcho ? raw.slice(5) : raw)!;
    return { ...base, atk: base.atk + (isEcho && base.kind === "creature" ? 1 : 0), rotPips: 0, curHp: base.hp, sick: true };
  };
  const you: Side = { hp: 30, maxHp: 30, shield: 0, ink: 3, maxInk: 3, deck: shuffle([...STARTER_DECK]), hand: [], court: [null, null, null, null], echoesSent: 0 };
  const foe: Side = { hp: rival.hp, maxHp: rival.hp, shield: 0, ink: 3, maxInk: 3, deck: shuffle(rivalDeck()), hand: [], court: [null, null, null, null], echoesSent: 0 };
  let rotBursts = 0, cardsPlayed = 0, moon = ri(MOONS.length);
  const draw = (s: Side) => { if (!s.deck.length) { s.hp -= 1; return; } s.hand.push(mk(s.deck.pop()!)); };
  const hurt = (s: Side, n: number) => { const b = Math.min(s.shield, n); s.shield -= b; s.hp -= n - b; };
  // THE ECHO LAW: a played spell / fallen creature copies into the other deck.
  const sendEcho = (from: Side, to: Side, card: Card) => {
    to.deck.splice(ri(to.deck.length + 1), 0, "echo:" + card.uid); from.echoesSent++;
  };
  const kill = (side: Side, other: Side, slot: number) => {
    const c = side.court[slot]; if (!c) return;
    side.court[slot] = null; sendEcho(side, other, c);
  };
  const gift = (side: Side, other: Side, card: Card) => {
    if (card.extra === "draw") draw(side);
    else if (card.extra === "shield") side.shield += 3;
    else if (card.extra === "heal") side.hp = Math.min(side.maxHp, side.hp + 2);
    else if (card.extra === "zap") {
      const t = other.court.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
      if (t.length) { const i = t[ri(t.length)]; other.court[i]!.curHp -= 1; if (other.court[i]!.curHp <= 0) kill(other, side, i); }
      else hurt(other, 1);
    }
  };
  const play = (side: Side, other: Side, idx: number, slot: number): boolean => {
    const card = side.hand[idx];
    if (!card || card.cost > side.ink) return false;
    if (card.kind === "creature" && (slot < 0 || side.court[slot])) return false;
    side.ink -= card.cost; side.hand.splice(idx, 1); cardsPlayed++;
    const moonBonus = MOONS[moon].house === card.house ? 1 : 0;
    if (card.kind === "creature") {
      side.court[slot] = { ...card, atk: card.atk + moonBonus, curHp: card.hp + moonBonus, sick: true, rotPips: 0 };
    } else {
      let dmg = card.dmg + moonBonus;
      if (card.gamble) dmg = 1 + ri(6);
      if (dmg > 0) hurt(other, dmg);
      if (card.heal) side.hp = Math.min(side.maxHp, side.hp + card.heal);
      if (card.shield) side.shield += card.shield;
      for (let i = 0; i < card.draw; i++) draw(side);
      if (card.rot) other.hand.forEach((c) => { c.rotPips += card.rot; });
      if (card.dmgAll) {
        other.court.forEach((c) => { if (c) c.curHp -= card.dmgAll; });
        other.court.forEach((c, i) => { if (c && c.curHp <= 0) kill(other, side, i); });
      }
      if (card.swap) [side.shield, other.shield] = [other.shield, side.shield];
      if (card.echoStorm) {
        for (let i = 0; i < card.echoStorm; i++)
          if (side.deck.length) sendEcho(side, other, CARD_BY_UID.get(side.deck[ri(side.deck.length)].replace("echo:", ""))!);
        draw(side); draw(side);
      }
      sendEcho(side, other, card);
    }
    gift(side, other, card);
    return true;
  };
  const aiPlay = (side: Side, other: Side) => {
    for (let guard = 0; guard < 8; guard++) {
      const playable = side.hand.map((c, i) => [c, i] as const)
        .filter(([c]) => c.cost <= side.ink)
        .sort((a, b) => (b[0].cost + b[0].rotPips * 2) - (a[0].cost + a[0].rotPips * 2));
      if (!playable.length) return;
      const [card, idx] = playable[0];
      if (card.kind === "creature") {
        const empty = side.court.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
        if (!empty.length) {
          const spell = playable.find(([c]) => c.kind === "spell");
          if (!spell || !play(side, other, spell[1], -1)) return;
          continue;
        }
        const slot = empty.sort((a, b) =>
          (other.court[a] ? other.court[a]!.curHp : -9) - (other.court[b] ? other.court[b]!.curHp : -9))[0];
        if (!play(side, other, idx, slot)) return;
      } else if (!play(side, other, idx, -1)) return;
    }
  };
  const strike = (side: Side, other: Side) => {
    for (let i = 0; i < 4; i++) {
      const c = side.court[i];
      if (!c || c.sick) continue;
      const def = other.court[i];
      if (def) {
        def.curHp -= c.atk; c.curHp -= def.atk;
        if (def.extra === "thorns") c.curHp -= 1;
        if (def.curHp <= 0) kill(other, side, i);
        if (c.curHp <= 0 && side.court[i] === c) kill(side, other, i);
      } else hurt(other, c.atk);
      if (you.hp <= 0 || foe.hp <= 0) return;
    }
  };
  const rot = (side: Side) => {
    const bursting = side.hand.filter((c) => { c.rotPips += 1; return c.rotPips >= 3; });
    for (const c of bursting) { side.hand.splice(side.hand.indexOf(c), 1); rotBursts++; hurt(side, 2); }
  };
  const startTurn = (side: Side, turn: number) => {
    if (turn > 1) side.maxInk = Math.min(8, side.maxInk + 1);
    side.ink = side.maxInk;
    side.court.forEach((c) => { if (c) c.sick = false; });
    draw(side);
  };
  for (let i = 0; i < 5; i++) { draw(you); draw(foe); }
  let turn = 1;
  for (; turn <= 60; turn++) {
    aiPlay(you, foe); strike(you, foe);
    if (foe.hp <= 0 || you.hp <= 0) break;
    rot(you);
    startTurn(foe, turn);
    aiPlay(foe, you); strike(foe, you);
    if (foe.hp <= 0 || you.hp <= 0) break;
    rot(foe);
    moon = (moon + 1) % MOONS.length;
    startTurn(you, turn + 1);
  }
  return {
    winner: foe.hp <= 0 && you.hp > 0 ? "you" : you.hp <= 0 && foe.hp > 0 ? "foe" : "draw",
    turns: Math.min(turn, 60), echoes: you.echoesSent + foe.echoesSent,
    rotBursts, cardsPlayed,
  };
}

export interface BalanceReport {
  duels: number; youWins: number; foeWins: number; draws: number;
  avgTurns: number; avgEchoes: number; avgRotBursts: number; avgCardsPlayed: number;
}
/** 720 duels: every one of the 36 rivals, 20 seeded rematches each. */
export function balanceReport(): BalanceReport {
  let youWins = 0, foeWins = 0, draws = 0, turns = 0, echoes = 0, bursts = 0, played = 0, duels = 0;
  for (const rival of RIVALS) {
    for (let k = 0; k < 20; k++) {
      const r = simulateDuel(20261218 + rival.index * 1000 + k, rival);
      duels++; turns += r.turns; echoes += r.echoes; bursts += r.rotBursts; played += r.cardsPlayed;
      if (r.winner === "you") youWins++; else if (r.winner === "foe") foeWins++; else draws++;
    }
  }
  const avg = (n: number) => Math.round((n / duels) * 100) / 100;
  return { duels, youWins, foeWins, draws, avgTurns: avg(turns), avgEchoes: avg(echoes), avgRotBursts: avg(bursts), avgCardsPlayed: avg(played) };
}

// ---------------------------------------------------------------- hand-in
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

export function handIn(outDir: string): string {
  const here = dirname(fileURLToPath(import.meta.url));
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, "game"), join(outDir, "game"), { recursive: true });
  mkdirSync(join(outDir, "screenshots"), { recursive: true });
  if (existsSync(join(here, "screenshots")))
    cpSync(join(here, "screenshots"), join(outDir, "screenshots"), { recursive: true });
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, "dossier.json"), dossier);
  return dossier;
}

function main(): void {
  const report = balanceReport();
  console.log("ECHO COURT — 216 cards that arm your enemy");
  console.log(`scale: ${SCALE.cards} cards (${SCALE.creatures} creatures + ${SCALE.spells} spells) = ` +
    `${SCALE.archetypes} archetypes x ${SCALE.houses} houses; ${SCALE.rivals} rivals in ${SCALE.chapters} chapters; ` +
    `${SCALE.traits} traits; ${SCALE.blessings} blessings; ${SCALE.moons} moon phases`);
  console.log(`balance: ${report.duels} seeded AI-vs-AI duels — starter deck wins ${report.youWins}, ` +
    `rivals win ${report.foeWins}, draws ${report.draws}; avg ${report.avgTurns} turns, ` +
    `${report.avgEchoes} echoes armed, ${report.avgRotBursts} rot bursts, ${report.avgCardsPlayed} cards played per duel`);
  const here = dirname(fileURLToPath(import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? (existsSync("/output") ? "/output" : join(here, "out"));
  const dossier = handIn(out);
  console.log(`dossier: ${Buffer.byteLength(dossier)} bytes written to ${join(out, "dossier.json")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
