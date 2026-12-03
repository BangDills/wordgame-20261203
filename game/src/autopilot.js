// How the screenshot scenes play: a greedy pilot that reads the tray, looks for the most
// valuable word the ledger still has in it, and files it. It uses the same pickLetter and
// fileWord calls a player's keyboard makes, so nothing on screen was invented for the camera.
import { WORDS } from './words.js';
import { MAX_LETTERS, MIN_LETTERS, pointsFor } from './rules.js';

/** The best word buildable from the tray right now, or null when the tray is dead.
 *  `mode` 'clean' skips words carrying the tax letter, so a staged round shows both receipts. */
export function findPlay(round, mode = 'any') {
  const free = new Map();
  for (const tile of round.tray) free.set(tile.letter, (free.get(tile.letter) ?? 0) + 1);
  const filed = new Set(round.filed.map((entry) => entry.word));
  let best = null;
  let bestPoints = 0;
  let bestLength = 0;
  for (const word of WORDS) {
    if (word.length < MIN_LETTERS || word.length > MAX_LETTERS || filed.has(word)) continue;
    if (mode === 'clean' && word.includes(round.taxLetter)) continue;
    const points = pointsFor(word, round.taxLetter);
    if (points < bestPoints || (points === bestPoints && word.length <= bestLength)) continue;
    const needed = new Map();
    let buildable = true;
    for (const letter of word) {
      const count = (needed.get(letter) ?? 0) + 1;
      needed.set(letter, count);
      if (count > (free.get(letter) ?? 0)) {
        buildable = false;
        break;
      }
    }
    if (!buildable) continue;
    best = word;
    bestPoints = points;
    bestLength = word.length;
  }
  return best;
}
