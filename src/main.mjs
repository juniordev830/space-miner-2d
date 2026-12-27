import { Application, Container, Graphics } from 'pixi.js';
import { keepOnAxis, spawnOnAxis, nearestAsteroid, miningHint, inMiningRange, mineHit, canUpgrade } from './rules.mjs';
import { advanceCombo, awardMiningCombo, formatCombo, comboHudLabel } from './combo.mjs';
import { createInput } from './input.mjs';
import './style.css';

const app = new Application();
const viewport = document.querySelector('#app');
await app.init({ resizeTo: viewport, background: 0x050d22, antialias: true });
viewport.appendChild(app.canvas);
// Pixi's window resize listener also handles viewport changes via this observer.
new ResizeObserver(() => app.resize()).observe(viewport);

const field = new Container();
app.stage.addChild(field);

const starfield = new Graphics();
for (let i = 0; i < 145; i += 1) {
  starfield.circle(Math.random() * app.screen.width, Math.random() * app.screen.height, Math.random() * 1.4 + 0.4).fill({ color: 0xb1dcff, alpha: Math.random() * 0.6 + 0.18 });
}
field.addChild(starfield);

const ship = new Graphics();
ship.poly([-15, 17, 0, -20, 15, 17]).fill(0x57e9fd);
ship.poly([-7, 9, 0, -8, 7, 9]).fill(0x103c63);
ship.circle(0, 5, 3).fill(0xffffff);
field.addChild(ship);

const input = createInput();
const state = {
  ore: 0, total: 0, laser: 1, cooldown: 0, complete: false, paused: false,
  combo: { streak: 0, secondsRemaining: 0 }
};
const rocks = [];
const oreEl = document.querySelector('#ore');
const totalEl = document.querySelector('#total');
const laserEl = document.querySelector('#laser');
const comboEl = document.querySelector('#combo');
const nearbyEl = document.querySelector('#nearby');
const statusEl = document.querySelector('#status');
const upgradeEl = document.querySelector('#upgrade');
const pauseEl = document.querySelector('#pause');
const holdButtons = [...document.querySelectorAll('[data-hold]')];
const SHIP_SPEED = 4.1;
const MINE_RANGE = 115;
const GOAL = 25;

function refreshMiningHint() {
  const hint = miningHint(ship.position, nearestAsteroid(ship.position, rocks), MINE_RANGE);
  if (nearbyEl.textContent !== hint) nearbyEl.textContent = hint;
}

function refreshHud(message) {
  oreEl.textContent = String(state.ore);
  totalEl.textContent = `${state.total} / ${GOAL}`;
  laserEl.textContent = `Nível ${state.laser}`;
  comboEl.textContent = comboHudLabel(state.combo);
  refreshMiningHint();
  upgradeEl.disabled = state.complete || state.paused || !canUpgrade(state.ore);
  pauseEl.disabled = state.complete;
  pauseEl.setAttribute('aria-pressed', String(state.paused));
  pauseEl.textContent = state.paused ? 'Retomar' : 'Pausa';
  for (const button of holdButtons) button.disabled = state.complete || state.paused;
  if (message && statusEl.textContent !== message) statusEl.textContent = message;
}

function createRock() {
  const radius = 17 + Math.random() * 18;
  const x = spawnOnAxis(app.screen.width, radius, Math.random());
  const y = spawnOnAxis(app.screen.height, radius, Math.random());
  const rock = { x, y, radius, durability: Math.ceil(radius / 9) + 1, view: new Graphics() };
  rock.view.poly([-radius, -radius * 0.35, -radius * 0.24, -radius, radius * 0.68, -radius * 0.72, radius, radius * 0.25, radius * 0.3, radius, -radius * 0.7, radius * 0.62]).fill(0x566883);
  rock.view.circle(-radius * 0.16, -radius * 0.14, radius * 0.24).fill(0xa3c8db);
  rock.view.circle(radius * 0.34, radius * 0.30, radius * 0.12).fill(0x2a3c57);
  rock.view.position.set(x, y);
  field.addChild(rock.view);
  rocks.push(rock);
}

function mineNearest() {
  if (state.cooldown > 0 || state.complete || state.paused) return;
  const { rock: closest, distance: closestDistance } = nearestAsteroid(ship.position, rocks);
  if (!closest || !inMiningRange(closestDistance, MINE_RANGE)) {
    refreshHud('Chegue mais perto de um asteroide para minerar.');
    return;
  }
  state.cooldown = 0.22;
  closest.durability = mineHit(closest.durability, state.laser);
  closest.view.tint = closest.durability ? 0xa8d9ff : 0xffffff;
  if (closest.durability === 0) {
    const baseOre = Math.ceil(closest.radius / 11);
    state.combo = awardMiningCombo(state.combo, baseOre);
    const gained = state.combo.totalOre;
    state.ore += gained;
    state.total += gained;
    field.removeChild(closest.view);
    closest.view.destroy();
    rocks.splice(rocks.indexOf(closest), 1);
    createRock();
    if (state.total >= GOAL) {
      state.complete = true;
      input.clear();
      refreshHud('MISSÃO CONCLUÍDA! Pressione R ou Reiniciar para jogar novamente.');
      return;
    }
    const bonusMessage = state.combo.bonusOre > 0
      ? ` (${state.combo.bonusOre} de bônus por combo)` : '';
    refreshHud(`Asteroide coletado: +${gained} minérios${bonusMessage}!`);
  } else {
    refreshHud('Laser atingiu o asteroide. Continue minerando!');
  }
}

function upgrade() {
  if (!state.complete && !state.paused && canUpgrade(state.ore)) {
    state.ore -= 5;
    state.laser += 1;
    refreshHud('Laser melhorado! Agora ele quebra asteroides mais rápido.');
  }
}

function togglePause() {
  if (state.complete) return;
  state.paused = !state.paused;
  input.clear();
  refreshHud(state.paused ? 'Missão pausada. Pressione P ou Retomar para continuar.'
    : 'Missão retomada. Aproxime-se dos asteroides para minerar.');
}

function requestRestart() {
  if (!state.complete && state.total > 0) {
    // Preserve all progress, including the live combo timer, while asking.
    if (!state.paused) togglePause();
    if (!window.confirm('Reiniciar a missão e descartar o progresso atual?')) return;
  }
  input.clear();
  window.location.reload();
}

window.addEventListener('keydown', (event) => {
  // Keep browser shortcuts and native button activation with Space/Enter.
  if (event.ctrlKey || event.metaKey || event.altKey) { input.clear(); return; }
  if (event.defaultPrevented ||
      (event.target instanceof HTMLButtonElement && [' ', 'Enter'].includes(event.key))) return;
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (key === 'r' && !event.repeat) { requestRestart(); return; }
  if (key === 'p' && !event.repeat) { togglePause(); return; }
  if (key === 'u' && !event.repeat) upgrade();
  if (!state.complete && !state.paused) {
    // A repeat from a key held before pausing must not restore a cleared input.
    if (!event.repeat) input.pressKey(key);
    if (key === ' ' && !event.repeat) mineNearest();
  }
});
window.addEventListener('keyup', (event) => input.releaseKey(event.key.toLowerCase()));
// A visible window can still lose focus. Suspend the combo clock and retain
// progress until the player deliberately resumes; repeated events never toggle.
function pauseForInterruption() {
  input.clear();
  if (!state.complete && !state.paused) togglePause();
}
window.addEventListener('blur', pauseForInterruption);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseForInterruption();
});
for (const button of holdButtons) {
  const key = button.dataset.hold === 'mine' ? ' ' : button.dataset.hold;
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || state.complete || state.paused) return;
    button.setPointerCapture(event.pointerId);
    input.pressPointer(event.pointerId, key);
    // A brief pointer tap should still mine once between animation frames.
    if (key === ' ') mineNearest();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, (event) => input.releasePointer(event.pointerId));
  }
  button.addEventListener('click', (event) => {
    // Keyboard/screen-reader activation is a single step.
    if (event.detail !== 0 || state.complete || state.paused) return;
    if (key === ' ') mineNearest();
    else {
      moveShip(key === 'arrowright' ? 1 : key === 'arrowleft' ? -1 : 0,
               key === 'arrowdown' ? 1 : key === 'arrowup' ? -1 : 0, 2);
      refreshMiningHint();
    }
  });
}
upgradeEl.addEventListener('click', upgrade);
pauseEl.addEventListener('click', togglePause);
document.querySelector('#restart').addEventListener('click', requestRestart);

ship.position.set(app.screen.width * 0.5, app.screen.height * 0.5);
for (let i = 0; i < 12; i += 1) createRock();
refreshHud();

let fieldWidth = app.screen.width;
let fieldHeight = app.screen.height;
function moveShip(dx, dy, dt) {
  if (dx === 0 && dy === 0) return;
  const norm = Math.hypot(dx, dy);
  dx /= norm;
  dy /= norm;
  ship.x = keepOnAxis(ship.x + dx * SHIP_SPEED * dt, app.screen.width, 18);
  ship.y = keepOnAxis(ship.y + dy * SHIP_SPEED * dt, app.screen.height, 20);
  ship.rotation = Math.atan2(dy, dx) + Math.PI / 2;
}

app.ticker.add((ticker) => {
  const { width, height } = app.screen;
  if (width !== fieldWidth || height !== fieldHeight) {
    fieldWidth = width;
    fieldHeight = height;
    ship.position.set(keepOnAxis(ship.x, width, 18), keepOnAxis(ship.y, height, 20));
    for (const rock of rocks) {
      rock.x = keepOnAxis(rock.x, width, rock.radius);
      rock.y = keepOnAxis(rock.y, height, rock.radius);
      rock.view.position.set(rock.x, rock.y);
    }
    refreshMiningHint();
  }
  if (state.complete || state.paused || document.hidden) return;
  const dt = Math.min(ticker.deltaTime, 2);
  state.cooldown = Math.max(0, state.cooldown - ticker.deltaMS / 1000);
  const lastComboLabel = comboHudLabel(state.combo);
  state.combo = advanceCombo(state.combo, Math.max(0, ticker.deltaMS / 1000));
  if (comboHudLabel(state.combo) !== lastComboLabel) comboEl.textContent = comboHudLabel(state.combo);
  const dx = Number(input.active('d') || input.active('arrowright')) - Number(input.active('a') || input.active('arrowleft'));
  const dy = Number(input.active('s') || input.active('arrowdown')) - Number(input.active('w') || input.active('arrowup'));
  moveShip(dx, dy, dt);
  if (dx !== 0 || dy !== 0) refreshMiningHint();
  if (input.active(' ')) mineNearest();
});
