// ECHO COURT — a card duel where every card you play arms your enemy.
// 486 cards (54 archetypes x 9 houses), 66 rivals in 11 chapters, 48 rival
// traits, 48 blessings, 8 moon phases, boss phase-twos, 3 difficulties,
// and sixteen laws:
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
//   HOUSE CHORDS — play a second card of the same house in one turn and it
//     sounds a Chord: +1 power and +1 shield. A third of that house is a
//     Grand Chord: it also draws a card. Sequencing your hand is a weapon.
//   THE RECALL BELL — once per duel, ring it to call your strongest echo
//     back out of the rival's deck into your hand, one generation older.
//     Ring early for a small loan, or wait and reclaim a monster.
//   THE COURT TAX — from turn 11 the court taxes both duelists every round
//     (1, then 2, then 3... damage, shield first). No duel stalls forever;
//     a turtle court is a court that pays rent in blood.
//   COURT FORMATION — a creature strikes harder with allies beside it:
//     +1 attack per living neighbour in an adjacent slot (max +2). Where
//     you stand is now a weapon, not just whom you face.
//   HAUNTED SLOTS — a fallen creature leaves a ghost in its slot (cap 3).
//     The next creature summoned there inherits +1/+1 per ghost, consuming
//     them: death is terrain, and a cheap sacrifice can furnish a throne.
//   THE SEALED CARD — once per duel, seal a card in your hand under court
//     wax: it stops rotting and gains +2 power when finally played — but
//     its echo returns fresh at gen-1, interest and all. Patience, priced.
//   COURT FAVOR — the court applauds theatre: mirror strikes, grand
//     chords, sealed plays and veil reveals each earn 1 Favor
//     (cap 6). Spend 4 Favor on the Court's Applause: draw 2, heal 3.
//     Showmanship is a resource; spend it before the tax spends you.
//   THE VEIL — once per duel, draw a veil over one of your creatures:
//     the next strike into its slot is swallowed whole (no damage either
//     way) and the veil drops, revealing it at +2 attack. A veiled
//     creature still strikes on your turn — it is a trap, not a hiding
//     place, and area damage and zaps slide off the cloth.
//   THE INTERMISSION — at the start of turn 5 the court adjourns: both
//     duelists draft 1 of 3 offered cards straight into hand. A duel
//     that was decided by the opening draw gets a second act — and the
//     card you draft will echo like any other loan.
//   THE SPOTLIGHT — one slot of the court is lit, and the light moves one
//     slot right every round. A creature striking from the spotlight hits
//     for +2 attack: the court is a stage, and timing a summon so your
//     best creature is lit on the turn it swings is a plan, not luck.
//     Move the Spotlight drags the light where you need it.
//   COURT LOYALTY — a creature that stands through three of its owner's
//     turns is promoted Veteran: +2 attack, +2 health, 1 Favor and the
//     Veteran's Guard (+1 shield for its owner — the court shields its
//     loyal), once. Old Stagehands are loyal after a single turn. Keeping
//     a small creature alive is now an investment the rival must answer,
//     and a court that endures is a court that armours itself.
//   THE GLASS LEDGER — once per duel, sign the ledger and borrow 3 ink
//     this turn; next turn the court collects 2 ink of debt before you
//     play. Tempo now, poverty later — and the ledger is glass: your
//     rival sees exactly what you owe. A Glass Ledger Clerk readies a
//     second signature.
//
// Entrypoint (Node 22, standard library only), two jobs:
//   1. Prove the design: run seeded AI-vs-AI duels through the same rules
//      the browser game uses and print the balance report (deterministic):
//      a main ladder over all 66 rivals plus a 3-difficulty sweep.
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
  onPlayPurge?: boolean; onPlayStealShield?: number; secondVerse?: boolean;
  recallSpell?: boolean; encore?: boolean; shieldTax?: number;
  banner?: boolean; deathHaunt?: number; refreshSeal?: boolean;
  formationBuff?: boolean; ghostEvict?: boolean; rotateCourt?: boolean;
  onPlayFavor?: number; onPlayVeil?: boolean;
  favorGain?: number; veilSpell?: boolean; curtainCall?: boolean;
  spotlightDiva?: boolean; loyal?: boolean; refreshLedger?: boolean;
  spotlightShift?: boolean; ledgerSpell?: boolean; finalBow?: boolean;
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
  // --- the Second Verse set: chords, recall and tax made into cards ---
  { id: "vaultkeeper", name: "Vault Keeper", glyph: "🗝️", kind: "creature", cost: 3, atk: 2, hp: 6, onPlayPurge: true, text: "When summoned, shred the oldest echo waiting in the rival's deck." },
  { id: "debtcollector", name: "Debt Collector", glyph: "🧾", kind: "creature", cost: 3, atk: 4, hp: 3, onPlayStealShield: 3, text: "When summoned, steal up to 3 of the rival's shield. Receipts kept." },
  { id: "choir", name: "Choir of the Second Verse", glyph: "🎼", kind: "creature", cost: 4, atk: 3, hp: 5, secondVerse: true, text: "If it is not your first card this turn, your whole court gains +1 attack." },
  { id: "recallbell", name: "Ring the Recall Bell", glyph: "🔔", kind: "spell", cost: 2, recallSpell: true, text: "Call your strongest echo back from the rival's deck into your hand, a generation older. Draw 1 if none waits." },
  { id: "encore", name: "Encore, Encore", glyph: "🎭", kind: "spell", cost: 3, encore: true, text: "Summon an echo copy of your strongest creature. Draw 2 if your court is empty." },
  { id: "courttax", name: "The Court Tax", glyph: "🏛️", kind: "spell", cost: 2, shieldTax: 4, text: "The rival pays up to 4 shield to you. If they have none, deal 2 damage instead." },
  // --- the Third Verse set: formation, haunting and the seal made into cards ---
  { id: "standardbearer", name: "Standard-Bearer", glyph: "🚩", kind: "creature", cost: 3, atk: 2, hp: 5, banner: true, text: "When summoned, allies beside it gain +1 attack. Hold the line, hold the court." },
  { id: "ghostlandlord", name: "Ghost Landlord", glyph: "👻", kind: "creature", cost: 4, atk: 3, hp: 5, deathHaunt: 2, text: "When it falls, it leaves 2 ghosts in its slot. Rent is due from the dead." },
  { id: "sealkeeper", name: "Seal Keeper", glyph: "🔏", kind: "creature", cost: 2, atk: 1, hp: 4, refreshSeal: true, text: "When summoned, your Seal refreshes — you may seal another card this duel." },
  { id: "phalanx", name: "Raise the Phalanx", glyph: "🛡️", kind: "spell", cost: 2, formationBuff: true, text: "Your creatures gain +1 attack, and +1 more for each with an ally beside it." },
  { id: "evict", name: "Evict the Ghosts", glyph: "🧹", kind: "spell", cost: 2, ghostEvict: true, text: "Clear the ghosts from the rival's slots. Deal 1 damage per ghost cleared; draw 1 if none haunt." },
  { id: "changeseats", name: "Change Seats", glyph: "🔄", kind: "spell", cost: 1, rotateCourt: true, text: "Rotate your court one slot left — new neighbours, new mirrors. Draw 1." },
  // --- the Fourth Verse set: favor, the veil and the intermission as cards ---
  { id: "courtfavourite", name: "Court Favourite", glyph: "🌟", kind: "creature", cost: 3, atk: 2, hp: 5, onPlayFavor: 2, text: "When summoned, gain 2 Court Favor. The court adores an entrance." },
  { id: "veilweaver", name: "Veilweaver", glyph: "🧕", kind: "creature", cost: 3, atk: 2, hp: 4, onPlayVeil: true, text: "When summoned, veil your strongest other creature. Fresh cloth, old trap." },
  { id: "intermissionhost", name: "Intermission Host", glyph: "🎩", kind: "creature", cost: 4, atk: 3, hp: 5, onPlayDraw: 1, onPlayFavor: 1, text: "When summoned, draw a card and gain 1 Court Favor. Drinks are served; so are echoes." },
  { id: "ovation", name: "Standing Ovation", glyph: "👏", kind: "spell", cost: 2, shield: 4, favorGain: 2, text: "Gain 4 shield and 2 Court Favor. The court rises; so does your meter." },
  { id: "drawveil", name: "Draw the Veil", glyph: "🎐", kind: "spell", cost: 1, veilSpell: true, text: "Veil your strongest creature: the next strike into its slot is swallowed, and it is revealed at +2 attack. Draw 1 if none stands." },
  { id: "curtaincall", name: "Curtain Call", glyph: "🎬", kind: "spell", cost: 3, curtainCall: true, text: "Draw 3 cards and gain 1 Court Favor — but every other card in your hand gains 1 rot. The show must go on, quickly." },
  // --- the Fifth Verse set: spotlight, loyalty and the ledger as cards ---
  { id: "spotlightdiva", name: "Spotlight Diva", glyph: "💃", kind: "creature", cost: 3, atk: 3, hp: 4, spotlightDiva: true, text: "If summoned into the Spotlight, she arrives +2/+2 and gains 1 Court Favor. She does not share the light." },
  { id: "oldstagehand", name: "Old Stagehand", glyph: "🧰", kind: "creature", cost: 2, atk: 2, hp: 5, loyal: true, text: "Loyal: promoted Veteran after standing just 1 turn instead of 3. He has held this court up for years." },
  { id: "ledgerclerk", name: "Glass Ledger Clerk", glyph: "🧮", kind: "creature", cost: 3, atk: 2, hp: 5, refreshLedger: true, text: "When summoned, your Glass Ledger refreshes — you may borrow ink again this duel. Every debt, itemised." },
  { id: "movespotlight", name: "Move the Spotlight", glyph: "🔦", kind: "spell", cost: 1, spotlightShift: true, text: "Drag the Spotlight one slot right, onto the creature you want lit. Draw 1. The light obeys, briefly." },
  { id: "signledger", name: "Sign the Glass Ledger", glyph: "🖋️", kind: "spell", cost: 1, ledgerSpell: true, text: "Borrow 3 ink this turn. Next turn the court collects 2 ink of debt. The signature is transparent; so is the price." },
  { id: "finalbow", name: "The Final Bow", glyph: "🙇", kind: "spell", cost: 3, finalBow: true, text: "Your Veterans gain +2 attack and you gain 1 Favor per Veteran. Draw 2 if none stand. Loyalty, applauded." },
];

// ------------------------------------------------------- the 486 cards
export interface Card {
  uid: string; arch: string; house: string; name: string; glyph: string;
  kind: "creature" | "spell"; cost: number; atk: number; hp: number;
  dmg: number; heal: number; shield: number; draw: number; rot: number;
  dmgAll: number; gamble: boolean; swap: boolean; echoStorm: number;
  fade: boolean; mirrorCopy: boolean; bloodDraw: number; onPlayDraw: number;
  onPlayPurge: boolean; onPlayStealShield: number; secondVerse: boolean;
  recallSpell: boolean; encore: boolean; shieldTax: number;
  banner: boolean; deathHaunt: number; refreshSeal: boolean;
  formationBuff: boolean; ghostEvict: boolean; rotateCourt: boolean;
  onPlayFavor: number; onPlayVeil: boolean;
  favorGain: number; veilSpell: boolean; curtainCall: boolean;
  spotlightDiva: boolean; loyal: boolean; refreshLedger: boolean;
  spotlightShift: boolean; ledgerSpell: boolean; finalBow: boolean;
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
    bloodDraw: a.bloodDraw ?? 0, onPlayDraw: a.onPlayDraw ?? 0,
    onPlayPurge: !!a.onPlayPurge, onPlayStealShield: a.onPlayStealShield ?? 0,
    secondVerse: !!a.secondVerse, recallSpell: !!a.recallSpell,
    encore: !!a.encore, shieldTax: a.shieldTax ?? 0,
    banner: !!a.banner, deathHaunt: a.deathHaunt ?? 0,
    refreshSeal: !!a.refreshSeal, formationBuff: !!a.formationBuff,
    ghostEvict: !!a.ghostEvict, rotateCourt: !!a.rotateCourt,
    onPlayFavor: a.onPlayFavor ?? 0, onPlayVeil: !!a.onPlayVeil,
    favorGain: a.favorGain ?? 0,
    veilSpell: !!a.veilSpell, curtainCall: !!a.curtainCall,
    spotlightDiva: !!a.spotlightDiva, loyal: !!a.loyal,
    refreshLedger: !!a.refreshLedger, spotlightShift: !!a.spotlightShift,
    ledgerSpell: !!a.ledgerSpell, finalBow: !!a.finalBow,
    extra: h.extra,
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
  // chapter VIII traits, one per rival, each bending a Second Verse law
  "Chordbreaker", "Bell Thief", "Tax Collector", "Rot Shepherd",
  "Grand Choirmaster", "The Final Verse",
  // chapter IX traits, one per rival, each bending a Third Verse law
  "Phalanx Breaker", "Ghost Tax", "Seal Thief", "Landlord of Ghosts",
  "The Unsealed Saint", "The Third Verse",
  // chapter X traits, one per rival, each bending a Fourth Verse law
  "Favor Thief", "Veil Piercer", "No Intermission", "Applause Eater",
  "The Unveiled Saint", "The Fourth Verse",
  // chapter XI traits, one per rival, each bending a Fifth Verse law
  "Spotlight Thief", "Veteran Hunter", "Ledger Shark", "Diva's Rival",
  "The Unbowed Saint", "The Fifth Verse",
] as const;

export const BLESSINGS = [
  "Blessing of Embers", "Blessing of Tides", "Blessing of Thorns",
  "Blessing of the Moon", "Blessing of Graves", "Blessing of Glass",
  "Blessing of Honey", "Blessing of Iron", "Blessing of Storms",
  "Blessing of Ink", "Blessing of Bells", "Blessing of Mirrors",
  "Blessing of Ledgers", "Blessing of Feasts", "Blessing of Dice",
  "Blessing of Judges", "Blessing of Cats", "Blessing of the Court",
  "Blessing of Fading", "Blessing of Mirrors II", "Blessing of Blooms",
  "Blessing of Stakes", "Blessing of Undertakers", "Blessing of Sphinxes",
  "Blessing of Chords", "Blessing of the Recall", "Blessing of Vaults",
  "Blessing of Encores", "Blessing of Taxes Paid", "Blessing of the Second Verse",
  "Blessing of Formation", "Blessing of Hauntings", "Blessing of the Seal",
  "Blessing of Standards", "Blessing of Evictions", "Blessing of the Third Verse",
  "Blessing of Favor", "Blessing of Veils", "Blessing of the Intermission",
  "Blessing of Ovations", "Blessing of Curtains", "Blessing of the Fourth Verse",
  "Blessing of the Spotlight", "Blessing of Loyalty", "Blessing of the Ledger",
  "Blessing of Divas", "Blessing of Stagehands", "Blessing of the Fifth Verse",
] as const;

export const CHAPTERS = [
  "The Foyer of Small Debts", "The Greenhouse of Thorns", "The Flooded Archive",
  "The Kitchen of Storms", "The Chapel of Mirrors", "The Ninth Court Itself",
  "Beyond the Ninth Court", "The Court of the Second Verse",
  "The Court of the Third Verse", "The Court of the Fourth Verse",
  "The Court of the Fifth Verse",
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
  ["The Chordbreaker", "she hears your second verse coming"], ["The Bell Thief", "your recall bell is in his pocket"],
  ["The Tax Collector", "the court tax starts early for you"], ["Rot Shepherd Anselm", "he herds your bursting hand"],
  ["Grand Choirmaster Vale", "her chords draw the whole choir"], ["YOU, IN THE SECOND VERSE", "you, harmonising with yourself"],
  ["The Phalanx Breaker", "she counts your neighbours, then removes them"], ["Madame Ghost Tax", "rent is due on every haunting"],
  ["The Seal Thief", "your wax is in his pocket"], ["Landlord of Ghosts", "every slot here is let to the dead"],
  ["The Unsealed Saint", "her seal breaks like thunder"], ["YOU, IN THE THIRD VERSE", "you, in formation with yourself"],
  ["The Favor Thief", "your applause is in her pocket"], ["The Veil Piercer", "no cloth stops her needle"],
  ["Madame No Intermission", "the show does not pause for you"], ["The Applause Eater", "he dines on standing ovations"],
  ["The Unveiled Saint", "her reveal shakes the court"], ["YOU, IN THE FOURTH VERSE", "you, applauded by yourself"],
  ["The Spotlight Thief", "she stands where your light was going"], ["The Veteran Hunter", "old soldiers, fresh graves"],
  ["The Ledger Shark", "your debt, at his interest"], ["The Diva's Rival", "two spotlights, one stage"],
  ["The Unbowed Saint", "her veterans never kneel"], ["YOU, IN THE FIFTH VERSE", "you, lit, loyal, and in debt to yourself"],
];
export interface Rival { index: number; name: string; title: string; chapter: number; hp: number; trait: string; houseBias: string; boss: boolean }
export const RIVALS: Rival[] = RIVAL_NAMES.map(([name, title], i) => ({
  index: i, name, title, chapter: Math.floor(i / 6),
  // Bosses (every chapter's last rival) get a phase two at half health.
  // Tuned by simulation: the Fifth Verse (spotlight strikes, veteran
  // promotions, borrowed ink) raises both courts' damage output, and the
  // eleventh chapter extends the ramp instead of flattening it.
  hp: 43 + Math.floor(i / 6) * 5 + (i % 6) + (i % 6 === 5 ? 4 : 0),
  // Chapters I-VII cycle the first 24 traits; chapters VIII-XI rivals each
  // carry one of the twenty-four Second-to-Fifth Verse traits, in order.
  trait: i < 42 ? TRAIT_NAMES[i % 24] : TRAIT_NAMES[24 + (i - 42)],
  houseBias: HOUSES[i % HOUSES.length].id,
  boss: i % 6 === 5,
}));

export const SCALE = {
  cards: ALL_CARDS.length, archetypes: ARCHETYPES.length, houses: HOUSES.length,
  creatures: ALL_CARDS.filter((c) => c.kind === "creature").length,
  spells: ALL_CARDS.filter((c) => c.kind === "spell").length,
  rivals: RIVALS.length, chapters: CHAPTERS.length,
  bosses: RIVALS.filter((r) => r.boss).length,
  traits: TRAIT_NAMES.length, blessings: BLESSINGS.length, moons: MOONS.length,
} as const;

/** Three difficulties, measured by the sweep below, not just labelled. */
export type Difficulty = "story" | "court" | "ninth";
export const DIFFICULTIES: Record<Difficulty, { foeHp: number; foeShield: number; youShield: number }> = {
  story: { foeHp: -4, foeShield: 0, youShield: 4 },
  court: { foeHp: 0, foeShield: 0, youShield: 0 },
  ninth: { foeHp: 4, foeShield: 4, youShield: 0 },
};

/** The Court Tax starts after this turn (overtime anti-stall). Formation
 *  and ghosts shortened the average duel, so the tax now falls from
 *  turn 11 instead of 13 — still overtime, still escalating. */
export const TAX_START_TURN = 10;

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

interface Instance extends Card {
  rotPips: number; curHp: number; sick: boolean; gen: number;
  sealed: boolean; veiled: boolean; age: number; veteran: boolean;
}
interface Side {
  hp: number; maxHp: number; shield: number; ink: number; maxInk: number;
  deck: string[]; hand: Instance[]; court: Array<Instance | null>; echoesSent: number;
  bonusInk: number; housesThisTurn: string[]; recallUsed: boolean;
  ghosts: number[]; sealUsed: boolean; favor: number; veilUsed: boolean;
  ledgerUsed: boolean; debt: number;
}
export interface DuelResult {
  winner: "you" | "foe" | "draw"; turns: number; echoes: number;
  rotBursts: number; cardsPlayed: number;
  faded: number; mirrorStrikes: number; blooms: number;
  wager: number; wagerNet: number; bossPhase: boolean;
  chords: number; grandChords: number; recalls: number; taxed: boolean;
  formationStrikes: number; ghostsCreated: number; ghostsConsumed: number;
  seals: number; sealedPlayed: number;
  favorEarned: number; applauses: number; veils: number; veilReveals: number;
  intermissions: number;
  spotlightStrikes: number; veterans: number; borrows: number; debtPaid: number;
  distinctPlayed: string[];
}

/** Echo Decay: attack interest by generation (gen 0 = an original card). */
export function echoInterest(gen: number): number {
  return gen === 1 ? 1 : gen === 3 ? -1 : 0;
}

/** Chord level of the next card of `house`: 0 none, 1 chord, 2+ grand chord. */
export function chordLevel(housesThisTurn: string[], house: string): number {
  return housesThisTurn.filter((h) => h === house).length;
}

/** Court Formation: +1 attack per living ally in an adjacent slot (max +2). */
export function formationBonus(court: Array<unknown>, slot: number): number {
  let bonus = 0;
  if (slot > 0 && court[slot - 1]) bonus++;
  if (slot < court.length - 1 && court[slot + 1]) bonus++;
  return bonus;
}

/** Haunted Slots cap: a slot holds at most this many ghosts. */
export const GHOST_CAP = 3;
/** The Sealed Card: power gained when a sealed card is finally played. */
export const SEAL_POWER = 2;
/** Court Favor: meter cap, and the price of the Court's Applause. */
export const FAVOR_CAP = 6;
export const APPLAUSE_COST = 4;
/** The Veil: attack gained when a veiled creature is revealed by a strike. */
export const VEIL_REVEAL_ATK = 2;
/** The Intermission falls at the start of this turn. */
export const INTERMISSION_TURN = 5;
/** The Spotlight: attack gained by a creature striking from the lit slot. */
export const SPOTLIGHT_ATK = 2;
/** The Spotlight slot on a given round (before Move the Spotlight shifts). */
export function spotlightSlot(turn: number, shift = 0): number {
  return ((turn - 1 + shift) % 4 + 4) % 4;
}
/** Court Loyalty: turns a creature must stand to be promoted Veteran. */
export const VETERAN_TURNS = 3;
/** Court Loyalty promotion: +attack and +health, once per creature. */
export const VETERAN_BONUS = 2;
/** The Veteran's Guard: shield the owner gains when a creature is promoted. */
export const VETERAN_SHIELD = 1;
/** Turns an Old Stagehand (loyal) must stand to be promoted. */
export function veteranThreshold(card: { loyal: boolean }): number {
  return card.loyal ? 1 : VETERAN_TURNS;
}
/** The Glass Ledger: ink borrowed now, ink of debt collected next turn. */
export const LEDGER_BORROW = 3;
export const LEDGER_DEBT = 2;

// Built around Moon (6), Ember (3), Honey (3) and pairs elsewhere, so the
// starter deck can actually sound House Chords instead of watching the
// house-biased rival decks chord alone — and now carries a Spotlight
// Diva and Move the Spotlight for the light, an Old Stagehand for
// Loyalty, and a Glass Ledger Clerk plus Sign the Glass Ledger for debt.
const STARTER_DECK = [
  "spotlightdiva-ember", "fox-ember", "signledger-ember", "owl-moon", "ovation-moon",
  "duelist-moon", "recallbell-moon", "standardbearer-moon", "movespotlight-tide", "bellringer-tide",
  "squire-honey", "courtfavourite-honey", "oldstagehand-honey", "veilweaver-iron", "ledgerclerk-iron",
  "knight-glass", "finalbow-glass", "intermissionhost-thorn", "ghostlandlord-grave", "verdict-moon",
];

/** One full AI-vs-AI duel under the exact laws of the browser game. */
export function simulateDuel(seed: number, rival: Rival, difficulty: Difficulty = "court"): DuelResult {
  const rand = rng(seed);
  const ri = (n: number) => Math.floor(rand() * n);
  const shuffle = <T,>(a: T[]): T[] => {
    for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const rivalDeck = (): string[] => {
    const pool = ALL_CARDS.filter((c) => c.cost <= Math.min(7, rival.chapter + 4));
    const biased = pool.filter((x) => x.house === rival.houseBias);
    const deck: string[] = [];
    while (deck.length < 18) {
      const c = rand() < 0.35 ? biased[ri(biased.length)] : pool[ri(pool.length)];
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
      rotPips: 0, curHp: base.hp, sick: true, sealed: false, veiled: false,
      age: 0, veteran: false,
    };
  };
  // THE COURT'S WAGER: the starter AI stakes 4 campaign health in chapters
  // I-II (where it is favoured) and nothing later. The stake is held by the
  // court, not deducted in-duel: a win profits the stake, a loss forfeits it.
  const wager = rival.chapter <= 1 ? 4 : 0;
  const diff = DIFFICULTIES[difficulty];
  const you: Side = { hp: 38, maxHp: 38, shield: diff.youShield, ink: 3, maxInk: 3, deck: shuffle([...STARTER_DECK]), hand: [], court: [null, null, null, null], echoesSent: 0, bonusInk: 0, housesThisTurn: [], recallUsed: false, ghosts: [0, 0, 0, 0], sealUsed: false, favor: 0, veilUsed: false, ledgerUsed: false, debt: 0 };
  const foe: Side = { hp: rival.hp + diff.foeHp, maxHp: rival.hp + diff.foeHp, shield: diff.foeShield, ink: 3, maxInk: 3, deck: shuffle(rivalDeck()), hand: [], court: [null, null, null, null], echoesSent: 0, bonusInk: 0, housesThisTurn: [], recallUsed: false, ghosts: [0, 0, 0, 0], sealUsed: false, favor: 0, veilUsed: false, ledgerUsed: false, debt: 0 };
  let rotBursts = 0, cardsPlayed = 0, moon = ri(MOONS.length);
  let faded = 0, mirrorStrikes = 0, blooms = 0, bossPhase = false;
  let chords = 0, grandChords = 0, recalls = 0, taxed = false;
  let formationStrikes = 0, ghostsCreated = 0, ghostsConsumed = 0;
  let seals = 0, sealedPlayed = 0;
  let favorEarned = 0, applauses = 0, veils = 0, veilReveals = 0;
  let intermissions = 0;
  let spotlightStrikes = 0, veterans = 0, borrows = 0, debtPaid = 0;
  // THE SPOTLIGHT: the lit slot moves one step right every round;
  // Move the Spotlight adds a permanent shift on top of the rotation.
  let spotShift = 0, currentTurn = 1;
  const litSlot = () => spotlightSlot(currentTurn, spotShift);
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
  // deck one generation older than the card that spawned it. A SEALED card
  // is the exception: its echo returns fresh at gen-1, interest and all —
  // the price of the wax.
  const sendEcho = (from: Side, to: Side, card: Instance) => {
    const gen = card.sealed ? 1 : card.gen + 1;
    to.deck.splice(ri(to.deck.length + 1), 0, `echo:${gen}:${card.uid}`); from.echoesSent++;
  };
  const kill = (side: Side, other: Side, slot: number) => {
    const c = side.court[slot]; if (!c) return;
    side.court[slot] = null; sendEcho(side, other, c);
    // HAUNTED SLOTS: the fallen leave ghosts behind (Ghost Landlords, two).
    const left = Math.min(GHOST_CAP - side.ghosts[slot], c.deathHaunt || 1);
    side.ghosts[slot] += left; ghostsCreated += left;
  };
  // THE RECALL BELL: pull the strongest echo waiting in the other deck back
  // into your hand, one generation older. Returns false when none waits.
  const recallStrongest = (side: Side, other: Side): boolean => {
    let bestAt = -1, bestPower = -1;
    other.deck.forEach((raw, i) => {
      const m = raw.match(/^echo:(\d+):(.+)$/);
      if (!m) return;
      const base = CARD_BY_UID.get(m[2])!;
      const power = base.kind === "creature" ? base.atk + base.hp : base.dmg * 2 + base.cost;
      if (power > bestPower) { bestPower = power; bestAt = i; }
    });
    if (bestAt < 0) return false;
    const raw = other.deck.splice(bestAt, 1)[0];
    const m = raw.match(/^echo:(\d+):(.+)$/)!;
    side.hand.push(mk(`echo:${parseInt(m[1], 10) + 1}:${m[2]}`));
    recalls++;
    return true;
  };
  // COURT FAVOR: theatre earns applause, capped so it cannot be banked
  // forever. Sources: mirror strikes, grand chords, sealed plays, ghost
  // inheritances, and the Fourth Verse cards themselves.
  const gainFavor = (side: Side, n: number) => {
    const gained = Math.min(FAVOR_CAP - side.favor, n);
    side.favor += gained; favorEarned += gained;
  };
  // THE VEIL: cloth over the strongest standing creature. The next strike
  // into that slot is swallowed and the creature is revealed angrier.
  const veilStrongest = (side: Side, exceptSlot = -1): boolean => {
    let best = -1, bestAtk = -1;
    side.court.forEach((c, i) => {
      if (c && !c.veiled && i !== exceptSlot && c.atk > bestAtk) { bestAtk = c.atk; best = i; }
    });
    if (best < 0) return false;
    side.court[best]!.veiled = true; veils++;
    return true;
  };
  // THE GLASS LEDGER: borrow ink now, owe ink at the start of your next
  // turn. The free signature is once per duel; the spell and the Clerk
  // let a duelist sign again, and debts stack in the glass for all to see.
  const borrowInk = (side: Side) => {
    side.ink += LEDGER_BORROW;
    side.debt += LEDGER_DEBT;
    borrows++;
  };
  const gift = (side: Side, other: Side, card: Card) => {
    if (card.extra === "draw") draw(side);
    else if (card.extra === "shield") side.shield += 3;
    else if (card.extra === "heal") side.hp = Math.min(side.maxHp, side.hp + 2);
    else if (card.extra === "zap") {
      const t = other.court.map((c, i) => (c && !c.veiled ? i : -1)).filter((i) => i >= 0);
      if (t.length) { const i = t[ri(t.length)]; other.court[i]!.curHp -= 1; if (other.court[i]!.curHp <= 0) kill(other, side, i); }
      else hurt(other, 1);
    }
  };
  const play = (side: Side, other: Side, idx: number, slot: number): boolean => {
    const card = side.hand[idx];
    if (!card || card.cost > side.ink) return false;
    if (card.kind === "creature" && (slot < 0 || side.court[slot])) return false;
    side.ink -= card.cost; side.hand.splice(idx, 1); cardsPlayed++;
    if (card.sealed) { sealedPlayed++; gainFavor(side, 1); }
    distinctPlayed.add(card.uid);
    const moonBonus = MOONS[moon].house === card.house ? 1 : 0;
    // HOUSE CHORDS: a repeat house this turn sounds a chord (+1 power,
    // +1 shield); a third is a grand chord and also draws a card.
    const chord = chordLevel(side.housesThisTurn, card.house);
    side.housesThisTurn.push(card.house);
    const chordBonus = chord >= 1 ? 1 : 0;
    if (chord === 1) chords++;
    if (chord >= 2) { grandChords++; gainFavor(side, 1); }
    if (card.kind === "creature") {
      // HAUNTED SLOTS + THE SEAL: ghosts in the slot are inherited as
      // +1/+1 each; a sealed creature arrives +2 attack stronger.
      const ghosts = side.ghosts[slot];
      side.ghosts[slot] = 0; ghostsConsumed += ghosts;
      // Ghost inheritance deliberately earns no Favor: it fires on almost
      // every summon, and simulation showed the meter flooding (36 Favor
      // and 10 applauses per duel, duels ballooning past 11 turns). Favor
      // is for theatre — mirrors, grand chords, seals, reveals.
      // A Spotlight Diva summoned into the lit slot arrives +2/+2.
      const divaLit = card.spotlightDiva && slot === litSlot();
      const power = moonBonus + chordBonus + ghosts + (card.sealed ? SEAL_POWER : 0) +
        (divaLit ? 2 : 0);
      side.court[slot] = { ...card, atk: card.atk + power, curHp: card.hp + moonBonus + ghosts + (divaLit ? 2 : 0), sick: true, rotPips: 0, age: 0, veteran: false };
      if (divaLit) gainFavor(side, 1);
      if (card.refreshLedger) side.ledgerUsed = false;
      if (card.banner) {
        // Standard-Bearer: allies already standing beside it gain +1 attack.
        for (const n of [slot - 1, slot + 1])
          if (side.court[n]) side.court[n]!.atk += 1;
      }
      if (card.refreshSeal) side.sealUsed = false;
      if (card.onPlayFavor) gainFavor(side, card.onPlayFavor);
      if (card.onPlayVeil) veilStrongest(side, slot);
      for (let i = 0; i < card.onPlayDraw; i++) draw(side);
      if (card.onPlayPurge) {
        const at = other.deck.findIndex((raw) => raw.startsWith("echo:"));
        if (at >= 0) other.deck.splice(at, 1);
      }
      if (card.onPlayStealShield) {
        const stolen = Math.min(card.onPlayStealShield, other.shield);
        other.shield -= stolen; side.shield += stolen;
      }
      if (card.secondVerse && side.housesThisTurn.length > 1)
        side.court.forEach((c) => { if (c) c.atk += 1; });
    } else {
      const sealBonus = card.sealed ? SEAL_POWER : 0;
      let dmg = card.dmg + moonBonus + (card.dmg ? chordBonus + sealBonus : 0);
      if (card.gamble) dmg = 1 + ri(6) + chordBonus + sealBonus;
      if (dmg > 0) hurt(other, dmg);
      if (card.heal) side.hp = Math.min(side.maxHp, side.hp + card.heal + chordBonus + sealBonus);
      if (card.shield) side.shield += card.shield + chordBonus + sealBonus;
      for (let i = 0; i < card.draw; i++) draw(side);
      if (card.rot) other.hand.forEach((c) => { c.rotPips += card.rot; });
      if (card.dmgAll) {
        // Area damage slides off the veil: veiled creatures are untouched.
        other.court.forEach((c) => { if (c && !c.veiled) c.curHp -= card.dmgAll + chordBonus; });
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
          side.court[empty] = { ...strongest, gen: strongest.gen + 1, curHp: strongest.hp, sick: true, rotPips: 0, sealed: false, veiled: false, age: 0, veteran: false };
      }
      if (card.bloodDraw) { hurt(side, 3); for (let i = 0; i < card.bloodDraw; i++) draw(side); }
      if (card.recallSpell && !recallStrongest(side, other)) draw(side);
      if (card.encore) {
        const empty = side.court.findIndex((c) => !c);
        const strongest = side.court.filter(Boolean).sort((a, b) => b!.atk - a!.atk)[0];
        if (empty >= 0 && strongest)
          side.court[empty] = { ...strongest, gen: strongest.gen + 1, curHp: strongest.hp, sick: true, rotPips: 0, sealed: false, veiled: false, age: 0, veteran: false };
        else { draw(side); draw(side); }
      }
      if (card.shieldTax) {
        const paid = Math.min(card.shieldTax, other.shield);
        other.shield -= paid; side.shield += paid;
        if (paid === 0) hurt(other, 2 + chordBonus);
      }
      if (card.formationBuff) {
        // Raise the Phalanx: +1 attack each, +1 more with an ally beside.
        side.court.forEach((c, i) => {
          if (c) c.atk += 1 + (formationBonus(side.court, i) > 0 ? 1 : 0) + sealBonus;
        });
      }
      if (card.ghostEvict) {
        // Evict the Ghosts: clear the other court's hauntings for damage.
        const cleared = other.ghosts.reduce((a, b) => a + b, 0);
        other.ghosts = [0, 0, 0, 0];
        if (cleared > 0) hurt(other, cleared + chordBonus + sealBonus);
        else draw(side);
      }
      if (card.rotateCourt) {
        // Change Seats: creatures rotate left; ghosts stay with their slot.
        side.court = [side.court[1], side.court[2], side.court[3], side.court[0]];
        draw(side);
      }
      if (card.favorGain) gainFavor(side, card.favorGain + chordBonus);
      if (card.veilSpell && !veilStrongest(side)) draw(side);
      if (card.curtainCall) {
        // Curtain Call: three fresh cards and applause, paid in rot on
        // everything that was already waiting in hand.
        side.hand.forEach((c) => { if (!c.sealed) c.rotPips += 1; });
        draw(side); draw(side); draw(side);
        gainFavor(side, 1);
      }
      if (card.spotlightShift) {
        // Move the Spotlight: drag the light one slot right and draw.
        spotShift++;
        draw(side);
      }
      if (card.ledgerSpell) borrowInk(side);
      if (card.finalBow) {
        // The Final Bow: veterans are applauded into +2 attack and Favor.
        const vets = side.court.filter((c) => c && c.veteran);
        if (vets.length) {
          vets.forEach((c) => { c!.atk += 2 + sealBonus; });
          gainFavor(side, vets.length);
        } else { draw(side); draw(side); }
      }
      sendEcho(side, other, card);
    }
    if (chord >= 1) {
      side.shield += 1;
      if (chord >= 2) draw(side);
    }
    gift(side, other, card);
    return true;
  };
  const aiPlay = (side: Side, other: Side, turn: number) => {
    // Ledger policy: sign once, from turn 2, only when borrowing actually
    // unlocks a real card (cost above ink but within the loan) — tempo
    // bought for nothing is just debt.
    if (!side.ledgerUsed && turn >= 2 &&
        side.hand.some((c) => c.cost > side.ink && c.cost <= side.ink + LEDGER_BORROW && c.cost >= 4)) {
      borrowInk(side);
      side.ledgerUsed = true;
    }
    // Applause policy: spend Favor when the hand runs thin, health is
    // missing, or the meter is full and further theatre would be wasted.
    if (side.favor >= APPLAUSE_COST &&
        (side.hand.length <= 3 || side.hp <= side.maxHp - 6 || side.favor >= FAVOR_CAP)) {
      side.favor -= APPLAUSE_COST; applauses++;
      draw(side); draw(side);
      side.hp = Math.min(side.maxHp, side.hp + 3);
    }
    // Veil policy: once per duel, from turn 2, cloth over the strongest
    // creature that actually faces an enemy — a trap needs a striker.
    if (!side.veilUsed && turn >= 2) {
      const threatened = side.court.some((c, i) => c && !c.veiled && c.atk >= 3 && other.court[i]);
      if (threatened && veilStrongest(side)) side.veilUsed = true;
    }
    // Seal policy: once per duel, from turn 2, wax the best card it cannot
    // play yet (cost above ink) or one about to rot away — patience priced
    // at a fresh gen-1 echo. By turn 6, seal the biggest card regardless.
    if (!side.sealUsed && turn >= 2) {
      const candidates = side.hand.filter((c) => !c.sealed && c.cost >= 3 &&
        (c.cost > side.ink || c.rotPips >= 2 || turn >= 6));
      if (candidates.length) {
        const target = candidates.sort((a, b) => b.cost - a.cost || b.rotPips - a.rotPips)[0];
        target.sealed = true; target.rotPips = 0;
        side.sealUsed = true; seals++;
      }
    }
    // Recall policy: ring once, from turn 3, when a real loan is waiting in
    // the other deck (an echo worth reclaiming) or the hand runs thin.
    if (!side.recallUsed && turn >= 3) {
      const waiting = other.deck.filter((raw) => raw.startsWith("echo:")).length;
      if (waiting >= 3 || (waiting >= 1 && side.hand.length <= 2)) {
        if (recallStrongest(side, other)) side.recallUsed = true;
      }
    }
    for (let guard = 0; guard < 9; guard++) {
      const playable = side.hand.map((c, i) => [c, i] as const)
        .filter(([c]) => c.cost <= side.ink)
        // Do not waste a heal at full health while anything else is playable.
        .filter(([c], _i, all) => !(c.heal && side.hp >= side.maxHp - 2 && c.rotPips < 2 && all.length > 1))
        .sort((a, b) => {
          // Chord-aware sequencing: a repeat house sounds a chord, so it
          // jumps the queue; then expensive and rotting cards go first.
          const score = (c: Instance) =>
            c.cost + c.rotPips * 2 + (chordLevel(side.housesThisTurn, c.house) >= 1 ? 3 : 0);
          return score(b[0]) - score(a[0]);
        });
      if (!playable.length) return;
      const [card, idx] = playable[0];
      if (card.kind === "creature") {
        const empty = side.court.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
        if (!empty.length) {
          const spell = playable.find(([c]) => c.kind === "spell");
          if (!spell || !play(side, other, spell[1], -1)) return;
          continue;
        }
        // Placement is a duel of four geometries: Mirror resonance (+2
        // facing your own archetype), Formation (+1 per adjacent ally),
        // Haunted Slots (ghosts inherited as +1/+1) and the Spotlight
        // (the lit slot strikes +2; a Diva summoned there arrives +2/+2).
        const slotScore = (i: number) =>
          (other.court[i]?.arch === card.arch ? 4 : 0) +
          (i === litSlot() ? 2.5 + (card.spotlightDiva ? 3 : 0) : 0) +
          formationBonus(side.court, i) * 1.5 +
          // A Standard-Bearer buffs every neighbour it lands beside, so a
          // slot flanked on both sides is worth double to the banner.
          (card.banner ? formationBonus(side.court, i) * 2 : 0) +
          side.ghosts[i] * (card.cost >= 3 ? 2 : 1) +
          (other.court[i] ? Math.max(0, 3 - other.court[i]!.curHp) * 0.4 : 2);
        const slot = empty.sort((a, b) => slotScore(b) - slotScore(a) || a - b)[0];
        if (!play(side, other, idx, slot)) return;
      } else if (!play(side, other, idx, -1)) return;
    }
  };
  const strike = (side: Side, other: Side) => {
    for (let i = 0; i < 4; i++) {
      const c = side.court[i];
      if (!c || c.sick) continue;
      // COURT FORMATION: allies standing beside the striker add +1 each.
      const formation = formationBonus(side.court, i);
      if (formation > 0) formationStrikes++;
      // THE SPOTLIGHT: the lit slot strikes harder — the court is a stage.
      const spotlight = i === litSlot() ? SPOTLIGHT_ATK : 0;
      if (spotlight) spotlightStrikes++;
      const def = other.court[i];
      if (def && def.veiled) {
        // THE VEIL: the strike is swallowed whole — no damage either way —
        // and the revealed creature stands angrier than it hid.
        def.veiled = false; def.atk += VEIL_REVEAL_ATK; veilReveals++;
        gainFavor(other, 1);
      } else if (def) {
        // Mirror resonance: striking your own archetype across the court +2.
        const resonance = def.arch === c.arch ? 2 : 0;
        if (resonance) { mirrorStrikes++; gainFavor(side, 1); }
        def.curHp -= c.atk + formation + resonance + spotlight; c.curHp -= def.atk;
        if (def.extra === "thorns") c.curHp -= 1;
        if (def.curHp <= 0) kill(other, side, i);
        if (c.curHp <= 0 && side.court[i] === c) kill(side, other, i);
      } else hurt(other, c.atk + formation + spotlight);
      if (you.hp <= 0 || foe.hp <= 0) return;
    }
  };
  const rot = (side: Side) => {
    // A sealed card does not rot: the wax keeps the court waiting.
    const bursting = side.hand.filter((c) => {
      if (c.sealed) return false;
      c.rotPips += 1; return c.rotPips >= 3;
    });
    for (const c of bursting) {
      side.hand.splice(side.hand.indexOf(c), 1); rotBursts++; hurt(side, 2);
      // Rot Bloom: the burst flowers — +3 shield and +1 ink next turn.
      blooms++; side.shield += 3; side.bonusInk += 1;
    }
  };
  const startTurn = (side: Side, turn: number) => {
    if (turn > 1) side.maxInk = Math.min(8, side.maxInk + 1);
    // THE GLASS LEDGER collects: borrowed ink is repaid before you play.
    const due = side.debt;
    side.ink = Math.max(0, side.maxInk + side.bonusInk - due);
    if (due > 0) { debtPaid += due; side.debt = 0; }
    side.bonusInk = 0;
    side.housesThisTurn = [];
    side.court.forEach((c) => {
      if (!c) return;
      c.sick = false;
      // COURT LOYALTY: standing through your turns promotes a Veteran —
      // +2/+2, 1 Favor and the Veteran's Guard (+1 shield), once.
      // Old Stagehands need only one turn.
      c.age++;
      if (!c.veteran && c.age >= veteranThreshold(c)) {
        c.veteran = true;
        c.atk += VETERAN_BONUS;
        c.hp += VETERAN_BONUS;
        c.curHp += VETERAN_BONUS;
        side.shield += VETERAN_SHIELD;
        veterans++;
        gainFavor(side, 1);
      }
    });
    draw(side);
  };
  for (let i = 0; i < 5; i++) { draw(you); draw(foe); }
  let turn = 1;
  for (; turn <= 60; turn++) {
    currentTurn = turn; // the Spotlight rotates with the round
    // THE COURT TAX: overtime rent, escalating, shield first. If the tax
    // fells both duelists, the one left less dead wins — almost no draws.
    if (turn > TAX_START_TURN) {
      taxed = true;
      const tax = turn - TAX_START_TURN;
      hurt(you, tax); hurt(foe, tax);
      if (you.hp <= 0 || foe.hp <= 0) break;
    }
    // THE INTERMISSION: at turn 5 the court adjourns and both duelists
    // draft 1 of 3 offered cards into hand — a second act for a duel the
    // opening draw tried to decide. The drafted card echoes like any loan.
    if (turn === INTERMISSION_TURN) {
      intermissions++;
      for (const side of [you, foe]) {
        const pool = ALL_CARDS.filter((c) => c.cost >= 2 && c.cost <= Math.min(7, rival.chapter + 5));
        const offers = [pool[ri(pool.length)], pool[ri(pool.length)], pool[ri(pool.length)]];
        const power = (c: Card) => c.cost * 2 + (c.kind === "creature" ? c.atk + c.hp : c.dmg * 2);
        const pick = offers.sort((a, b) => power(b) - power(a))[0];
        side.hand.push(mk(pick.uid));
      }
    }
    aiPlay(you, foe, turn); strike(you, foe);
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
    aiPlay(foe, you, turn); strike(foe, you);
    if (foe.hp <= 0 || you.hp <= 0) break;
    rot(foe);
    moon = (moon + 1) % MOONS.length;
    startTurn(you, turn + 1);
  }
  const winner = foe.hp <= 0 && you.hp > 0 ? "you"
    : you.hp <= 0 && foe.hp > 0 ? "foe"
    : you.hp === foe.hp ? "draw"
    : you.hp > foe.hp ? "you" : "foe";
  return {
    winner,
    turns: Math.min(turn, 60), echoes: you.echoesSent + foe.echoesSent,
    rotBursts, cardsPlayed, faded, mirrorStrikes, blooms,
    wager, wagerNet: winner === "you" ? wager : winner === "foe" ? -wager : 0,
    bossPhase, chords, grandChords, recalls, taxed,
    formationStrikes, ghostsCreated, ghostsConsumed, seals, sealedPlayed,
    favorEarned, applauses, veils, veilReveals, intermissions,
    spotlightStrikes, veterans, borrows, debtPaid,
    distinctPlayed: [...distinctPlayed],
  };
}

export interface BalanceReport {
  duels: number; youWins: number; foeWins: number; draws: number;
  avgTurns: number; avgEchoes: number; avgRotBursts: number; avgCardsPlayed: number;
  avgFaded: number; avgMirrorStrikes: number; avgBlooms: number;
  avgChords: number; avgGrandChords: number; avgRecalls: number; taxedRate: number;
  avgFormationStrikes: number; avgGhostsCreated: number; avgGhostsConsumed: number;
  avgSeals: number; avgSealedPlayed: number;
  avgFavorEarned: number; avgApplauses: number; avgVeils: number;
  avgVeilReveals: number; intermissionRate: number;
  avgSpotlightStrikes: number; avgVeterans: number;
  avgBorrows: number; avgDebtPaid: number;
  wagerDuels: number; wagerWins: number; wagerNetHp: number;
  bossDuels: number; bossPhaseRate: number;
  distinctCardsPlayed: number; distinctCardsInWins: number;
  chapterWinRates: number[];
  difficultyWinRates: Record<Difficulty, number>;
  sweepDuels: number;
}
/** Main ladder: every one of the 66 rivals, 50 seeded rematches each (3300
 *  duels at Court difficulty), plus a difficulty sweep of 20 rematches per
 *  rival at each of Story / Court / Ninth (3960 more). */
export function balanceReport(): BalanceReport {
  let youWins = 0, foeWins = 0, draws = 0, turns = 0, echoes = 0, bursts = 0, played = 0, duels = 0;
  let faded = 0, mirrors = 0, blooms = 0, wagerDuels = 0, wagerWins = 0, wagerNetHp = 0;
  let bossDuels = 0, bossPhases = 0, chords = 0, grandChords = 0, recalls = 0, taxedDuels = 0;
  let formation = 0, ghostsMade = 0, ghostsEaten = 0, seals = 0, sealedPlayed = 0;
  let favor = 0, applauses = 0, veils = 0, veilReveals = 0, intermissions = 0;
  let spotlight = 0, veterans = 0, borrows = 0, debtPaid = 0;
  const distinct = new Set<string>(), distinctWins = new Set<string>();
  const chapterWins = CHAPTERS.map(() => 0), chapterDuels = CHAPTERS.map(() => 0);
  for (const rival of RIVALS) {
    for (let k = 0; k < 50; k++) {
      const r = simulateDuel(20261218 + rival.index * 1000 + k, rival);
      duels++; turns += r.turns; echoes += r.echoes; bursts += r.rotBursts; played += r.cardsPlayed;
      faded += r.faded; mirrors += r.mirrorStrikes; blooms += r.blooms;
      chords += r.chords; grandChords += r.grandChords; recalls += r.recalls;
      formation += r.formationStrikes; ghostsMade += r.ghostsCreated;
      ghostsEaten += r.ghostsConsumed; seals += r.seals; sealedPlayed += r.sealedPlayed;
      favor += r.favorEarned; applauses += r.applauses; veils += r.veils;
      veilReveals += r.veilReveals; intermissions += r.intermissions;
      spotlight += r.spotlightStrikes; veterans += r.veterans;
      borrows += r.borrows; debtPaid += r.debtPaid;
      if (r.taxed) taxedDuels++;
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
  const difficultyWinRates = {} as Record<Difficulty, number>;
  let sweepDuels = 0;
  for (const difficulty of ["story", "court", "ninth"] as Difficulty[]) {
    let wins = 0, n = 0;
    for (const rival of RIVALS) {
      for (let k = 0; k < 20; k++) {
        const r = simulateDuel(777000 + rival.index * 1000 + k, rival, difficulty);
        n++; if (r.winner === "you") wins++;
      }
    }
    sweepDuels += n;
    difficultyWinRates[difficulty] = Math.round((wins / n) * 1000) / 10;
  }
  const avg = (n: number) => Math.round((n / duels) * 100) / 100;
  const pct = (a: number, b: number) => Math.round((a / b) * 1000) / 10;
  return {
    duels, youWins, foeWins, draws, avgTurns: avg(turns), avgEchoes: avg(echoes),
    avgRotBursts: avg(bursts), avgCardsPlayed: avg(played),
    avgFaded: avg(faded), avgMirrorStrikes: avg(mirrors), avgBlooms: avg(blooms),
    avgChords: avg(chords), avgGrandChords: avg(grandChords), avgRecalls: avg(recalls),
    taxedRate: pct(taxedDuels, duels),
    avgFormationStrikes: avg(formation), avgGhostsCreated: avg(ghostsMade),
    avgGhostsConsumed: avg(ghostsEaten), avgSeals: avg(seals),
    avgSealedPlayed: avg(sealedPlayed),
    avgFavorEarned: avg(favor), avgApplauses: avg(applauses),
    avgVeils: avg(veils), avgVeilReveals: avg(veilReveals),
    intermissionRate: pct(intermissions, duels),
    avgSpotlightStrikes: avg(spotlight), avgVeterans: avg(veterans),
    avgBorrows: avg(borrows), avgDebtPaid: avg(debtPaid),
    wagerDuels, wagerWins, wagerNetHp, bossDuels,
    bossPhaseRate: pct(bossPhases, bossDuels),
    distinctCardsPlayed: distinct.size, distinctCardsInWins: distinctWins.size,
    chapterWinRates: chapterWins.map((w, i) => pct(w, chapterDuels[i])),
    difficultyWinRates, sweepDuels,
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
  console.log("ECHO COURT — 486 cards that arm your enemy, and fade");
  console.log(`scale: ${SCALE.cards} cards (${SCALE.creatures} creatures + ${SCALE.spells} spells) = ` +
    `${SCALE.archetypes} archetypes x ${SCALE.houses} houses; ${SCALE.rivals} rivals in ${SCALE.chapters} chapters ` +
    `(${SCALE.bosses} bosses with a phase two); ${SCALE.traits} traits; ${SCALE.blessings} blessings; ${SCALE.moons} moon phases; 3 difficulties`);
  console.log(`balance: ${report.duels} seeded AI-vs-AI duels at Court difficulty — starter deck wins ${report.youWins} ` +
    `(${Math.round(report.youWins / report.duels * 1000) / 10}%), rivals win ${report.foeWins}, draws ${report.draws}; ` +
    `avg ${report.avgTurns} turns, ${report.avgEchoes} echoes armed, ${report.avgFaded} faded away, ` +
    `${report.avgMirrorStrikes} mirror strikes, ${report.avgRotBursts} rot bursts blooming, ` +
    `${report.avgChords} chords + ${report.avgGrandChords} grand chords, ${report.avgRecalls} recall bells rung, ` +
    `court tax reached in ${report.taxedRate}% of duels, ${report.avgCardsPlayed} cards played per duel`);
  console.log(`third verse: ${report.avgFormationStrikes} formation strikes, ` +
    `${report.avgGhostsCreated} ghosts left in slots (${report.avgGhostsConsumed} inherited as +1/+1), ` +
    `${report.avgSeals} cards sealed (${report.avgSealedPlayed} played at +${SEAL_POWER} power) per duel`);
  console.log(`fourth verse: ${report.avgFavorEarned} court favor earned, ` +
    `${report.avgApplauses} applauses spent (draw 2, heal 3), ` +
    `${report.avgVeils} veils drawn (${report.avgVeilReveals} revealed at +${VEIL_REVEAL_ATK} attack), ` +
    `intermission draft reached in ${report.intermissionRate}% of duels`);
  console.log(`fifth verse: ${report.avgSpotlightStrikes} spotlight strikes at +${SPOTLIGHT_ATK} attack, ` +
    `${report.avgVeterans} veterans promoted (+${VETERAN_BONUS}/+${VETERAN_BONUS}), ` +
    `${report.avgBorrows} glass-ledger signatures borrowing ${LEDGER_BORROW} ink ` +
    `(${report.avgDebtPaid} ink of debt collected) per duel`);
  console.log(`chapters: starter win rate by chapter ${report.chapterWinRates.map((w) => w + "%").join(" / ")}; ` +
    `difficulty sweep (${report.sweepDuels} duels): Story ${report.difficultyWinRates.story}% / Court ${report.difficultyWinRates.court}% / Ninth ${report.difficultyWinRates.ninth}% starter wins; ` +
    `wager policy (stake 4 in chapters I-II): ${report.wagerWins}/${report.wagerDuels} won, net ${report.wagerNetHp >= 0 ? "+" : ""}${report.wagerNetHp} HP; ` +
    `boss phase two triggered in ${report.bossPhaseRate}% of boss duels; ` +
    `${report.distinctCardsPlayed} distinct cards played, ${report.distinctCardsInWins} distinct cards in winning duels`);
  const here = dirname(fileURLToPath(import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? (existsSync("/output") ? "/output" : join(here, "out"));
  const dossier = handIn(out);
  console.log(`dossier: ${Buffer.byteLength(dossier)} bytes written to ${join(out, "dossier.json")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
