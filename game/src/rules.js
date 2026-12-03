// A round's rules and nothing else: the tray, what a word is worth, the toll the contraband
// letter takes, and the clock. There is no DOM in here, so the screenshot scenes can play the
// same rules forward without a browser and land on the same frame every time.
import { WORDS } from './words.js';

export const ROUND_SECONDS = 80;
export const TOLL_SECONDS = 2;
export const REDRAW_SECONDS = 3;
export const WORDS_PER_TAX = 5;
export const MIN_LETTERS = 3;
export const MAX_LETTERS = 8;
export const TRAY_SIZE = 12;

/** Points by word length; a taxed word doubles these and pays seconds instead. Shown on the tax card. */
export const SCORE_TABLE = [0, 0, 0, 10, 25, 50, 80, 120, 170];

// The tray's letter mix: four vowels and eight consonants, drawn by repetition weight so a
// round opens with letters a player can actually use.
const VOWEL_BAG = 'aaaaaaaaeeeeeeeeeeeeiiiiiiioooooooouuuu';
const CONSONANT_BAG = 'tttttttttnnnnnnnsssssssrrrrrrhhhhhhlllllddddcccmmmffwwggyyppbbvkjxqz';
const VOWEL_SET = new Set('aeiou');

export const REASONS = {
  short: 'THREE LETTERS MINIMUM',
  unknown: 'NOT IN THE LEDGER',
  repeat: 'ALREADY FILED',
};

export function pointsFor(word, taxLetter) {
  const base = SCORE_TABLE[word.length] ?? 0;
  return word.includes(taxLetter) ? base * 2 : base;
}

export function isVowel(letter) {
  return VOWEL_SET.has(letter);
}

/** A fresh round: a full clock, a dealt tray and a contraband letter that is in that tray. */
export function createRound(rng) {
  const round = {
    clock: ROUND_SECONDS,
    score: 0,
    filed: [],
    picked: [],
    tray: [],
    taxLetter: '',
    taxLeft: WORDS_PER_TAX,
    last: null,
    notice: '',
    status: 'playing',
    nextId: 1,
  };
  for (let index = 0; index < TRAY_SIZE; index += 1) round.tray.push(newTile(round, rng, index < 4));
  round.taxLetter = drawTaxLetter(rng, '');
  ensureTaxLetter(round, rng);
  return round;
}

function newTile(round, rng, vowel) {
  const bag = vowel ? VOWEL_BAG : CONSONANT_BAG;
  return { id: round.nextId++, letter: bag[Math.floor(rng() * bag.length)] };
}

function drawTaxLetter(rng, avoid) {
  // Only the twelve commonest letters are taxed: a letter the tray can hold keeps every round winnable.
  const letters = 'etaoinsrhldc'.split('');
  for (let tries = 0; tries < 8; tries += 1) {
    const pick = letters[Math.floor(rng() * letters.length)];
    if (pick !== avoid) return pick;
  }
  return letters[0] === avoid ? letters[1] : letters[0];
}

/** The twist has to stay playable: whatever else the tray holds, it always holds the tax letter. */
function ensureTaxLetter(round, rng) {
  if (round.tray.some((tile) => tile.letter === round.taxLetter)) return;
  const counts = new Map();
  for (const tile of round.tray) counts.set(tile.letter, (counts.get(tile.letter) ?? 0) + 1);
  const spare = round.tray.filter((tile) => counts.get(tile.letter) > 1);
  const target = (spare.length > 0 ? spare : round.tray)[Math.floor(rng() * (spare.length || round.tray.length))];
  target.letter = round.taxLetter;
}

export function typedWord(round) {
  const byId = new Map(round.tray.map((tile) => [tile.id, tile.letter]));
  return round.picked.map((id) => byId.get(id)).join('');
}

/** Type the first free tile with this letter; used by both the player's keyboard and the autopilot. */
export function pickLetter(round, letter) {
  if (round.picked.length >= MAX_LETTERS) return false;
  const tile = round.tray.find((t) => t.letter === letter && !round.picked.includes(t.id));
  if (!tile) return false;
  round.picked.push(tile.id);
  return true;
}

/** Click a tray tile to add it; click a picked tile to take it back. */
export function toggleTile(round, id) {
  const at = round.picked.indexOf(id);
  if (at >= 0) {
    round.picked.splice(at, 1);
    return 'removed';
  }
  if (round.picked.length >= MAX_LETTERS) return 'full';
  if (!round.tray.some((tile) => tile.id === id)) return 'missing';
  round.picked.push(id);
  return 'added';
}

export function undoLetter(round) {
  return round.picked.pop() ?? null;
}

/** What filing the word now would be worth, for the live preview under the builder. */
export function preview(round) {
  const word = typedWord(round);
  if (word.length < MIN_LETTERS) return { kind: 'short', word, base: 0, points: 0, taxed: false };
  const taxed = word.includes(round.taxLetter);
  const base = SCORE_TABLE[word.length];
  if (!WORDS.has(word)) return { kind: 'unknown', word, base, points: 0, taxed };
  if (round.filed.some((entry) => entry.word === word)) return { kind: 'repeat', word, base, points: 0, taxed };
  return { kind: 'ready', word, base, points: taxed ? base * 2 : base, taxed };
}

/** File the letters in the builder. Returns { ok, entry } or { ok: false, reason }. */
export function fileWord(round, rng) {
  const word = typedWord(round);
  // Enter on an empty builder is a slip, not a move: it must not wipe the receipt already showing.
  if (word.length === 0) return { ok: false, reason: 'empty' };
  if (word.length < MIN_LETTERS) return reject(round, word, 'short');
  if (!WORDS.has(word)) return reject(round, word, 'unknown');
  if (round.filed.some((entry) => entry.word === word)) return reject(round, word, 'repeat');

  const taxed = word.includes(round.taxLetter);
  const base = SCORE_TABLE[word.length];
  const entry = {
    word,
    base,
    taxed,
    points: taxed ? base * 2 : base,
    toll: taxed ? TOLL_SECONDS : 0,
    letters: [...word].map((letter) => ({ letter, taxed: letter === round.taxLetter })),
  };

  round.score += entry.points;
  round.clock = Math.max(0, round.clock - entry.toll);
  round.filed.unshift(entry);
  round.last = entry;
  round.notice = '';
  refill(round, rng, round.picked);
  round.picked = [];
  ensureTaxLetter(round, rng);

  round.taxLeft -= 1;
  if (round.taxLeft <= 0) {
    round.taxLeft = WORDS_PER_TAX;
    round.taxLetter = drawTaxLetter(rng, round.taxLetter);
    ensureTaxLetter(round, rng);
    round.notice = 'THE OFFICE SEIZED A NEW LETTER';
  }
  if (round.clock <= 0) round.status = 'over';
  return { ok: true, entry };
}

function reject(round, word, reason) {
  round.last = {
    word,
    reason,
    points: 0,
    taxed: false,
    letters: [...word].map((letter) => ({ letter, taxed: letter === round.taxLetter })),
  };
  return { ok: false, reason };
}

/** Replace used tiles with fresh letters of the same kind, so the tray keeps its vowel balance. */
function refill(round, rng, usedIds) {
  for (const id of usedIds) {
    const tile = round.tray.find((t) => t.id === id);
    if (!tile) continue;
    const fresh = newTile(round, rng, isVowel(tile.letter));
    tile.letter = fresh.letter;
    tile.id = fresh.id;
  }
}

/** Redraw the whole tray for a few seconds: the way out of a tray with no word left in it. */
export function redrawTray(round, rng) {
  if (round.status !== 'playing') return null;
  round.tray = [];
  for (let index = 0; index < TRAY_SIZE; index += 1) round.tray.push(newTile(round, rng, index < 4));
  round.picked = [];
  ensureTaxLetter(round, rng);
  round.clock = Math.max(0, round.clock - REDRAW_SECONDS);
  round.last = null;
  round.notice = `REDREW THE TRAY — ${REDRAW_SECONDS} SECOND${REDRAW_SECONDS === 1 ? '' : 'S'} GONE`;
  if (round.clock <= 0) round.status = 'over';
  return round.clock;
}

export function advance(round, seconds) {
  if (round.status !== 'playing') return round.clock;
  round.clock = Math.max(0, round.clock - seconds);
  if (round.clock <= 0) round.status = 'over';
  return round.clock;
}
