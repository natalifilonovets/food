'use strict';

const game = document.querySelector('#game');
const resetDialog = document.querySelector('#reset');
const storageKey = 'minions-lunchbox-mission-v1';
const wordById = Object.fromEntries(WORDS.map(word => [word.id, word]));
const cheers = ['Banana-tastic!', 'Great job!', 'You did it!', 'Super spelling!', 'Yummy!'];
const encouragement = ['Oops! Try again!', 'Almost! Look again!', 'You can do it!'];
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function fresh() {
  return { stats: [{}, {}, {}, {}], runs: [null, null, null, null], done: [false, false, false, false], practice: null, sound: false };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.stats?.length === 4 && saved.runs?.length === 4 && saved.done?.length === 4) return saved;
  } catch {}
  return fresh();
}

let state = load();
let view = 'home';
let mission = 0;
let message = '';
let mood = 'neutral';
let wrongChoice = null;
let earnedBanana = false;
let submitting = false;
let audioContext;

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function hasPositionPattern(slots) {
  return slots.some((position, i) => {
    if (i >= 2 && position === slots[i - 1] && position === slots[i - 2]) return true;
    return [2, 3, 4].some(size => {
      if (i + 1 < 2 * size) return false;
      const end = i + 1;
      const block = slots.slice(end - size, end);
      return block.every((value, j) => value === slots[end - 2 * size + j]);
    });
  });
}

function positions() {
  let result;
  do {
    result = shuffle([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
  } while (hasPositionPattern(result));
  return result;
}

function question(id, dir, position = Math.floor(Math.random() * 4)) {
  const options = shuffle(WORDS.filter(word => word.id !== id)).slice(0, 3).map(word => word.id);
  options.splice(position, 0, id);
  return { id, dir, options };
}

function newRun(index) {
  const ids = shuffle(WORDS.map(word => word.id));
  const run = { index: 0, step: null, matched: [], packed: [] };
  if (index === 0) {
    const slots = positions();
    run.items = ids.map((id, i) => question(id, null, slots[i]));
  } else if (index === 1) {
    run.items = [0, 4, 8].map(start => {
      const en = ids.slice(start, start + 4);
      let ru;
      do { ru = shuffle(en); } while (ru.every((id, i) => id === en[i]));
      return { en, ru };
    });
  } else {
    run.items = ids.map(id => ({ id }));
  }
  return run;
}

function issues(includePacking = true) {
  return WORDS.flatMap(({ id }) => {
    const translate = state.stats.slice(0, 2).some(book => book[id]?.errors || book[id]?.hints);
    const spell = state.stats.slice(2, includePacking ? 4 : 3).some(book => book[id]?.errors || book[id]?.hints);
    return translate || spell ? [{ id, translate, spell }] : [];
  });
}

function startPractice() {
  if (!state.practice || state.practice.finished) {
    const items = issues(!state.runs[3]?.orders).slice(0, 12).flatMap(({id, translate, spell}) => {
      const tasks = [];
      if (translate) tasks.push({ ...question(id, shuffle(['en', 'ru'])[0]), type: 0 });
      if (spell) tasks.push({ id, type: 3 });
      return tasks;
    });
    if (!items.length) return finish();
    state.practice = { items, index: 0, step: null, finished: false, packed: [], history: [] };
  }
  view = 'practice';
  message = '';
  mood = 'neutral';
  wrongChoice = null;
  earnedBanana = false;
  save();
  render(true);
}

const bananaCount = () => state.stats.reduce((total, book) => total + Object.values(book).filter(record => record.done).length, 0);
const firstCount = () => state.stats.reduce((total, book) => total + Object.values(book).filter(record => record.first === true).length, 0);
const allDone = () => state.done.every(Boolean);
const currentRun = () => view === 'practice' ? state.practice : state.runs[mission];
const currentItem = () => currentRun().items[currentRun().index];
const type = () => view === 'practice' ? currentItem().type : mission;
const step = () => currentRun().step ??= { errors: 0, hints: 0, solved: false, reveal: false };
const records = (id, index) => state.stats[index][id] ??= { first: null, errors: 0, hints: 0, done: false };
const normalize = value => value.trim().replace(/\s+/gu, ' ').toLowerCase();

function image(group, id, alt = '', cls = '') {
  return `<img class="${cls}" src="assets/${group}/${id}.webp" alt="${alt}" draggable="false">`;
}

const characterFiles = {
  bob: 'images (1)-Photoroom.png',
  kevin: '0afc7b54a85fcca75d557e9f4784d89f-Photoroom.png',
  stuart: 'Minions-Free-PNG-Image-Photoroom.png'
};

function character(name, cls = '') {
  return `<img class="${cls}" src="assets/characters/${encodeURIComponent(characterFiles[name])}" alt="" draggable="false">`;
}

function scene(name) {
  game.style.setProperty('--scene', `url("assets/backgrounds/${name}.webp")`);
}

function updateHeader() {
  const count = bananaCount();
  document.querySelector('#score').textContent = `${count} / 48`;
  document.querySelector('#total').value = count;
  document.querySelectorAll('.banana-collection img').forEach((img, i) => {
    img.style.setProperty('--collect', Math.max(0, Math.min(1, (count - 12 * i) / 12)));
  });
  const sound = document.querySelector('#sound');
  const soundText = state.sound ? 'Sound on' : 'Sound off';
  sound.setAttribute('aria-label', soundText);
  if (view === 'home') sound.innerHTML = menuSoundIcon(state.sound);
  else sound.textContent = soundText;
  sound.setAttribute('aria-pressed', state.sound);
  const completed = state.done.filter(Boolean).length;
  document.querySelector('#menu-completed').textContent = `${completed} / 4`;
  document.querySelector('.menu-hud-stations').hidden = view !== 'home';
  document.querySelector('#menu-reset').hidden = view !== 'home';
}

function showHome() {
  resetMenuGreeting();
  view = 'home';
  render(true);
}

function begin(i) {
  if (!MISSIONS[i]) return;
  state.menuLastStation = i;
  if (i === 1) return beginFactory();
  if (i === 3) return beginPacking();
  mission = i;
  if (!state.runs[i] || state.runs[i].finished) state.runs[i] = newRun(i);
  view = 'mission';
  message = '';
  mood = 'neutral';
  wrongChoice = null;
  earnedBanana = false;
  save();
  render(true);
}

function finish() {
  if (state.runs[3]?.orders && state.runs[3].finished) return packingFinish(false);
  view = 'final';
  render(true);
}

function finalMarkup() {
  scene('party');
  const tricky = issues();
  const passed = WORDS.filter(({id}) => state.stats.every(book => book[id]?.done)).length;
  return `<section class="panel result">
    <h1 tabindex="-1">Lunch is ready!</h1>
    <div class="result-art">${image('props', 'lunchbox', 'Full lunchbox')}${image('props', 'trophy', 'Gold trophy')}${character('bob', 'cheer')}</div>
    <div class="stats"><strong>${bananaCount()} / 48 bananas</strong><strong>${passed} / 12 words completed</strong><strong>${firstCount()} / 48 right first time</strong></div>
    ${state.practice?.finished ? '<p>Practice complete!</p>' : ''}
    ${tricky.length ? `<h2>Words to practise</h2><ul class="tricky">${tricky.map(({id}) => `<li>${wordById[id].en}</li>`).join('')}</ul>` : ''}
    <div class="actions">
      ${tricky.length ? `<button class="primary" data-act="practice">${state.practice && !state.practice.finished ? 'Continue practice' : 'Practise tricky words'}</button>` : ''}
      <button data-act="reset">Play again</button><button data-act="home">Home</button>
    </div></section>`;
}

function missionCompleteMarkup() {
  scene('cold');
  return `<section class="panel photo-complete">
    ${character('bob', 'cheer')}
    <div><h1 tabindex="-1">Mission complete!</h1><p>12 / 12 foods found</p>
      <div class="actions"><button class="primary" data-act="begin" data-value="1">Next mission</button>
        <button data-act="home">Home</button></div>
    </div>
  </section>`;
}

function optionGrid(item, lang, solved) {
  return `<div class="options">${item.options.map(id => {
    const right = solved && id === item.id;
    const wrong = !solved && id === wrongChoice;
    return `<button class="${right ? 'answer-right' : wrong ? 'answer-wrong' : ''}" data-act="answer"
      data-value="${id}" lang="${lang}" ${solved ? 'disabled' : ''}>${wordById[id][lang]}</button>`;
  }).join('')}</div>`;
}

function photoMarkup(item, solved) {
  return `<div class="photo-frame">${image('food', item.id, 'Food to name', 'food')}</div>
    ${optionGrid(item, 'en', solved)}`;
}

function translateMarkup(item, solved) {
  const word = wordById[item.id];
  const answerLang = item.dir === 'en' ? 'ru' : 'en';
  return `<h2 class="translation-prompt" lang="${item.dir}">${word[item.dir]}</h2>${optionGrid(item, answerLang, solved)}`;
}

const speakerIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4ZM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></svg>`;

function maskMarkup(word, current) {
  let index = 0;
  let missing = 0;
  const chunks = word.mask.split(' ').map((part, partIndex) => {
    if (partIndex) index++;
    return [...part].map(char => {
      const position = index++;
      if (char !== '_') return char;
      const hint = current.hints && missing === 0;
      missing++;
      return `<input data-letter="${position}" aria-label="Missing letter ${missing}"
        inputmode="none" maxlength="1" autocomplete="off" autocapitalize="off" spellcheck="false" ${hint ? `readonly value="${word.en[position]}"` : ''}>`;
    }).join('');
  });
  return `<div class="mask">${chunks.map(chunk => `<span class="chunk">${chunk}</span>`).join('')}</div>`;
}

function spellMarkup(item, current, mode) {
  const word = wordById[item.id];
  const prompt = `<div class="spell-picture">${image('food', word.id, '', 'food')}<h2 lang="ru">${word.ru}</h2></div>`;
  if (current.reveal) return prompt + `<h2 class="word">${word.en}</h2><p>Look at the word. Then try again.</p>`;
  const mask = mode === 2;
  const entry = mask ? maskMarkup(word, current) :
    `<input class="spelling" aria-label="English word" placeholder="Type the word"
      autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">`;
  const field = `<div class="spelling-entry">${current.solved ?
    `<div class="entry-placeholder" inert>${entry}</div><h2 class="word">${word.en}</h2>` : entry}</div>`;
  if (mask) return prompt + field +
    `<div class="keyboard" aria-label="Letter keyboard">${[...alphabet].map(letter => `<button data-act="letter"
      data-value="${letter}" ${current.solved ? 'disabled' : ''}>${letter}</button>`).join('')}</div>`;
  return prompt + field + (current.hints ?
    `<p class="note ${current.solved ? 'entry-placeholder' : ''}" ${current.solved ? 'aria-hidden="true"' : ''}>First letter <strong>${word.en[0]}</strong></p>` : '');

}

function exerciseMarkup() {
  const run = currentRun();
  const item = currentItem();
  const mode = type();
  const current = step();
  const practice = view === 'practice';
  const config = MISSIONS[mode];
  const photo = mode === 0 && !practice;
  scene(config.scene);
  const completed = run.index + Number(current.solved);
  const total = practice ? run.items.length : 12;
  const speaker = current.solved ? item.id : null;
  const feedback = message || (current.solved ? 'Great job!' : '');
  const spell = mode >= 2;
  const body = photo ? photoMarkup(item, current.solved) : spell ? spellMarkup(item, current, mode) : translateMarkup(item, current.solved);
  const tip = photo ? 'Look at the picture. Pick the word.' : mode === 0 ? 'Choose the translation.' : config.tip;
  const last = completed === total;
  const guideName = config.guide[0].toUpperCase() + config.guide.slice(1);
  return `<section class="mission-head"><div class="mission-title"><p class="eyebrow">${practice ? 'Practice' : config.room}</p>
    <h1 tabindex="-1">${practice && mode === 0 ? 'Translation' : config.title}</h1></div>
    <div class="mission-meter"><strong>${completed} / ${total}</strong>
      <div class="mission-segments" role="progressbar" aria-label="Mission progress" aria-valuenow="${completed}" aria-valuemax="${total}">
        ${Array.from({ length: total }, (_, i) => `<span ${i < completed ? 'class="filled"' : ''}></span>`).join('')}
      </div>
    </div></section>
    <div class="work"><section class="panel exercise ${photo ? 'photo-exercise' : mode === 2 ? 'label-exercise' : ''}">${body}
      <div class="actions exercise-controls ${practice ? 'practice-controls' : ''}">
        ${speaker ? `<button class="listen" data-act="listen" data-value="${speaker}" aria-label="Listen" title="Listen">${speakerIcon}</button>` : ''}
        ${current.solved ? `<button class="primary next-question" data-act="next">${photo && last ? 'Finish' : 'Next question'} <span aria-hidden="true">➜</span></button>` : current.reveal ?
          '<button class="primary" data-act="hide">Try it</button>' : spell ?
          '<button class="primary" data-act="check">Check</button>' : ''}
        ${spell && !current.solved && !current.reveal && (mode === 3 || current.errors >= 2) ?
          `<button data-act="hint" ${current.errors < 2 || current.hints ? 'disabled' : ''}>Hint</button>` : ''}
        ${mode === 3 && !current.solved && !current.reveal ? '<button data-act="clear">Clear</button>' : ''}
        ${mode === 3 && current.errors >= 3 && !current.solved && !current.reveal ? '<button data-act="reveal">Show word</button>' : ''}
        ${practice ? '<button class="save-practice" data-act="final">Save and exit</button>' : ''}
      </div></section>
      <aside class="guide guide-${mood}">
        <div class="speech" role="status">${feedback || tip}</div>
        <div class="guide-art">${character(config.guide, mood === 'happy' ? 'cheer' : mood === 'thinking' ? 'ponder' : '')}
          ${mode === 2 ? image('props', 'printer', '', `prop ${current.solved ? 'cheer' : ''}`) : ''}
          ${mode === 3 ? `<div class="packing-art">${image('props', run.packed.length ? 'lunchbox' : 'empty', '', 'prop')}
            ${current.solved ? image('food', item.id, '', 'prop flight') : ''}</div>` : ''}
          ${mode === 0 && practice && current.solved ? image('food', item.id, '', 'prop translation-food flight') : ''}
          ${earnedBanana ? image('props', 'banana', '', 'earned-banana') : ''}
        </div><p class="guide-name">${guideName}</p>
      </aside></div>`;
}

function watchImages() {
  for (const img of document.images) {
    img.onerror = () => { img.dataset.missing = ''; };
    if (img.complete && !img.naturalWidth) img.dataset.missing = '';
  }
}

function render(focus = false) {
  updateHeader();
  game.classList.toggle('menu-mode', view === 'home');
  document.body.classList.toggle('menu-page', view === 'home');
  game.classList.toggle('gameplay', view === 'mission' || view === 'practice');
  game.classList.toggle('factory-mode', view === 'factory' || view === 'factory-results');
  document.body.classList.toggle('factory-page', view === 'factory' || view === 'factory-results');
  const packing = view === 'packing' || view === 'packing-review' || view === 'packing-party';
  game.classList.toggle('packing-mode', packing);
  game.innerHTML = packing ? packingMarkup() : view === 'factory' || view === 'factory-results' ? factoryMarkup() : view === 'home' ? homeMarkup() : view === 'final' ? finalMarkup() : view === 'mission-complete' ? missionCompleteMarkup() : exerciseMarkup();
  watchImages();
  restoreDraft();
  if (packing) restorePackingInput();
  if (focus) {
    window.scrollTo(0, 0);
    if (game.querySelector('.label-exercise [data-letter]:not([readonly]):not([inert] [data-letter])')) focusEntry();
    else game.querySelector('h1')?.focus({ preventScroll: true });
  }
}

function speak(id) { sayEnglish(wordById[id].en); }

function sayEnglish(text) {
  if (!state.sound || !('speechSynthesis' in window)) return;
  const engine = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = engine.getVoices().find(candidate => /^en[-_]GB$/i.test(candidate.lang));
  if (voice) utterance.voice = voice;
  utterance.lang = 'en-GB';
  utterance.rate = 0.85;
  engine.cancel();
  engine.speak(utterance);
}

function chime() {
  if (!state.sound || !window.AudioContext) return;
  try {
    audioContext ??= new AudioContext();
    audioContext.resume().catch(() => {});
    const start = audioContext.currentTime;
    [523, 659, 784].forEach((frequency, index) => {
      const t = start + index * 0.075;
      const tone = audioContext.createOscillator();
      const gain = audioContext.createGain();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      tone.connect(gain).connect(audioContext.destination);
      tone.start(t);
      tone.stop(t + 0.13);
    });
  } catch {}
}

function attemptRecord(id, mode) {
  if (view === 'mission') return records(id, mode);
  const run = currentRun();
  return run.history[run.index] ??= { id, type: mode, first: null, errors: 0, hints: 0, done: false };
}

function answer(id, correct, selectedId) {
  const run = currentRun();
  const current = step();
  const mode = type();
  if (current.solved || current.reveal) return;
  const record = attemptRecord(id, mode);
  earnedBanana = view === 'mission' && correct && !record.done;
  wrongChoice = correct ? null : selectedId;
  record.first ??= correct;
  if (correct) record.done = true;
  else record.errors++;
  if (correct) {
    mood = 'happy';
    message = cheers[run.index % cheers.length];
    current.solved = true;
    if (mode === 3 && !run.packed.includes(id)) run.packed.push(id);
    chime();
    speak(id);
  } else {
    current.errors++;
    mood = 'thinking';
    message = encouragement[(current.errors - 1) % encouragement.length];
  }
  save();
  render();
  if (!correct && mode >= 2) focusEntry();
  else if (current.solved) game.querySelector('[data-act="next"]').focus({ preventScroll: true });
  else game.querySelector(`[data-act="answer"][data-value="${selectedId}"]`)?.focus({ preventScroll: true });
}

function noteDraft() {
  const entry = game.querySelector('.spelling');
  const current = step();
  current.draft = entry ? entry.value : [...game.querySelectorAll('[data-letter]')].map(input => input.value);
  save();
}

function restoreDraft() {
  if (view !== 'practice' && view !== 'mission') return;
  const draft = step().draft;
  const entry = game.querySelector('.spelling');
  if (entry && typeof draft === 'string') entry.value = draft;
  if (Array.isArray(draft)) game.querySelectorAll('[data-letter]').forEach((input, i) => {
    if (!input.readOnly) input.value = draft[i] || '';
  });
}

function focusEntry() {
  const target = [...game.querySelectorAll('[data-letter]:not([readonly])')].find(input => !input.value) ||
    game.querySelector('.spelling, [data-letter]:not([readonly])');
  target?.focus({ preventScroll: true });
  target?.select();
}

function check() {
  const item = currentItem();
  const word = wordById[item.id];
  const fields = [...game.querySelectorAll('[data-letter]')];
  const entry = game.querySelector('.spelling');
  if (!entry && !fields.length) return;
  if ((entry && !normalize(entry.value)) || fields.some(input => !input.value)) {
    const status = game.querySelector('.speech');
    status.textContent = fields.length ? 'Fill in each box.' : 'Type a word first.';
    focusEntry();
    return;
  }
  const correct = entry ? normalize(entry.value) === normalize(word.en) :
    fields.every(input => normalize(input.value) === normalize(word.en[Number(input.dataset.letter)]));
  noteDraft();
  answer(item.id, correct);
}

function addHint() {
  const current = step();
  if (current.errors < 2 || current.hints || current.solved) return;
  const id = currentItem().id;
  current.hints++;
  attemptRecord(id, type()).hints++;
  message = 'Here is one letter.';
  save();
  render();
  focusEntry();
}

function next() {
  const run = currentRun();
  if (!step().solved) return;
  run.index++;
  run.step = null;
  run.matched = [];
  mood = 'neutral';
  wrongChoice = null;
  earnedBanana = false;
  message = '';
  if (run.index >= run.items.length) {
    run.finished = true;
    if (view === 'practice') {
      save();
      return finish();
    }
    state.done[mission] = true;
    save();
    if (mission === 0) {
      view = 'mission-complete';
      return render(true);
    }
    if (mission === 3) return finish();
    return showHome();
  }
  save();
  render(true);
}

let lastLetter;
function setLetter(input, value) {
  input.value = value.replace(/[^a-z]/gi, '').slice(-1).toLowerCase();
  lastLetter = input;
  if (input.value) {
    const fields = [...game.querySelectorAll('[data-letter]:not([readonly])')];
    const following = fields[fields.indexOf(input) + 1];
    if (following) {
      following.focus();
      following.select();
      lastLetter = following;
    }
  }
  noteDraft();
}

function screenLetter(letter) {
  const fields = [...game.querySelectorAll('[data-letter]:not([readonly])')];
  const input = fields.includes(lastLetter) ? lastLetter : fields.find(field => !field.value) || fields[0];
  if (!input) return;
  input.focus({ preventScroll: true });
  input.select();
  setLetter(input, letter);
}

function toggleSound() {
  state.sound = !state.sound;
  if (!state.sound) window.speechSynthesis?.cancel();
  save();
  updateHeader();
}

function perform(action, value) {
  if (action === 'home') return showHome();
  if (action === 'begin') return view === 'home' ? openMenuStation(Number(value)) : begin(Number(value));
  if (action === 'menu-greeting') return advanceMenuGreeting();
  if (action === 'final') return finish();
  if (action === 'practice') return startPractice();
  if (action === 'reset') return resetDialog.showModal();
  if (view === 'factory' || view === 'factory-results') return factoryAction(action, value);
  if (view === 'packing' || view === 'packing-review' || view === 'packing-party') return packingAction(action);
  if (view !== 'mission' && view !== 'practice') return;
  switch (action) {
    case 'answer': answer(currentItem().id, currentItem().id === value, value); break;
    case 'next': next(); break;
    case 'letter': screenLetter(value); break;
    case 'check': check(); break;
    case 'hint': addHint(); break;
    case 'clear':
      game.querySelector('.spelling').value = '';
      noteDraft();
      focusEntry();
      break;
    case 'reveal': {
      const record = attemptRecord(currentItem().id, type());
      record.reveals = (record.reveals || 0) + 1;
      step().reveal = true;
      step().draft = '';
      message = '';
      save();
      render();
      game.querySelector('[data-act="hide"]').focus();
      break;
    }
    case 'hide':
      step().reveal = false;
      save();
      render();
      focusEntry();
      break;
    case 'listen':
      if (!state.sound) toggleSound();
      speak(value);
      break;
  }
}

game.addEventListener('click', event => {
  const button = event.target.closest('button[data-act]');
  if (!button || button.disabled || submitting) return;
  submitting = true;
  try { perform(button.dataset.act, button.dataset.value); }
  finally { submitting = false; }
});
game.addEventListener('focusin', event => {
  if (event.target.matches('[data-letter]:not([readonly])')) {
    lastLetter = event.target;
    event.target.select();
  }
});
game.addEventListener('input', event => {
  if (event.target.matches('[data-letter]')) setLetter(event.target, event.data ?? event.target.value);
  if (event.target.matches('.spelling')) noteDraft();
});
game.addEventListener('keydown', event => {
  if (event.key === 'Backspace' && event.target.matches('[data-letter]') && !event.target.value) {
    const fields = [...game.querySelectorAll('[data-letter]:not([readonly])')];
    const previous = fields[fields.indexOf(event.target) - 1];
    if (previous) {
      event.preventDefault();
      previous.value = '';
      previous.focus();
      noteDraft();
    }
  }
});
document.addEventListener('keydown', event => {
  if (
    view === 'mission' && mission === 2 && !step().solved && !resetDialog.open &&
    !event.defaultPrevented && !event.repeat && !event.isComposing && !event.metaKey && !event.ctrlKey && !event.altKey &&
    /^[a-z]$/i.test(event.key) && !event.target.matches('[data-letter]:not([readonly])')
  ) {
    event.preventDefault();
    screenLetter(event.key);
    return;
  }
  if (event.key !== 'Enter' || event.repeat || event.isComposing || resetDialog.open || event.target.closest('button')) return;
  const button = game.querySelector('[data-act="next"], [data-act="check"]');
  if (button) {
    event.preventDefault();
    button.click();
  }
});
document.querySelector('#home').addEventListener('click', showHome);
document.querySelector('#sound').addEventListener('click', toggleSound);
document.querySelector('#menu-reset').addEventListener('click', () => {
  cancelMenuEntry();
  resetDialog.showModal();
});
resetDialog.querySelector('form').addEventListener('submit', event => {
  if (event.submitter?.value !== 'reset') return;
  const sound = state.sound;
  state = fresh();
  state.sound = sound;
  save();
  showHome();
});

render();
