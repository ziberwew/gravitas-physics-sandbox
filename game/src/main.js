// main.js — GRAVITAS bootstrap: builds the world, wires every control,
// runs the scoreboard, and exposes the scene hooks the screenshots use.

import { initWorld, onTick, setRunning, isRunning, setSlowmo, isSlowmo, setWind, setGravity, flipGravity, clearWorld, addBody, addConstraint, removeBody, undoLast, bodyAt, getFps, allParts, WORLD_W } from './world.js';
import { makeCrate, makeBall, makeBoulder, makeWheel, makePlank, makeDomino, makeBarrel, makeCar } from './parts.js';
import { SCENES } from './scenes.js';
import { attachTools, setTool, setMaterial, setCar, setSnap, driveCar, drawToolOverlay, dropBomb, debugKeys } from './tools.js';
import { startChallenge, stopChallenge, tickChallenges, getState, setBanner, setCar as setChallengeCar, challengeLabel } from './challenges.js';
import { setMuted, click } from './audio.js';

const Matter = window.Matter;
const canvas = document.getElementById('world');
initWorld(canvas);
attachTools(canvas);

let lastMouse = { x: 640, y: 400 };
canvas.addEventListener('pointermove', (ev) => {
  const r = canvas.getBoundingClientRect();
  lastMouse = { x: ((ev.clientX - r.left) / r.width) * 1280, y: ((ev.clientY - r.top) / r.height) * 800 };
});

const bannerEl = document.getElementById('banner');
let bannerTimer = 0;
function showBanner(title, sub = '') {
  bannerEl.innerHTML = `${title}<small>${sub}</small>`;
  bannerEl.classList.remove('hidden');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.add('hidden'), 5200);
}
setBanner(showBanner);

let currentCar = null;
let lastSceneResult = null;
function registerCar(car) {
  currentCar = car || null;
  setCar(currentCar);
  setChallengeCar(currentCar);
}

function loadScene(name) {
  const result = SCENES[name]();
  lastSceneResult = result;
  registerCar(result && result.car ? result.car : null);
  stopChallenge();
  markActive('.scenes button', `data-scene="${name}"`);
  document.getElementById('hint').textContent = sceneHint(name);
  click();
}

function sceneHint(name) {
  return {
    tower: 'Swing the wrecking ball into the tower — or drop a 💣 bomb on it. Can you topple the crown?',
    bridge: 'Press → to drive the car across the bridge. If it sags, reinforce it with 📏 beams and 🪢 ropes.',
    ramp: 'Press → to launch the car off the ramp into the pyramid. Mid-air physics does the rest.',
    domino: 'Nudge the ball at the top of the slope and watch the chain reaction reach the crown.',
    pyramid: 'Eight storeys of crates, one crown. Bombs, boulders or a well-placed beam — your call.',
    catapult: 'Erase or drag away the prop crate under the arm and the counterweight fires the shot. Rebuild, re-aim, fire again.',
  }[name] || '';
}

function markActive(selector, attrSelector) {
  document.querySelectorAll(selector).forEach((b) => b.classList.toggle('active', b.matches(`[${attrSelector}]`)));
}

// ---- toolbar wiring ---------------------------------------------------------

document.querySelectorAll('#toolbar [data-tool]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setTool(btn.dataset.tool);
    document.querySelectorAll('#toolbar [data-tool]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});
document.querySelectorAll('#toolbar [data-material]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setMaterial(btn.dataset.material);
    document.querySelectorAll('#toolbar [data-material]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

const SPAWNERS = {
  crate: (x, y, m) => makeCrate(Matter, x, y, 44, m),
  ball: (x, y, m) => makeBall(Matter, x, y, 20, m === 'wood' ? 'rubber' : m),
  boulder: (x, y, m) => makeBoulder(Matter, x, y, 30, m === 'rubber' ? 'stone' : m),
  wheel: (x, y, m) => makeWheel(Matter, x, y, 24, m),
  plank: (x, y, m) => makePlank(Matter, x, y, 130, 16, m),
  domino: (x, y, m) => makeDomino(Matter, x, y, m),
  barrel: (x, y, m) => makeBarrel(Matter, x, y, m),
};
let currentMaterial = 'wood';
document.querySelectorAll('#toolbar [data-material]').forEach((btn) => {
  btn.addEventListener('click', () => { currentMaterial = btn.dataset.material; });
});
document.querySelectorAll('#toolbar [data-spawn]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const kind = btn.dataset.spawn;
    const x = WORLD_W / 2 + (Math.random() - 0.5) * 220;
    if (kind === 'car') {
      const car = makeCar(Matter, x, 120);
      car.bodies.forEach(addBody);
      car.constraints.forEach(addConstraint);
      registerCar(car);
    } else {
      addBody(SPAWNERS[kind](x, 110, currentMaterial));
    }
    click();
  });
});

// ---- top bar wiring ---------------------------------------------------------

document.querySelectorAll('.scenes button').forEach((btn) => {
  btn.addEventListener('click', () => loadScene(btn.dataset.scene));
});
const pauseBtn = document.getElementById('btn-pause');
function togglePause() {
  setRunning(!isRunning());
  pauseBtn.textContent = isRunning() ? '⏸ Pause' : '▶ Play';
}
pauseBtn.addEventListener('click', togglePause);
const slowBtn = document.getElementById('btn-slow');
slowBtn.addEventListener('click', () => {
  setSlowmo(!isSlowmo());
  slowBtn.classList.toggle('active', isSlowmo());
});
document.getElementById('btn-clear').addEventListener('click', () => {
  clearWorld();
  registerCar(null);
  stopChallenge();
  click();
});
const snapBtn = document.getElementById('btn-snap');
let snapOn = false;
snapBtn.addEventListener('click', () => {
  snapOn = !snapOn;
  setSnap(snapOn);
  snapBtn.classList.toggle('active', snapOn);
});
document.getElementById('btn-undo').addEventListener('click', () => { if (undoLast()) click(); });
document.getElementById('gravity').addEventListener('input', (e) => setGravity(parseFloat(e.target.value)));
document.getElementById('wind').addEventListener('input', (e) => setWind(parseFloat(e.target.value)));
const soundBtn = document.getElementById('btn-sound');
let soundOn = true;
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  setMuted(!soundOn);
  soundBtn.textContent = soundOn ? '🔊 Sound' : '🔇 Muted';
});

// ---- challenges -------------------------------------------------------------

document.querySelectorAll('[data-challenge]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const name = btn.dataset.challenge;
    if (name === 'crown') loadSceneSilent('tower');
    if (name === 'bridge') loadSceneSilent('bridge');
    if (name === 'demolition') loadSceneSilent('pyramid');
    startChallenge(name);
    document.querySelectorAll('[data-challenge]').forEach((b) => b.classList.toggle('active', b === btn));
    showBanner('Challenge started', btn.textContent.replace(/\s+/g, ' ').trim());
  });
});
function loadSceneSilent(name) {
  const result = SCENES[name]();
  lastSceneResult = result;
  registerCar(result && result.car ? result.car : null);
}

// ---- keyboard ---------------------------------------------------------------

const TOOL_KEYS = { KeyD: 'drag', KeyB: 'beam', KeyR: 'rope', KeyW: 'weld', KeyX: 'bomb', KeyE: 'erase' };
window.addEventListener('keydown', (ev) => {
  if (ev.code === 'Space') { ev.preventDefault(); togglePause(); }
  if (TOOL_KEYS[ev.code]) {
    setTool(TOOL_KEYS[ev.code]);
    document.querySelectorAll('#toolbar [data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === TOOL_KEYS[ev.code]));
  }
  if (ev.code === 'KeyC') document.getElementById('btn-clear').click();
  if (ev.code === 'KeyG') flipGravity();
  if (ev.code === 'KeyZ' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); undoLast(); }
  // , and . rotate the part under the mouse in 5° steps for precise fitting.
  if (ev.code === 'Comma' || ev.code === 'Period') {
    const b = bodyAt(lastMouse.x, lastMouse.y);
    if (b) {
      Matter.Body.setAngle(b, b.angle + (ev.code === 'Period' ? 1 : -1) * Math.PI / 36);
      Matter.Sleeping.set(b, false);
    }
  }
  const sceneKeys = { Digit1: 'tower', Digit2: 'bridge', Digit3: 'ramp', Digit4: 'domino', Digit5: 'pyramid', Digit6: 'catapult' };
  if (sceneKeys[ev.code]) loadScene(sceneKeys[ev.code]);
});

// ---- per-tick work ----------------------------------------------------------

const statParts = document.getElementById('stat-parts');
const statToppled = document.getElementById('stat-toppled');
const statScore = document.getElementById('stat-score');
const statChallenge = document.getElementById('stat-challenge');
const statFps = document.getElementById('stat-fps');

onTick(() => {
  driveCar();
  tickChallenges();
  const s = getState();
  if (s.statsDirty) {
    statParts.textContent = String(allParts().length);
    statToppled.textContent = String(s.toppled);
    statScore.textContent = String(s.score);
    statChallenge.textContent = challengeLabel();
    s.statsDirty = false;
  }
  statFps.textContent = `${getFps()} fps`;
});

// Tool overlays (beam preview, join highlight) draw after the world frame.
function overlayLoop() {
  requestAnimationFrame(overlayLoop);
  drawToolOverlay();
}
requestAnimationFrame(overlayLoop);

// ---- screenshot / demo hooks --------------------------------------------------
// ?scene=tower&challenge=crown&drive=1&bomb=700,300 — used to capture the
// game's own screenshots and handy for trying a scene from a link.
const params = new URLSearchParams(location.search);
const startScene = params.get('scene') || 'tower';
loadScene(startScene);
if (params.get('challenge')) {
  startChallenge(params.get('challenge'));
  document.querySelectorAll('[data-challenge]').forEach((b) => b.classList.toggle('active', b.dataset.challenge === params.get('challenge')));
}
if (params.get('bomb')) {
  const [bx, by] = params.get('bomb').split(',').map(Number);
  setTimeout(() => dropBomb(bx, by), Number(params.get('bombdelay') || 900));
}
if (params.get('fire')) {
  setTimeout(() => { if (lastSceneResult && lastSceneResult.prop) removeBody(lastSceneResult.prop); }, 800);
}
if (params.get('drive')) {
  const ev = new KeyboardEvent('keydown', { code: 'ArrowRight' });
  setTimeout(() => window.dispatchEvent(ev), 400);
  if (params.get('debug')) {
    setInterval(() => {
      const x = currentCar && currentCar.chassis ? currentCar.chassis.position.x.toFixed(0) : 'none';
      console.log(`GRAVITAS-DEBUG carX=${x} toolCar=${!!currentCar} keys=${debugKeys().join(',')}`);
    }, 2000);
  }
}

window.GRAVITAS = { loadScene, startChallenge, dropBomb };
