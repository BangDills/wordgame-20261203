// Everything the player sees: three screens drawn as plain HTML from the round's state. The rules
// never touch the DOM and this file never changes a rule, so the screenshots and the game show
// exactly the same thing.
import { MIN_LETTERS, REASONS, ROUND_SECONDS, SCORE_TABLE, TOLL_SECONDS, REDRAW_SECONDS, WORDS_PER_TAX, preview } from './rules.js';

const esc = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const number = (value) => value.toLocaleString('en-US');
const upper = (text) => esc(text).toUpperCase();

function clockText(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function tile(letter, extra = '', tag = 'div') {
  return `<${tag} class="tile ${extra}">${upper(letter)}</${tag}>`;
}

function brand(sub) {
  return `<div class="brand"><span class="mark">◈</span><span class="name">CONTRABAND</span><span class="sub">${sub}</span></div>`;
}

function rankFor(score) {
  if (score >= 1600) return 'GHOST OF THE LEDGER';
  if (score >= 1100) return 'TILE RUNNER';
  if (score >= 700) return 'SMUGGLER';
  if (score >= 350) return 'PETTY COURIER';
  return 'PAPERWORK INTERN';
}

/** The how-to screen: the rules, the twist and the controls, on one frame. */
export function drawHowTo(root, best) {
  const sample = ['s', 't', 'o', 'r', 'e'].map((letter) => tile(letter, letter === 't' ? 'taxed' : '')).join('');
  root.innerHTML = `
<section class="screen howto">
  <header class="head">
    ${brand('LETTER TAX AUTHORITY')}
    <div class="best">PERSONAL BEST <b>${number(best)}</b></div>
  </header>
  <div class="howgrid">
    <div class="howleft">
      <h1 class="wordmark">CONTRA<wbr>BAND</h1>
      <p class="tagline">Smuggle letters past the tax office. Eighty seconds, twelve tiles, and one letter the inspector is watching.</p>
      <div class="sample">
        <div class="sample-tiles">${sample}</div>
        <p class="sample-note"><b>STORE</b> is five letters and carries the taxed <b>T</b>:<br>50 points doubled to <b>100</b>, and 2 seconds gone.</p>
      </div>
      <p class="clocknote">The clock starts at <b>${ROUND_SECONDS}</b> seconds. Nothing else stops it.</p>
    </div>
    <div class="howright">
      <div class="rule"><span class="num">1</span><div><h3>SPELL FROM THE TRAY</h3><p>Type any ledger word of 3 to 8 letters you can build from the twelve tiles. Used tiles are replaced at once, so the tray never runs dry.</p></div></div>
      <div class="rule"><span class="num">2</span><div><h3>DECLARE IT, OR SMUGGLE IT</h3><p>A word without the contraband letter is clean: base points, no toll. A word carrying it is taxed: <b>double points</b>, but the inspector takes <b>${TOLL_SECONDS} seconds</b>.</p></div></div>
      <div class="rule"><span class="num">3</span><div><h3>THE LETTER MOVES</h3><p>Every ${WORDS_PER_TAX} words the office seizes a new letter. Tray full of junk? Redraw it for ${REDRAW_SECONDS} seconds.</p></div></div>
      <div class="twist"><h3>THE TWIST</h3><p>The taxed letter is the best payday in the game and the thing that ends your round. Every smoking word buys points with time — the clock is the opponent, not the alphabet.</p></div>
    </div>
  </div>
  <footer class="foot">
    <div class="controls">
      <span><kbd>TYPE</kbd> letters</span>
      <span><kbd>BACKSPACE</kbd> undo</span>
      <span><kbd>ENTER</kbd> file</span>
      <span><kbd>CLICK</kbd> a tile to add or remove</span>
    </div>
    <button class="btn" data-action="start">CLOCK IN →</button>
  </footer>
</section>`;
}

/** The play screen: tray, builder, receipt, ledger, clock and the contraband letter. */
export function drawPlay(root, round, best) {
  const now = preview(round);
  const picked = round.picked
    .map((id) => {
      const found = round.tray.find((t) => t.id === id);
      return found ? `<button class="tile picked${found.letter === round.taxLetter ? ' taxed' : ''}" data-tile="${found.id}">${upper(found.letter)}</button>` : '';
    })
    .join('');
  const slots = Math.max(1, MIN_LETTERS - round.picked.length);
  const empties = Array.from({ length: Math.min(slots, 3) }, () => '<div class="slot"></div>').join('');
  const tray = round.tray
    .map((t) => {
      const used = round.picked.includes(t.id);
      const taxed = t.letter === round.taxLetter;
      return `<button class="tile tray-tile${taxed ? ' taxed' : ''}${used ? ' spent' : ''}" data-tile="${t.id}" ${used ? 'disabled' : ''}>${upper(t.letter)}</button>`;
    })
    .join('');

  root.innerHTML = `
<section class="screen play">
  <header class="topbar">
    ${brand('LETTER TAX AUTHORITY')}
    <div class="clockbox ${round.clock <= 15 ? 'low' : ''}" id="clock-track">
      <div class="row"><span class="label">ON THE CLOCK</span><b id="clock-text">${clockText(round.clock)}</b></div>
      <div class="track"><i id="clock-bar" style="width:${(round.clock / ROUND_SECONDS) * 100}%"></i></div>
    </div>
    <div class="scorebox"><span class="label">SCORE</span><b id="score">${number(round.score)}</b></div>
  </header>
  <div class="board">
    <aside class="panel taxcard">
      <div class="label">CONTRABAND LETTER</div>
      <div class="bigtile">${upper(round.taxLetter)}</div>
      <div class="stamp">TAXED · DOUBLE PAY</div>
      <p class="taxline">Words carrying <b>${upper(round.taxLetter)}</b> pay ×2 and cost <b>${TOLL_SECONDS}s</b>.</p>
      <div class="ladder">
        <div class="label small">PAYS BY LENGTH</div>
        <div class="laddergrid">
          ${[3, 4, 5, 6, 7, 8].map((n) => `<div class="rung"><span>${n}</span><b>${SCORE_TABLE[n]}</b></div>`).join('')}
        </div>
      </div>
      <div class="taxslip">
        <div class="sliprow"><span>WORDS TAXED</span><b>${round.filed.filter((entry) => entry.taxed).length}</b></div>
        <div class="sliprow"><span>TAX COLLECTED</span><b>${round.filed.filter((entry) => entry.taxed).length * TOLL_SECONDS}s</b></div>
      </div>
      <div class="taxfoot">
        <div class="taxdots">${Array.from({ length: WORDS_PER_TAX }, (_, i) => `<i class="${i < round.taxLeft ? 'on' : ''}"></i>`).join('')}</div>
        <div class="label small">NEW LETTER IN ${round.taxLeft} WORD${round.taxLeft === 1 ? '' : 'S'}</div>
      </div>
    </aside>
    <section class="spell">
      <div class="spellhead">
        <span class="label">SPELL A WORD — 3 TO 8 LETTERS</span>
        ${round.notice ? `<span class="notice">${upper(round.notice)}</span>` : ''}
        <button class="btn ghost mini" data-action="redraw">REDRAW −${REDRAW_SECONDS}s</button>
      </div>
      <div class="build">
        ${picked || ''}
        ${empties}
      </div>
      <div class="preview ${now.kind}">${previewText(now)}</div>
      <div class="tray">${tray}</div>
      ${receipt(round)}
    </section>
    <aside class="panel ledger">
      <div class="label">LEDGER</div>
      <ol>${round.filed.slice(0, 10).map(ledgerRow).join('') || '<li class="empty">NO WORDS FILED YET</li>'}</ol>
      <div class="totals"><span>WORDS ${round.filed.length}</span><span>TAXED ${round.filed.filter((entry) => entry.taxed).length}</span></div>
    </aside>
  </div>
  <footer class="foot">
    <div class="controls">
      <span><kbd>TYPE</kbd> letters</span>
      <span><kbd>BACKSPACE</kbd> undo</span>
      <span><kbd>ENTER</kbd> file</span>
      <span><kbd>CLICK</kbd> a tile to add or remove</span>
    </div>
    <div class="label">PERSONAL BEST <b class="bestnum">${number(best)}</b></div>
  </footer>
</section>`;
}

function previewText(now) {
  if (now.word.length === 0) return 'TYPE OR CLICK A TILE — 3 LETTERS MINIMUM';
  if (now.kind === 'short') return `${now.word.length} OF ${MIN_LETTERS} LETTERS`;
  if (now.kind === 'unknown') return 'NO SUCH WORD IN THE LEDGER';
  if (now.kind === 'repeat') return 'ALREADY FILED — EARN IT TWICE';
  const tax = now.taxed ? ` · ${now.base} × 2` : ` · ${now.base} POINTS`;
  const toll = now.taxed ? ` · TOLL −${TOLL_SECONDS}s` : ' · NO TOLL';
  return `${upper(now.word)} +${now.points}${tax}${toll}`;
}

function receipt(round) {
  const entry = round.last;
  if (entry === null) {
    return `<div class="feedback idle"><div class="text"><span class="label">RECEIPT</span><span class="detail">FILE A WORD TO SEE WHAT IT PAID.</span></div></div>`;
  }
  const letters = entry.letters.map((l) => tile(l.letter, `${l.taxed ? 'taxed' : ''}${entry.reason ? ' bad' : ''}`)).join('');
  if (entry.reason) {
    return `<div class="feedback bad">
      <div class="letters">${letters}</div>
      <div class="text"><span class="label">REJECTED</span><span class="headline">${upper(entry.word)}</span><span class="detail">${REASONS[entry.reason] ?? 'NOT FILED'} · EDIT THE LETTERS AND TRY AGAIN</span></div>
    </div>`;
  }
  const detail = entry.taxed
    ? `TAXED ×2 · ${entry.base} × 2 · TOLL −${entry.toll}s`
    : `CLEAN · ${entry.base} POINTS · NO TOLL`;
  return `<div class="feedback ok">
    <div class="letters">${letters}</div>
    <div class="text"><span class="label">LAST FILED</span><span class="headline">${upper(entry.word)} <b>+${entry.points}</b></span><span class="detail">${detail}</span></div>
  </div>`;
}

function ledgerRow(entry) {
  return `<li><span class="word">${upper(entry.word)}${entry.taxed ? '<em class="taxmark">×2</em>' : ''}</span><span class="pts">+${entry.points}</span></li>`;
}

/** The end screen: what the shift paid, how it was earned, and the way back in. */
export function drawOver(root, round, best) {
  const longest = round.filed.reduce((top, entry) => (entry.word.length > top.length ? entry.word : top), '');
  const taxed = round.filed.filter((entry) => entry.taxed).length;
  const chips = round.filed.slice(0, 5).map((entry) => `<span class="chip${entry.taxed ? ' taxed' : ''}">${upper(entry.word)} <b>+${entry.points}</b></span>`).join('');
  root.innerHTML = `
<section class="screen over">
  <header class="head">${brand('LETTER TAX AUTHORITY')}</header>
  <div class="panel overcard">
    <span class="label">SHIFT CLOSED — THE CLOCK RAN OUT</span>
    <b class="finalscore">${number(round.score)}</b>
    <div class="rank">${rankFor(round.score)}</div>
    <div class="stats">
      <div class="stat"><b>${round.filed.length}</b><span>WORDS FILED</span></div>
      <div class="stat"><b>${taxed}</b><span>TAXED</span></div>
      <div class="stat"><b>${longest ? upper(longest) : '—'}</b><span>LONGEST</span></div>
      <div class="stat"><b>${number(best)}</b><span>PERSONAL BEST</span></div>
    </div>
    <div class="chips">${chips}</div>
    <button class="btn" data-action="again">CLOCK IN AGAIN →</button>
    <span class="hint">OR PRESS <kbd>ENTER</kbd></span>
    <span class="ledgerline">THE LEDGER REMEMBERS ${round.filed.length} WORD${round.filed.length === 1 ? '' : 'S'} THIS SHIFT</span>
  </div>
</section>`;
}

/** Only the clock changes every frame; painting it alone keeps the tray still under the player's hands. */
export function updateClock(root, round) {
  const text = root.querySelector('#clock-text');
  const bar = root.querySelector('#clock-bar');
  const track = root.querySelector('#clock-track');
  if (text === null || bar === null) return;
  text.textContent = clockText(round.clock);
  bar.style.width = `${(round.clock / ROUND_SECONDS) * 100}%`;
  if (track !== null) track.classList.toggle('low', round.clock <= 15);
}
