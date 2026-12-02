'use strict';

const factoryCheers = ['Banana-tastic!', 'Great job!', 'Perfect match!', 'Well done!', 'Amazing!', 'You’ve got it!', 'Super sorting!', 'High five!'];
const factoryOops = ['Oops! Try another one!', 'Not quite!', 'Let’s try again!', 'Almost!', 'You can do it!'];
const factoryIntro = 'Oh no! The food labels are mixed up! Help me sort them!';
const reducedFactoryMotion = matchMedia('(prefers-reduced-motion: reduce)');
let factorySelection = null;
let factoryFeedback = null;
let factoryPhase = 'idle';
let factoryTimer;
let factoryPointer = null;
let suppressFactoryClick = false;

const factoryMain = () => state.runs[1];
const factoryRound = () => factoryMain().review?.active ? factoryMain().review : factoryMain();
const factoryReview = () => Boolean(factoryMain().review?.active);
const factoryArt = (name, cls = '') => image('factory', name, '', cls);

function clearFactoryEffects() {
  clearTimeout(factoryTimer);
  endFactoryPointer();
  factoryFeedback = null;
  factorySelection = null;
  factoryPhase = 'idle';
}

function beginFactory() {
  clearFactoryEffects();
  if (!factoryMain() || (factoryMain().finished && !factoryMain().review?.active && (state.done[1] || !factoryMain().review))) {
    state.runs[1] = Object.assign(newRun(1), { misses: [], earned: 0 });
  }
  mission = 1;
  const run = factoryMain();
  run.misses ??= Object.keys(state.stats[1]).filter(id => state.stats[1][id].errors);
  run.earned ??= 0;
  if (run.finished && !run.review?.active) {
    view = 'factory-results';
    save();
    return render(true);
  }
  view = 'factory';
  save();
  showDelivery(true);
}

function showDelivery(focus) {
  factoryPhase = 'arriving';
  render(focus);
  factoryTimer = setTimeout(() => {
    if (view !== 'factory' || factoryPhase !== 'arriving') return;
    factoryPhase = 'idle';
    render();
  }, reducedFactoryMotion.matches ? 35 : 540);
}

function makeFactoryReview(ids) {
  const shuffled = shuffle(ids);
  return {
    items: Array.from({ length: Math.ceil(ids.length / 4) }, (_, round) => {
      const en = shuffled.slice(round * 4, round * 4 + 4);
      let ru = shuffle(en);
      if (en.length > 1 && en.every((id, i) => id === ru[i])) ru = [...ru.slice(1), ru[0]];
      return { en, ru };
    }),
    index: 0, matched: [], active: false, finished: false
  };
}

function factoryCargo(id, run) {
  const sorted = run.matched.includes(id);
  const selected = id === factorySelection;
  const returning = factoryFeedback?.kind === 'wrong' && id === factoryFeedback.source;
  return `<button class="factory-cargo ${sorted ? 'stowed' : ''} ${selected ? 'held' : ''} ${returning ? 'returning' : ''}"
      data-act="factory-pick" data-value="${id}" aria-pressed="${selected}" aria-label="${wordById[id].en}"
      ${sorted || factoryPhase !== 'idle' ? 'disabled' : ''}>
    ${factoryArt('crate')}<span lang="en">${wordById[id].en}</span>
  </button>`;
}

function factoryContainer(id, run) {
  const sorted = run.matched.includes(id);
  const landing = sorted && factoryFeedback?.kind === 'right' && id === factoryFeedback.target && factoryPhase === 'idle';
  const wrong = factoryFeedback?.kind === 'wrong' && id === factoryFeedback.target;
  const closing = factoryPhase === 'shipping';
  return `<button class="factory-bin ${landing ? 'landed' : ''} ${wrong ? 'misdrop' : ''}"
    data-act="factory-drop" data-value="${id}" lang="ru" ${sorted || factoryPhase !== 'idle' ? 'disabled' : ''}>
    ${factoryArt(sorted ? 'bin-filled' : 'bin-open', 'bin-shell')}
    ${sorted ? `<span class="bin-contents">${image('food', id)}${landing ? factoryArt('crate', 'dropping-crate') : ''}</span>` : ''}
    ${closing ? factoryArt('bin-closed', 'bin-lid') : ''}
    ${sorted || wrong ? factoryArt(sorted ? 'lamp-green' : 'lamp-orange', 'bin-indicator') : ''}
    ${landing ? '<span class="bin-sparks" aria-hidden="true">✦ ✧ ✦</span>' : ''}
    <span class="bin-label">${wordById[id].ru}</span>
  </button>`;
}

function factoryMarkup() {
  scene('conveyor');
  const main = factoryMain();
  const run = factoryRound();
  const sortedCount = main.finished ? 12 : main.index * 4 + main.matched.length;
  if (view === 'factory-results') return factoryResults(main, sortedCount);
  const item = run.items[run.index];
  const ready = run.matched.length === item.en.length;
  const shipping = factoryPhase === 'shipping';
  const speech = shipping ? 'Here we go!' : factoryFeedback?.line || (ready ? 'Start the conveyor!' : factoryReview() ? 'Let’s sort these again!' : run.index ? 'Another delivery!' : factoryIntro);
  const pose = shipping ? 'operating' : ready ? 'pointing' : factoryFeedback?.kind === 'right' ? 'happy' : factoryFeedback?.kind === 'wrong' ? 'surprised' : 'normal';
  return `<section class="factory-heading">
    <div><h1 tabindex="-1">${factoryReview() ? 'Food Conveyor · Practice' : MISSIONS[1].title}</h1>
      <p>Drag each box into the correct container!</p></div>
    <div class="factory-progress"><strong>${sortedCount}/12</strong><progress value="${sortedCount}" max="12" aria-label="Foods sorted"></progress></div>
  </section>
  <div class="factory-floor phase-${factoryPhase} ${item.en.length < 4 ? 'short-delivery' : ''}">
    <section class="factory-lanes" aria-label="Sorting floor">
      <div class="factory-infeed">
        ${factoryArt('belt', 'factory-belt')}${factoryArt('tunnel-in', 'intake')}<i class="factory-steam" aria-hidden="true"></i>
        <div class="factory-rollers" aria-hidden="true"></div>
        <div class="factory-cargo-row" style="--cargo-count:${item.en.length}">${item.en.map(id => factoryCargo(id, run)).join('')}</div>
      </div>
      <div class="factory-outfeed">
        ${factoryArt('belt', 'factory-belt')}${factoryArt('turbine', 'factory-turbine')}${factoryArt('tunnel-out', 'outlet')}
        <div class="factory-rollers" aria-hidden="true"></div>
        <div class="factory-bin-row" style="--cargo-count:${item.en.length}">${item.ru.map(id => factoryContainer(id, run)).join('')}</div>
      </div>
    </section>
    <aside class="factory-operator">
      <p class="factory-speech" role="status">${speech}</p>
      <div class="factory-kevin pose-${pose}">${character('kevin')}${factoryFeedback?.reward && !shipping ? factoryArt('reward', 'factory-reward') : ''}</div>
      <div class="factory-console">
        ${factoryArt('console', 'console-body')}${factoryArt('gear', 'factory-gear')}
        ${factoryArt(shipping || ready ? 'lamp-green' : 'lamp-orange', 'console-lamp')}
        <button class="factory-lever" data-act="factory-launch" aria-label="Pull the conveyor lever" ${!ready || factoryPhase !== 'idle' ? 'disabled' : ''}>${factoryArt('lever')}</button>
        <button class="factory-start" data-act="factory-launch" aria-label="Start the conveyor" ${!ready || factoryPhase !== 'idle' ? 'disabled' : ''}>${factoryArt('start')}<span>Start</span></button>
      </div>
    </aside>
  </div>`;
}

function factoryResults(run, count) {
  const pending = run.misses.length && !run.review?.finished;
  return `<section class="factory-results">
    <div class="factory-celebration" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
    <div class="factory-kevin pose-happy">${character('kevin')}${factoryArt('reward', 'factory-result-banana')}</div>
    <div><h1 tabindex="-1">MISSION COMPLETE!</h1><p class="factory-speech">You saved the Food Factory!</p>
      <ul><li><strong>${count}/12</strong> foods sorted</li><li><strong>${run.earned}</strong> bananas collected</li>
        <li><strong>${pending ? run.misses.length : 0}</strong> words to practise</li></ul>
      <button class="primary" data-act="${pending ? 'factory-review' : 'begin'}" data-value="2">${pending ? 'Sort tricky words' : 'Next station'}</button>
    </div>
  </section>`;
}

function markFactorySelection(id) {
  factorySelection = id;
  game.querySelectorAll('.factory-cargo:not(:disabled)').forEach(button => {
    const active = button.dataset.value === id;
    button.classList.toggle('held', active);
    button.setAttribute('aria-pressed', active);
  });
  game.querySelector('.factory-floor')?.classList.toggle('has-cargo', Boolean(id));
}

function sortFactory(target, dropPoint) {
  if (!factorySelection || factoryPhase !== 'idle') return;
  const run = factoryRound();
  const source = factorySelection;
  const item = run.items[run.index];
  if (!item.en.includes(source) || !item.ru.includes(target) || run.matched.includes(source) || run.matched.includes(target)) return;
  const right = source === target;
  const main = factoryMain();
  let reward = false;
  if (!factoryReview()) {
    const record = records(source, 1);
    record.first ??= right;
    if (right) {
      reward = !record.done;
      record.done = true;
      if (reward) main.earned++;
    } else {
      record.errors++;
      if (!main.misses.includes(source)) main.misses.push(source);
    }
  }
  if (right) {
    run.matched.push(source);
    run.step = { solved: run.matched.length === item.en.length, errors: 0 };
    factoryFeedback = { kind: 'right', target, source, reward, line: factoryCheers[(run.index * 4 + run.matched.length - 1) % factoryCheers.length] };
    chime();
    speak(source);
  } else {
    run.step ??= { solved: false, errors: 0 };
    run.step.errors++;
    factoryFeedback = { kind: 'wrong', target, source, line: factoryOops[(run.step.errors - 1) % factoryOops.length] };
  }
  factorySelection = null;
  save();
  render();
  const next = run.step.solved ? game.querySelector('.factory-start') :
    game.querySelector(`.factory-cargo[data-value="${source}"]:not(:disabled)`) || game.querySelector('.factory-cargo:not(:disabled)');
  next?.focus({ preventScroll: true });
  const banana = game.querySelector('.factory-reward');
  if (banana) {
    const target = document.querySelector('.banana-collection').getBoundingClientRect();
    const origin = banana.getBoundingClientRect();
    banana.style.setProperty('--award-x', target.x + target.width / 2 - origin.x + 'px');
    banana.style.setProperty('--award-y', target.y - origin.y + 'px');
  }
  if (!right && dropPoint && next) {
    const origin = next.getBoundingClientRect();
    next.style.setProperty('--return-x', dropPoint.x - origin.x - origin.width / 2 + 'px');
    next.style.setProperty('--return-y', dropPoint.y - origin.y - origin.height / 2 + 'px');
  }
  if (run.step.solved) {
    factoryTimer = setTimeout(() => {
      if (view !== 'factory' || factoryPhase !== 'idle' || !factoryRound().step?.solved) return;
      const bubble = game.querySelector('.factory-speech');
      if (bubble) bubble.textContent = 'Start the conveyor!';
    }, reducedFactoryMotion.matches ? 80 : 880);
  }
}

function launchFactory() {
  const run = factoryRound();
  if (factoryPhase !== 'idle' || run.matched.length !== run.items[run.index].en.length) return;
  clearTimeout(factoryTimer);
  factoryPhase = 'shipping';
  const review = factoryReview();
  factoryMachineSound();
  render();
  factoryTimer = setTimeout(() => {
    if (view !== 'factory' || factoryPhase !== 'shipping' || run !== factoryRound()) return;
    run.index++;
    run.matched = [];
    run.step = null;
    factoryFeedback = null;
    if (run.index === run.items.length) {
      run.finished = true;
      if (review) run.active = false;
      else if (run.misses.length) run.review = makeFactoryReview(run.misses);
      if (review || !run.misses.length) state.done[1] = true;
      view = 'factory-results';
      factoryPhase = 'idle';
      save();
      render(true);
      return;
    }
    save();
    showDelivery(false);
  }, reducedFactoryMotion.matches ? 55 : 930);
}

function factoryAction(action, value) {
  if (action === 'factory-review') {
    factoryMain().review.active = true;
    view = 'factory';
    clearFactoryEffects();
    save();
    showDelivery(true);
    return;
  }
  if (factoryPhase !== 'idle') return;
  if (action === 'factory-pick') markFactorySelection(value);
  if (action === 'factory-drop') sortFactory(value);
  if (action === 'factory-launch') launchFactory();
}

function factoryMachineSound() {
  if (!state.sound || !window.AudioContext) return;
  try {
    audioContext ??= new AudioContext();
    audioContext.resume().catch(() => {});
    const t = audioContext.currentTime;
    const motor = audioContext.createOscillator();
    const level = audioContext.createGain();
    motor.type = 'triangle';
    motor.frequency.setValueAtTime(110, t);
    motor.frequency.linearRampToValueAtTime(200, t + .18);
    level.gain.setValueAtTime(.001, t);
    level.gain.linearRampToValueAtTime(.07, t + .13);
    level.gain.exponentialRampToValueAtTime(.001, t + .48);
    motor.connect(level).connect(audioContext.destination);
    motor.start(t);
    motor.stop(t + .5);
  } catch {}
}

function endFactoryPointer() {
  if (!factoryPointer) return;
  factoryPointer.ghost?.remove();
  factoryPointer.hot?.classList.remove('drop-hover');
  game.querySelector('.factory-floor')?.classList.remove('is-dragging');
  factoryPointer = null;
}

game.addEventListener('pointerdown', event => {
  const source = event.target.closest('.factory-cargo:not(:disabled)');
  if (!source || !event.isPrimary || event.button !== 0 || factoryPhase !== 'idle') return;
  factoryPointer = { source, id: event.pointerId, x: event.clientX, y: event.clientY };
  source.setPointerCapture(event.pointerId);
});

game.addEventListener('pointermove', event => {
  const drag = factoryPointer;
  if (!drag || drag.id !== event.pointerId) return;
  if (!drag.ghost) {
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
    markFactorySelection(drag.source.dataset.value);
    const rect = drag.source.getBoundingClientRect();
    drag.ghost = drag.source.cloneNode(true);
    drag.ghost.className = 'factory-cargo cargo-ghost';
    drag.ghost.disabled = true;
    drag.ghost.setAttribute('aria-hidden', 'true');
    drag.ghost.style.width = rect.width + 'px';
    drag.ghost.style.height = rect.height + 'px';
    document.body.append(drag.ghost);
    game.querySelector('.factory-floor').classList.add('is-dragging');
  }
  drag.ghost.style.left = event.clientX + 'px';
  drag.ghost.style.top = event.clientY + 'px';
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.factory-bin:not(:disabled)');
  if (target !== drag.hot) {
    drag.hot?.classList.remove('drop-hover');
    target?.classList.add('drop-hover');
    drag.hot = target;
  }
});

game.addEventListener('pointerup', event => {
  const drag = factoryPointer;
  if (!drag || drag.id !== event.pointerId) return;
  const dragged = Boolean(drag.ghost);
  const target = dragged && document.elementFromPoint(event.clientX, event.clientY)?.closest('.factory-bin:not(:disabled)');
  endFactoryPointer();
  if (!dragged) return;
  suppressFactoryClick = true;
  setTimeout(() => { suppressFactoryClick = false; }, 0);
  if (target) sortFactory(target.dataset.value, { x: event.clientX, y: event.clientY });
  else markFactorySelection(null);
});

game.addEventListener('pointercancel', () => { endFactoryPointer(); markFactorySelection(null); });
game.addEventListener('click', event => {
  if (!suppressFactoryClick) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
document.querySelector('#home').addEventListener('click', clearFactoryEffects);
