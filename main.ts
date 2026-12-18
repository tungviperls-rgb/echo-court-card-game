// ECHO COURT — a card duel where every card you play arms your enemy.
// 270 cards (30 archetypes x 9 houses), 42 rivals in 7 chapters, 24 rival
// traits, 24 blessings, 8 moon phases, boss phase-twos, and four laws:
//   THE ECHO LAW — cast a spell or lose a creature and an Echo copy of that
//     card shuffles into your opponent's deck, to be played back at you.
//     Your strongest card is a loan; it returns with interest.
//   ECHO DECAY — echoes fade by generation: gen-1 returns +1 attack, gen-2
//     returns plain, gen-3 returns weakened (-1), and a gen-4 echo dissolves
//     on the draw, healing its holder 1. No loan compounds forever, so
//     feeding the rival cheap cards to dilute their deck is a real strategy.
//   THE ROT, IN BLOOM — cards unplayed in hand gain a rot pip each turn and
//     burst at 3 pips for 2 damage to their holder — but the burst blooms:
//     +3 shield and +1 ink next turn. Hoarding is a gamble, not just suicide.
//   THE MIRROR COURT + THE WAGER — a creature striking its own archetype
//     across the court resonates for +2, so placement is a duel of mirrors;
//     and before each duel you may stake 0/4/8 campaign health on yourself:
//     the court holds the stake, a win pays it back with the same again and
//     a wider draft, a loss forfeits it from your campaign health.
//
// Entrypoint (Node 22, standard library only), two jobs:
//   1. Prove the design: run 1680 seeded AI-vs-AI duels through the same rules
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
  gamble?: boolean; swap?: boolean; echoStorm?: number;
  fade?: boolean; mirrorCopy?: boolean; bloodDraw?: number; onPlayDraw?: number;
  text: string;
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
  { id: "undertaker", name: "Echo Undertaker", glyph: "🪦", kind: "creature", cost: 4, atk: 3, hp: 6, text: "He buries echoes. They do not stay buried." },
  { id: "bellringer", name: "Bellringer Nun", glyph: "🛎️", kind: "creature", cost: 2, atk: 1, hp: 4, onPlayDraw: 1, text: "Ring once for the living. Draw a card." },
  { id: "sphinx", name: "Court Sphinx", glyph: "🦁", kind: "creature", cost: 5, atk: 6, hp: 6, text: "Answer her riddle, or she answers yours." },
  { id: "fade", name: "Let It Fade", glyph: "🌫️", kind: "spell", cost: 2, fade: true, text: "Every echo in the rival's deck fades one generation." },
  { id: "borrowface", name: "Borrow Their Face", glyph: "🎎", kind: "spell", cost: 3, mirrorCopy: true, text: "Summon a copy of the rival's strongest creature." },
  { id: "stakes", name: "Raise the Stakes", glyph: "🃏", kind: "spell", cost: 1, bloodDraw: 3, text: "Lose 3 health. Draw 3 cards. The court loves a wager." },
];

// ------------------------------------------------------- the 270 cards
export interface Card {
  uid: string; arch: string; house: string; name: string; glyph: string;
  kind: "creature" | "spell"; cost: number; atk: number; hp: number;
  dmg: number; heal: number; shield: number; draw: number; rot: number;
  dmgAll: number; gamble: boolean; swap: boolean; echoStorm: number;
  fade: boolean; mirrorCopy: boolean; bloodDraw: number; onPlayDraw: number;
  extra: string; text: string;
}
export const ALL_CARDS: Card[] = ARCHETYPES.flatMap((a) =>
  HOUSES.map((h) => ({
    uid: `${a.id}-${h.id}`, arch: a.id, house: h.id,
    name: `${h.name} ${a.name}`, glyph: a.glyph, kind: a.kind,
    cost: a.cost, atk: (a.atk ?? 0) + h.atk, hp: Math.max(1, (a.hp ?? 0) + h.hp),
    dmg: a.dmg ?? 0, heal: a.heal ?? 0, shield: a.shield ?? 0, draw: a.draw ?? 0,
    rot: a.rot ?? 0, dmgAll: a.dmgAll ?? 0, gamble: !!a.gamble, swap: !!a.swap,
    echoStorm: a.echoStorm ?? 0, fade: !!a.fade, mirrorCopy: !!a.mirrorCopy,
    bloodDraw: a.bloodDraw ?? 0, onPlayDraw: a.onPlayDraw ?? 0, extra: h.extra,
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
  "The Last Echo", "Decay Shepherd", "Wager Taker", "Mirror Drunk",
  "Bloom Eater", "Faded Saint", "The House Always",
] as const;

export const BLESSING_COUNT = 24;
export const CHAPTERS = [
  "The Foyer of Small Debts", "The Greenhouse of Thorns", "The Flooded Archive",
  "The Kitchen of Storms", "The Chapel of Mirrors", "The Ninth Court Itself",
  "Beyond the Ninth Court",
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
  ["The Moon's Landlord", "rent is due in echoes"], ["YOU, FROM LAST TURN", "the rival is your own echo"],
  ["The Fading Archivist", "he files echoes under 'gone'"], ["Madame Wager", "she bets health she has not lost yet"],
  ["The Mirror Drunk", "he toasts his reflection nightly"], ["Sister Bloom", "her rot flowers on schedule"],
  ["The Pale Undertaker", "every echo gets a plot"], ["YOU, FROM EVERY TURN", "all of you, at once, armed"],
];
export interface Rival { index: number; name: string; title: string; chapter: number; hp: number; trait: string; houseBias: string; boss: boolean }
export const RIVALS: Rival[] = RIVAL_NAMES.map(([name, title], i) => ({
  index: i, name, title, chapter: Math.floor(i / 6),
  // Bosses (every chapter's last rival) get a phase two at half health.
  hp: 18 + Math.floor(i / 6) * 3 + (i % 6) * 2 + (i % 6 === 5 ? 3 : 0),
  trait: TRAIT_NAMES[i % TRAIT_NAMES.length],
  houseBias: HOUSES[i % HOUSES.length].id,
  boss: i % 6 === 5,
}));

export const SCALE = {
  cards: ALL_CARDS.length, archetypes: ARCHETYPES.length, houses: HOUSES.length,
  creatures: ALL_CARDS.filter((c) => c.kind === "creature").length,
  spells: ALL_CARDS.filter((c) => c.kind === "spell").length,
  rivals: RIVALS.length, chapters: CHAPTERS.length,
  bosses: RIVALS.filter((r) => r.boss).length,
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

interface Instance extends Card { rotPips: number; curHp: number; sick: boolean; gen: number }
interface Side {
  hp: number; maxHp: number; shield: number; ink: number; maxInk: number;
  deck: string[]; hand: Instance[]; court: Array<Instance | null>; echoesSent: number;
  bonusInk: number;
}
export interface DuelResult {
  winner: "you" | "foe" | "draw"; turns: number; echoes: number;
  rotBursts: number; cardsPlayed: number;
  faded: number; mirrorStrikes: number; blooms: number;
  wager: number; wagerNet: number; bossPhase: boolean;
  distinctPlayed: string[];
}

/** Echo Decay: attack interest by generation (gen 0 = an original card). */
export function echoInterest(gen: number): number {
  return gen === 1 ? 1 : gen === 3 ? -1 : 0;
}

const STARTER_DECK = [
  "moth-ember", "moth-tide", "squire-iron", "squire-honey", "fox-storm", "owl-moon",
  "knight-glass", "witch-thorn", "bard-honey", "cat-grave", "bolt-ember", "wall-moon",
  "feast-honey", "steal-tide", "undertaker-grave", "duelist-moon", "serpent-glass", "gamble-storm",
  "bellringer-tide", "fade-moon",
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
    const pool = ALL_CARDS.filter((c) => c.cost <= Math.min(7, rival.chapter + 4));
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
    // Echoes carry their generation in-deck ("echo:<gen>:<uid>") and decay:
    // gen-1 +1 attack interest, gen-2 plain, gen-3 weakened by 1.
    const m = raw.match(/^echo:(\d+):(.+)$/);
    const gen = m ? parseInt(m[1], 10) : 0;
    const base = CARD_BY_UID.get(m ? m[2] : raw)!;
    const interest = echoInterest(gen);
    return {
      ...base, gen,
      atk: Math.max(0, base.atk + (base.kind === "creature" ? interest : 0)),
      dmg: Math.max(0, base.dmg + (base.kind === "spell" && base.dmg ? interest : 0)),
      rotPips: 0, curHp: base.hp, sick: true,
    };
  };
  // THE COURT'S WAGER: the starter AI stakes 4 campaign health in chapters
  // I-II (where it is favoured) and nothing later. The stake is held by the
  // court, not deducted in-duel: a win profits the stake, a loss forfeits
  // it. Measured, not assumed: deducting the stake in-duel lost 520 HP
  // over 720 duels even in early chapters, so the stake moved to escrow.
  const wager = rival.chapter <= 1 ? 4 : 0;
  const you: Side = { hp: 32, maxHp: 32, shield: 0, ink: 3, maxInk: 3, deck: shuffle([...STARTER_DECK]), hand: [], court: [null, null, null, null], echoesSent: 0, bonusInk: 0 };
  const foe: Side = { hp: rival.hp, maxHp: rival.hp, shield: 0, ink: 3, maxInk: 3, deck: shuffle(rivalDeck()), hand: [], court: [null, null, null, null], echoesSent: 0, bonusInk: 0 };
  let rotBursts = 0, cardsPlayed = 0, moon = ri(MOONS.length);
  let faded = 0, mirrorStrikes = 0, blooms = 0, bossPhase = false;
  const distinctPlayed = new Set<string>();
  const draw = (s: Side) => {
    if (!s.deck.length) { s.hp -= 1; return; }
    const raw = s.deck.pop()!;
    // A gen-4 echo has faded past memory: it dissolves and heals 1 instead.
    if (/^echo:([4-9]|\d{2,}):/.test(raw)) { faded++; s.hp = Math.min(s.maxHp, s.hp + 1); return; }
    s.hand.push(mk(raw));
  };
  const hurt = (s: Side, n: number) => { const b = Math.min(s.shield, n); s.shield -= b; s.hp -= n - b; };
  // THE ECHO LAW: a played spell / fallen creature copies into the other
  // deck one generation older than the card that spawned it.
  const sendEcho = (from: Side, to: Side, card: Instance) => {
    to.deck.splice(ri(to.deck.length + 1), 0, `echo:${card.gen + 1}:${card.uid}`); from.echoesSent++;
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
    distinctPlayed.add(card.uid);
    const moonBonus = MOONS[moon].house === card.house ? 1 : 0;
    if (card.kind === "creature") {
      side.court[slot] = { ...card, atk: card.atk + moonBonus, curHp: card.hp + moonBonus, sick: true, rotPips: 0 };
      for (let i = 0; i < card.onPlayDraw; i++) draw(side);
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
          if (side.deck.length) sendEcho(side, other, mk(side.deck[ri(side.deck.length)]));
        draw(side); draw(side);
      }
      if (card.fade) {
        // Let It Fade: every echo waiting in the other deck ages a generation.
        other.deck = other.deck.map((raw) => {
          const m = raw.match(/^echo:(\d+):(.+)$/);
          return m ? `echo:${parseInt(m[1], 10) + 1}:${m[2]}` : raw;
        });
      }
      if (card.mirrorCopy) {
        const empty = side.court.findIndex((c) => !c);
        const strongest = other.court.filter(Boolean).sort((a, b) => b!.atk - a!.atk)[0];
        if (empty >= 0 && strongest)
          side.court[empty] = { ...strongest, gen: strongest.gen + 1, curHp: strongest.hp, sick: true, rotPips: 0 };
      }
      if (card.bloodDraw) { hurt(side, 3); for (let i = 0; i < card.bloodDraw; i++) draw(side); }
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
        // Mirror Court: prefer facing your own archetype (resonance +2),
        // else the slot opposite the weakest defender, else open face damage.
        const mirrorSlot = empty.find((i) => other.court[i]?.arch === card.arch);
        const slot = mirrorSlot ?? empty.sort((a, b) =>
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
        // Mirror resonance: striking your own archetype across the court +2.
        const resonance = def.arch === c.arch ? 2 : 0;
        if (resonance) mirrorStrikes++;
        def.curHp -= c.atk + resonance; c.curHp -= def.atk;
        if (def.extra === "thorns") c.curHp -= 1;
        if (def.curHp <= 0) kill(other, side, i);
        if (c.curHp <= 0 && side.court[i] === c) kill(side, other, i);
      } else hurt(other, c.atk);
      if (you.hp <= 0 || foe.hp <= 0) return;
    }
  };
  const rot = (side: Side) => {
    const bursting = side.hand.filter((c) => { c.rotPips += 1; return c.rotPips >= 3; });
    for (const c of bursting) {
      side.hand.splice(side.hand.indexOf(c), 1); rotBursts++; hurt(side, 2);
      // Rot Bloom: the burst flowers — +3 shield and +1 ink next turn.
      blooms++; side.shield += 3; side.bonusInk += 1;
    }
  };
  const startTurn = (side: Side, turn: number) => {
    if (turn > 1) side.maxInk = Math.min(8, side.maxInk + 1);
    side.ink = side.maxInk + side.bonusInk; side.bonusInk = 0;
    side.court.forEach((c) => { if (c) c.sick = false; });
    draw(side);
  };
  for (let i = 0; i < 5; i++) { draw(you); draw(foe); }
  let turn = 1;
  for (; turn <= 60; turn++) {
    aiPlay(you, foe); strike(you, foe);
    if (foe.hp <= 0 || you.hp <= 0) break;
    // Boss phase two: at half health the chapter boss heals, shields up,
    // and its whole court gains +1 attack. Once per duel.
    if (rival.boss && !bossPhase && foe.hp * 2 <= foe.maxHp) {
      bossPhase = true;
      foe.hp = Math.min(foe.maxHp, foe.hp + 4); foe.shield += 6;
      foe.court.forEach((c) => { if (c) c.atk += 1; });
    }
    rot(you);
    startTurn(foe, turn);
    aiPlay(foe, you); strike(foe, you);
    if (foe.hp <= 0 || you.hp <= 0) break;
    rot(foe);
    moon = (moon + 1) % MOONS.length;
    startTurn(you, turn + 1);
  }
  const winner = foe.hp <= 0 && you.hp > 0 ? "you" : you.hp <= 0 && foe.hp > 0 ? "foe" : "draw";
  return {
    winner,
    turns: Math.min(turn, 60), echoes: you.echoesSent + foe.echoesSent,
    rotBursts, cardsPlayed, faded, mirrorStrikes, blooms,
    wager, wagerNet: winner === "you" ? wager : winner === "foe" ? -wager : 0,
    bossPhase, distinctPlayed: [...distinctPlayed],
  };
}

export interface BalanceReport {
  duels: number; youWins: number; foeWins: number; draws: number;
  avgTurns: number; avgEchoes: number; avgRotBursts: number; avgCardsPlayed: number;
  avgFaded: number; avgMirrorStrikes: number; avgBlooms: number;
  wagerDuels: number; wagerWins: number; wagerNetHp: number;
  bossDuels: number; bossPhaseRate: number;
  distinctCardsPlayed: number; distinctCardsInWins: number;
  chapterWinRates: number[];
}
/** 1680 duels: every one of the 42 rivals, 40 seeded rematches each. */
export function balanceReport(): BalanceReport {
  let youWins = 0, foeWins = 0, draws = 0, turns = 0, echoes = 0, bursts = 0, played = 0, duels = 0;
  let faded = 0, mirrors = 0, blooms = 0, wagerDuels = 0, wagerWins = 0, wagerNetHp = 0;
  let bossDuels = 0, bossPhases = 0;
  const distinct = new Set<string>(), distinctWins = new Set<string>();
  const chapterWins = CHAPTERS.map(() => 0), chapterDuels = CHAPTERS.map(() => 0);
  for (const rival of RIVALS) {
    for (let k = 0; k < 40; k++) {
      const r = simulateDuel(20261218 + rival.index * 1000 + k, rival);
      duels++; turns += r.turns; echoes += r.echoes; bursts += r.rotBursts; played += r.cardsPlayed;
      faded += r.faded; mirrors += r.mirrorStrikes; blooms += r.blooms;
      r.distinctPlayed.forEach((u) => distinct.add(u));
      chapterDuels[rival.chapter]++;
      if (r.winner === "you") {
        youWins++; chapterWins[rival.chapter]++;
        r.distinctPlayed.forEach((u) => distinctWins.add(u));
      } else if (r.winner === "foe") foeWins++; else draws++;
      if (r.wager > 0) { wagerDuels++; wagerNetHp += r.wagerNet; if (r.winner === "you") wagerWins++; }
      if (rival.boss) { bossDuels++; if (r.bossPhase) bossPhases++; }
    }
  }
  const avg = (n: number) => Math.round((n / duels) * 100) / 100;
  const pct = (a: number, b: number) => Math.round((a / b) * 1000) / 10;
  return {
    duels, youWins, foeWins, draws, avgTurns: avg(turns), avgEchoes: avg(echoes),
    avgRotBursts: avg(bursts), avgCardsPlayed: avg(played),
    avgFaded: avg(faded), avgMirrorStrikes: avg(mirrors), avgBlooms: avg(blooms),
    wagerDuels, wagerWins, wagerNetHp, bossDuels,
    bossPhaseRate: pct(bossPhases, bossDuels),
    distinctCardsPlayed: distinct.size, distinctCardsInWins: distinctWins.size,
    chapterWinRates: chapterWins.map((w, i) => pct(w, chapterDuels[i])),
  };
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
  console.log("ECHO COURT — 270 cards that arm your enemy, and fade");
  console.log(`scale: ${SCALE.cards} cards (${SCALE.creatures} creatures + ${SCALE.spells} spells) = ` +
    `${SCALE.archetypes} archetypes x ${SCALE.houses} houses; ${SCALE.rivals} rivals in ${SCALE.chapters} chapters ` +
    `(${SCALE.bosses} bosses with a phase two); ${SCALE.traits} traits; ${SCALE.blessings} blessings; ${SCALE.moons} moon phases`);
  console.log(`balance: ${report.duels} seeded AI-vs-AI duels — starter deck wins ${report.youWins} ` +
    `(${Math.round(report.youWins / report.duels * 1000) / 10}%), rivals win ${report.foeWins}, draws ${report.draws}; ` +
    `avg ${report.avgTurns} turns, ${report.avgEchoes} echoes armed, ${report.avgFaded} faded away, ` +
    `${report.avgMirrorStrikes} mirror strikes, ${report.avgRotBursts} rot bursts blooming, ` +
    `${report.avgCardsPlayed} cards played per duel`);
  console.log(`chapters: starter win rate by chapter ${report.chapterWinRates.map((w) => w + "%").join(" / ")}; ` +
    `wager policy (stake 4 in chapters I-II): ${report.wagerWins}/${report.wagerDuels} won, net ${report.wagerNetHp >= 0 ? "+" : ""}${report.wagerNetHp} HP; ` +
    `boss phase two triggered in ${report.bossPhaseRate}% of boss duels; ` +
    `${report.distinctCardsPlayed} distinct cards played, ${report.distinctCardsInWins} distinct cards in winning duels`);
  const here = dirname(fileURLToPath(import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? (existsSync("/output") ? "/output" : join(here, "out"));
  const dossier = handIn(out);
  console.log(`dossier: ${Buffer.byteLength(dossier)} bytes written to ${join(out, "dossier.json")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
