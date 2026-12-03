// The three deterministic scenes behind ?shot=howto|play|over. Each one deals a real round from a
// fixed seed and runs the real rules forward with the autopilot, so the frame is what a short
// game really looks like and the same query always gives the same frame.
import { createRandom } from './random.js';
import { advance, createRound, fileWord, pickLetter, redrawTray } from './rules.js';
import { findPlay } from './autopilot.js';

const SHOT_SEED = 20261203;
/** Seconds the pilot "thinks" between words: the clock runs while a player reads the tray. */
const THINK_PLAY = 1.6;
const THINK_OVER = 4.2;
const PLAY_WORDS = 9;
const OVER_WORDS = 14;

function playOne(round, rng, word, think) {
  for (const letter of word) pickLetter(round, letter);
  fileWord(round, rng);
  advance(round, think);
}

function autoplay(round, rng, turns, think) {
  for (let turn = 0; turn < turns && round.status === 'playing'; turn += 1) {
    // Every third word the pilot takes a clean one: a real round is a mix, and the screenshots
    // should show both kinds of receipt.
    const word = findPlay(round, turn % 3 === 2 ? 'clean' : 'any') ?? findPlay(round);
    if (word === null) {
      redrawTray(round, rng);
      continue;
    }
    playOne(round, rng, word, think);
  }
}

/** Set the round to the named scene and return the screen to draw and the round to draw it from. */
export function stageShot(name) {
  const rng = createRandom(SHOT_SEED);
  const round = createRound(rng);

  if (name === 'play') {
    autoplay(round, rng, PLAY_WORDS, THINK_PLAY);
    // The next word fully spelled but not yet filed: the builder, the tray's spent tiles and the
    // preview of what it pays are all on screen together.
    const word = findPlay(round);
    if (word !== null) for (const letter of word) pickLetter(round, letter);
    advance(round, 1.2);
    return { screen: 'play', round };
  }

  if (name === 'over') {
    // A human-paced round: fourteen words, then the clock is the thing that ends it.
    autoplay(round, rng, OVER_WORDS, THINK_OVER);
    advance(round, round.clock);
    return { screen: 'over', round };
  }

  return { screen: 'howto', round };
}
