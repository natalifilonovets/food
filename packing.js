'use strict';

const packingOrders = {
  sausages: ['Can I have some', ', please?'],
  milk: ["There isn't any", 'in my glass.'],
  pasta: ["I'd like some", 'for dinner.'],
  biscuits: ['Have we got any', 'for the party?'],
  rice: ['There is some', 'on my plate.'],
  carrots: ["We haven't got any", 'for the soup.'],
  'orange-juice': ['Can I have some', 'to drink?'],
  potatoes: ['There are some', 'in the kitchen.'],
  meat: ['Is there any', 'in the fridge?'],
  cake: ["I'd like some", 'for my birthday.'],
  popcorn: ["Let's have some", 'and watch a film!'],
  coke: ['Is there any', 'in your glass?']
};

const packingMotion = matchMedia('(prefers-reduced-motion: reduce)');
let packingPhase = 'idle';
let packingTimer;
let packingLine = '';
let packingReward = false;
let packingWrong = false;
let packedSentence = null;

const packingMain = () => state.runs[3];
const packingRun = () => packingMain().review?.active ? packingMain().review : packingMain();
const packingStep = () => packingRun().step ??= { solved: false, draft: '', hints: 0 };
const packingId = () => packingRun().items[packingRun().index].id;
const packingArt = (name, cls = '') => image('packing', name, '', cls);
const packingReviewing = () => Boolean(packingMain().review?.active);

function beginPacking() {
  clearTimeout(packingTimer);
  const old = packingMain();
  if (!old || (old.finished && !old.review?.active && !old.reviewPending)) {
    state.runs[3] = { ...newRun(3), orders: true, tricky: [], earned: 0 };
  } else if (!old.orders) {
    old.orders = true;
    old.tricky = Object.keys(state.stats[3]).filter(id => state.stats[3][id].errors || state.stats[3][id].hints);
    old.earned = 0;
  }
  packedSentence = null;
  if (packingMain().finished && !packingReviewing()) return packingFinish(false);
  view = 'packing';
  save();
  if (packingStep().solved) {
    packedSentence = packingId();
    startPackingTransfer();
  } else bringPackingOrder(true);
}

function packingSentence(id) {
  const [before, after] = packingOrders[id];
  return before + ' ' + wordById[id].en + (after.startsWith(',') ? '' : ' ') + after;
}

function packingHint(id, hints) {
  if (!hints) return '';
  const word = wordById[id].en;
  if (hints === 1) return 'First letter: ' + word[0];
  return word.split(' ').map(part => [...part].map((letter, i) => i ? '_' : letter).join(' ')).join('   ');
}

function packingBox(run) {
  const available = run.packed.length;
  const count = packingPhase === 'shipping' ? available : run.index + Number(packingStep().solved);
  const start = count && count % 4 === 0 && (packingStep().solved || packingPhase === 'shipping') ?
    count - 4 : Math.floor(run.index / 4) * 4;
  const items = run.packed.slice(start, start + 4);
  return `<div class="pack-box" aria-label="Lunchbox with ${items.length} products">
    ${packingArt('box-open', 'pack-box-back')}${packingArt('tray', 'pack-tray')}
    <div class="pack-slots">${Array.from({ length: 4 }, (_, i) =>
      `<div class="pack-slot ${packingPhase === 'packing' && i === items.length - 1 ? 'slot-new' : ''}">${items[i] ? image('food', items[i], wordById[items[i]].en) : ''}</div>`).join('')}</div>
    ${packingArt('box-front', 'pack-front')}
    ${packingPhase === 'shipping' ? `${packingArt('box-closed', 'pack-lid')}<span class="pack-tick" aria-hidden="true">✓</span>` : ''}
  </div>`;
}

function packingBob() {
  if (packingPhase === 'packing' || packingPhase === 'shipping' || view === 'packing-party') {
    return character('bob', 'cheer');
  }
  return character('bob', packingWrong ? 'ponder' : '');
}

function packingMarkup() {
  if (view === 'packing-party') return packingPartyMarkup();
  if (view === 'packing-review') return packingReviewMarkup();
  scene('packing');
  const main = packingMain();
  const run = packingRun();
  const id = packingId();
  const current = packingStep();
  const review = packingReviewing();
  const [before, after] = packingOrders[id];
  const hasComma = after.startsWith(',');
  const idle = packingPhase === 'idle';
  const packed = main.packed.length;
  const boxes = Math.floor(packed / 4);
  const speech = packingLine || (review ? 'Let’s pack these again!' : main.index ? 'What food is it?' : "I'm hungry! Let's pack my lunchbox!");
  return `<section class="pack-header">
    <div><h1 tabindex="-1">${review ? 'Pack the Lunchbox · Practice' : MISSIONS[3].title}</h1>
      <p>Read the order. Type the food.</p></div>
    <div class="pack-progress"><strong>${review ? `${run.packed.length}/${run.items.length} orders` : `${packed}/12 foods`}</strong>
      <div class="pack-mini-boxes" aria-label="${boxes} of 3 lunchboxes packed">${Array.from({ length: 3 }, (_, i) =>
        packingArt(i < boxes ? 'box-closed' : 'box-open', i < boxes ? 'box-done' : '')).join('')}</div>
    </div>
  </section>
  <div class="pack-floor pack-${packingPhase}">
    <div class="pack-machinery" aria-hidden="true">
      ${image('factory', 'belt', '', 'pack-belt')}
      <div class="pack-treads"></div>
      ${packingArt('machine', 'pack-machine')}
      ${packingArt('arm', 'pack-arm')}
    </div>
    <section class="pack-order" aria-label="Food order">
      <div class="pack-product">${image('food', id)}</div>
      <div class="pack-terminal">
        <form class="pack-form" autocomplete="off">
          <div class="pack-sentence">
            <span>${before}</span>
            <span class="pack-blank"><input id="pack-entry" lang="en" type="text" aria-label="Missing food in: ${before} blank ${after}"
              autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="60"
              class="${current.solved ? 'entry-right' : packingWrong ? 'entry-wrong' : ''}" ${idle ? '' : 'readonly'}>${hasComma ? ',' : ''}</span>
            <span>${hasComma ? after.slice(2) : after}</span>
          </div>
          <div class="pack-hint-text" aria-live="polite">${packingHint(id, current.hints)}</div>
          <div class="pack-controls">
            <button type="button" class="pack-icon" data-act="pack-hint" aria-label="Hint" title="Hint" ${!idle || current.hints >= 2 ? 'disabled' : ''}>${packingArt('bulb')}</button>
            <button type="button" class="pack-icon pack-listen" data-act="pack-listen" aria-label="Listen to the full sentence" title="Listen to the full sentence" ${packedSentence ? '' : 'disabled'}>${speakerIcon}</button>
            <button type="submit" class="pack-check" ${idle ? '' : 'disabled'}>${packingArt('check-button')}<span>Check &amp; Pack</span></button>
          </div>
        </form>
      </div>
    </section>
    <aside class="pack-bob">
      <p class="pack-speech" role="status">${speech}</p>
      ${packingBob()}
      ${packingBox(run)}
    </aside>
    ${packingReward ? image('props', 'banana', '', 'pack-award') : ''}
  </div>`;
}

function packingReviewMarkup() {
  scene('party');
  const main = packingMain();
  return `<section class="pack-review-offer">
    ${packingBob()}
    <div><h1 tabindex="-1">Three lunchboxes packed!</h1>
      <p>${main.tricky.length} ${main.tricky.length === 1 ? 'word needs' : 'words need'} another try before the party.</p>
      <div class="actions"><button class="primary" data-act="pack-review">Practise tricky words</button>
        <button data-act="pack-celebrate">Go to the party</button></div></div>
  </section>`;
}

function packingPartyMarkup() {
  scene('party');
  const main = packingMain();
  const earlier = issues(false);
  const reviewOrders = main.tricky.length && !main.review?.finished;
  return `<section class="pack-party">
    ${packingArt('bunting', 'party-bunting')}${packingArt('balloons', 'party-balloons')}
    <div class="party-heading"><h1 tabindex="-1">BANANA PARTY!</h1>
      <p class="pack-speech">You did it! Let's have a party!</p></div>
    <div class="party-tableau">
      <div class="party-cast">${character('kevin', 'party-kevin')}${packingBob()}${character('stuart', 'party-stuart')}</div>
      ${packingArt('table', 'party-table')}
      <div class="party-foods">${main.packed.map((id, i) => `<div style="--place:${i}">${image('food', id, wordById[id].en)}</div>`).join('')}</div>
    </div>
    ${packingArt('confetti', 'party-confetti')}
    <div class="party-results">
      <strong>${main.packed.length}/12 foods packed</strong><strong>${bananaCount()}/48 bananas</strong><strong>${firstCount()}/48 right first time</strong>
      <div class="actions">
        ${earlier.length ? '<button data-act="practice">Review earlier stations</button>' : ''}
        ${reviewOrders ? '<button data-act="pack-review">Practise lunchbox orders</button>' : ''}
        ${packedSentence ? '<button data-act="pack-listen">Listen to last order</button>' : ''}<button data-act="reset">Play again</button><button data-act="home">Home</button>
      </div>
    </div>
  </section>`;
}

function restorePackingInput() {
  if (view !== 'packing') return;
  const input = document.querySelector('#pack-entry');
  const current = packingStep();
  input.value = current.solved ? wordById[packingId()].en : current.draft || '';
}

function bringPackingOrder(focus) {
  packingPhase = 'arriving';
  packingLine = '';
  packingWrong = false;
  packingReward = false;
  render(focus);
  if (focus) document.querySelector('#pack-entry')?.focus({ preventScroll: true });
  const run = packingRun();
  packingTimer = setTimeout(() => {
    if (view !== 'packing' || packingPhase !== 'arriving' || run !== packingRun()) return;
    packingPhase = 'idle';
    render();
    document.querySelector('#pack-entry')?.focus({ preventScroll: true });
  }, packingMotion.matches ? 35 : 520);
}

function checkPacking() {
  if (view !== 'packing' || packingPhase !== 'idle' || packingStep().solved) return;
  const input = document.querySelector('#pack-entry');
  const current = packingStep();
  const id = packingId();
  const value = input.value.trim().toLowerCase();
  if (!value) {
    packingLine = 'Type the missing food.';
    game.querySelector('.pack-speech').textContent = packingLine;
    input.focus({ preventScroll: true });
    return;
  }
  current.draft = input.value;
  const right = value === wordById[id].en.toLowerCase();
  if (!packingReviewing()) {
    const record = records(id, 3);
    record.first ??= right;
    packingReward = right && !record.done;
    if (right) {
      record.done = true;
      if (packingReward) packingMain().earned++;
    } else {
      record.errors++;
      rememberPackingTricky(id);
    }
  }
  if (!right) {
    packingWrong = true;
    packingLine = 'Almost! Check the spelling and try again.';
    save();
    render();
    document.querySelector('#pack-entry')?.focus({ preventScroll: true });
    return;
  }
  current.solved = true;
  packingRun().packed.push(id);
  packedSentence = id;
  packingWrong = false;
  packingLine = cheers[packingRun().index % cheers.length];
  chime();
  save();
  startPackingTransfer();
}

function rememberPackingTricky(id) {
  if (!packingMain().tricky.includes(id)) packingMain().tricky.push(id);
}

function setPackVector(el, target, key) {
  if (!el || !target) return;
  const from = el.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  el.style.setProperty(`--${key}-x`, to.x + to.width / 2 - from.x - from.width / 2 + 'px');
  el.style.setProperty(`--${key}-y`, to.y + to.height / 2 - from.y - from.height / 2 + 'px');
}

function startPackingTransfer() {
  packingPhase = 'packing';
  render();
  setPackVector(game.querySelector('.pack-product'), game.querySelector('.slot-new'), 'pack-travel');
  setPackVector(game.querySelector('.pack-award'), document.querySelector('.banana-collection'), 'pack-award');

  const run = packingRun();
  packingTimer = setTimeout(() => {
    if (view !== 'packing' || run !== packingRun() || packingPhase !== 'packing') return;
    if (run.packed.length % 4 !== 0 && run.index + 1 !== run.items.length) return advancePacking();
    packingPhase = 'shipping';
    packingReward = false;
    packingLine = 'Lunchbox ready!';
    render();
    packingTimer = setTimeout(() => {
      if (view === 'packing' && run === packingRun() && packingPhase === 'shipping') advancePacking();
    }, packingMotion.matches ? 70 : 840);
  }, packingMotion.matches ? 135 : 1560);
}

function advancePacking() {
  const run = packingRun();
  run.index++;
  run.step = null;
  if (run.index >= run.items.length) {
    run.finished = true;
    if (packingReviewing()) {
      run.active = false;
      packingMain().reviewPending = false;
    } else {
      state.done[3] = true;
      run.reviewPending = run.tricky.length > 0;
    }
    save();
    return packingFinish(true);
  }
  save();
  bringPackingOrder(false);
}

function packingFinish(music) {
  if (packingReviewing()) return beginPacking();
  clearTimeout(packingTimer);
  view = packingMain().reviewPending ? 'packing-review' : 'packing-party';
  render(true);
  if (music && view === 'packing-party') playPackingParty();
}

function packingAction(action) {
  if (action === 'pack-review' && (view === 'packing-review' || view === 'packing-party')) {
    const main = packingMain();
    main.review ??= { items: shuffle(main.tricky).map(id => ({ id })), packed: [], index: 0, step: null, active: true };
    main.review.active = true;
    main.reviewPending = true;
    view = 'packing';
    packedSentence = null;
    save();
    bringPackingOrder(true);
  }
  if (action === 'pack-celebrate' && view === 'packing-review') {
    packingMain().reviewPending = false;
    if (packingMain().review) packingMain().review.active = false;
    save();
    packingFinish(true);
  }
  if (action === 'pack-listen' && packedSentence) {
    if (!state.sound) toggleSound();
    sayEnglish(packingSentence(packedSentence));
  }
  if (action === 'pack-hint' && view === 'packing' && packingPhase === 'idle') {
    const current = packingStep();
    if (current.hints >= 2) return;
    current.hints++;
    if (!packingReviewing()) {
      records(packingId(), 3).hints++;
      rememberPackingTricky(packingId());
    }
    save();
    render();
    document.querySelector('#pack-entry')?.focus({ preventScroll: true });
  }
}

function playPackingParty() {
  if (!state.sound || !window.AudioContext) return;
  try {
    audioContext ??= new AudioContext();
    audioContext.resume().catch(() => {});
    const start = audioContext.currentTime;
    [392, 523, 659, 784, 659, 880, 784, 1047].forEach((frequency, index) => {
      const t = start + index * .15;
      const tone = audioContext.createOscillator();
      const gain = audioContext.createGain();
      tone.type = 'triangle';
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(.001, t);
      gain.gain.linearRampToValueAtTime(.065, t + .022);
      gain.gain.exponentialRampToValueAtTime(.001, t + .24);
      tone.connect(gain).connect(audioContext.destination);
      tone.start(t);
      tone.stop(t + .25);
    });
  } catch {}
}

game.addEventListener('submit', event => {
  if (!event.target.matches('.pack-form')) return;
  event.preventDefault();
  checkPacking();
});
game.addEventListener('input', event => {
  if (view !== 'packing' || !event.target.matches('#pack-entry') || packingPhase !== 'idle') return;
  packingStep().draft = event.target.value;
  event.target.classList.remove('entry-wrong');
  packingWrong = false;
  save();
});
document.querySelector('#home').addEventListener('click', () => clearTimeout(packingTimer));
