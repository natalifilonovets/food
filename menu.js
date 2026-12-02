'use strict';

const menuArt = (name, cls = '') => image('menu', name, '', cls);
const menuMotion = matchMedia('(prefers-reduced-motion: reduce)');
let menuGreeting = '';
let menuGreetingTimer;
let menuEntryTimer;

function menuSoundIcon(enabled) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z${enabled ? 'M15 9a4 4 0 0 1 0 6m3-8a7 7 0 0 1 0 10' : 'M16 10l5 5m0-5-5 5'}"/></svg>`;
}

const menuArrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';

function resetMenuGreeting() {
  clearTimeout(menuGreetingTimer);
  menuGreeting = '';
  cancelMenuEntry();
}

function advanceMenuGreeting() {
  if (view !== 'home' || !menuGreeting) return;
  clearTimeout(menuGreetingTimer);
  menuGreeting = menuGreeting === 'Oh no! Our lunch is missing!' ?
    'Help us fix the food factory!' : 'Oh no! Our lunch is missing!';
  const bubble = game.querySelector('.menu-bubble');
  if (bubble) {
    bubble.textContent = menuGreeting;
    bubble.classList.remove('bubble-intro');
    void bubble.offsetWidth;
    bubble.classList.add('bubble-intro');
  }
}

function menuGreetingFor(next) {
  if (menuGreeting) return menuGreeting;
  if (next === -1) return 'You saved our lunch!';
  if (state.done.filter(done => !done).length === 1) return "One more mission! Let's go!";
  if (state.menuVisited || bananaCount() || state.runs.some(Boolean)) return 'Welcome back!';
  menuGreeting = 'Oh no! Our lunch is missing!';
  menuGreetingTimer = setTimeout(advanceMenuGreeting, 4700);
  return menuGreeting;
}

function menuStation(station, i, next) {
  const complete = state.done[i];
  const active = i === next;
  const summary = complete ? 'Complete. Play again' : active ? 'Current station' : '';
  return `<button class="menu-station ${active ? 'station-active' : ''} ${complete ? 'station-complete' : ''}"
      data-act="begin" data-value="${i}" aria-label="${i + 1}. ${station.title}${summary ? '. ' + summary : ''}"
      ${active ? 'aria-current="step"' : ''}>
    <span class="station-number">${i + 1}</span>
    <span class="station-model">${menuArt(`station-${i + 1}`)}</span>
    <span class="station-name"><span>${station.title}</span></span>
    ${complete ? `<span class="station-award" aria-hidden="true">${menuArt('medal')}<i>✓</i></span>` : ''}
    ${active ? `<span class="station-pointer">${state.runs[i] ? 'CONTINUE' : 'PLAY'}</span>` : ''}
  </button>`;
}

function homeMarkup() {
  game.style.setProperty('--scene', 'url("assets/menu/stage.webp")');
  const last = state.menuLastStation;
  const next = state.done[last] === false ? last : state.done.indexOf(false);
  const returning = bananaCount() > 0 || state.runs.some(Boolean);
  const greeting = menuGreetingFor(next);
  if (!state.menuVisited) {
    state.menuVisited = true;
    save();
  }
  const action = next === -1 ? 'reset' : 'begin';
  const label = next === -1 ? 'Play Again' : returning ? 'Continue Mission' : 'Start Adventure';
  return `<div class="factory-menu">
    <h1 class="menu-logo" tabindex="-1">${image('menu', 'logo', 'Minions: The Lunchbox Mission')}</h1>
    <nav class="adventure-map" aria-label="Factory mission map">
      ${MISSIONS.slice(0, -1).map((_, i) => `<div class="map-link link-${i + 1} ${i + 1 === next || i === next ? 'link-active' : ''}" aria-hidden="true">
        ${menuArt('track')}<span class="map-rollers"></span>${menuArrow}<i></i>
      </div>`).join('')}
      ${MISSIONS.map((station, i) => menuStation(station, i, next)).join('')}
      ${image('factory', 'gear', '', 'menu-gear gear-left')}${image('factory', 'turbine', '', 'menu-gear gear-right')}
    </nav>
    <div class="menu-foreground">
      <div class="menu-worker worker-bob">
        ${menuGreeting ? `<button class="menu-bubble bubble-intro" type="button" data-act="menu-greeting">${greeting}</button>` :
          `<p class="menu-bubble bubble-intro">${greeting}</p>`}
        ${character('bob')}
      </div>
      <div class="menu-worker worker-kevin">${character('kevin')}</div>
      <div class="menu-worker worker-stuart"><span class="worker-sprite">${character('stuart')}<i aria-hidden="true"></i></span></div>
      <div class="menu-launch">
        <button class="adventure-start" data-act="${action}" data-value="${next}">${menuArt('play-button')}<span>${label} ${menuArrow}</span></button>
        ${next === -1 ? '<button class="menu-results" data-act="final">See results</button>' : ''}
      </div>
    </div>
  </div>`;
}

function cancelMenuEntry() {
  clearTimeout(menuEntryTimer);
  menuEntryTimer = null;
  game.querySelector('.factory-menu')?.classList.remove('menu-entering');
  game.querySelector('.station-entering')?.classList.remove('station-entering');
}

function openMenuStation(i) {
  if (!MISSIONS[i] || menuEntryTimer || resetDialog.open) return;
  clearTimeout(menuGreetingTimer);
  if (menuMotion.matches) return begin(i);
  const menu = game.querySelector('.factory-menu');
  menu.classList.add('menu-entering');
  game.querySelector(`.menu-station[data-value="${i}"]`)?.classList.add('station-entering');
  menuEntryTimer = setTimeout(() => {
    menuEntryTimer = null;
    if (view === 'home' && !resetDialog.open) begin(i);
  }, 235);
}
