// challenges.js — goals beyond free play, with a live scoreboard.
// Each challenge watches the world every tick and declares its win the moment
// the physics says it happened; demolition also scores every toppled block.

import { checkToppled, isBlock, makeCrate } from './parts.js';
import { allParts, addBody, GROUND_Y } from './world.js';
import { win } from './audio.js';

const Matter = window.Matter;

const state = {
  active: null,       // 'crown' | 'bridge' | 'demolition' | null
  won: false,
  toppled: 0,
  score: 0,
  carRef: null,       // set by scenes that include a car
  carHome: null,      // spawn poses of the car's bodies, for level resets
  bridgeLevel: 1,
  banner: null,       // callback (title, sub) => void
  statsDirty: true,
};

export function setBanner(fn) { state.banner = fn; }
export function setCar(car) {
  state.carRef = car;
  state.carHome = car ? car.bodies.map((b) => ({ b, x: b.position.x, y: b.position.y })) : null;
}

function resetCar() {
  if (!state.carHome) return;
  for (const h of state.carHome) {
    Matter.Body.setPosition(h.b, { x: h.x, y: h.y });
    Matter.Body.setVelocity(h.b, { x: 0, y: 0 });
    Matter.Body.setAngle(h.b, 0);
    Matter.Body.setAngularVelocity(h.b, 0);
    Matter.Sleeping.set(h.b, false);
  }
}

export function startChallenge(name) {
  state.active = name;
  state.won = false;
  state.bridgeLevel = 1;
  state.statsDirty = true;
}

export function stopChallenge() {
  state.active = null;
  state.won = false;
  state.statsDirty = true;
}

export function getState() { return state; }

function declareWin(title, sub) {
  state.won = true;
  state.score += 500;
  state.statsDirty = true;
  if (state.banner) state.banner(title, sub);
  win();
}

// Called once per simulation tick from main.js.
export function tickChallenges() {
  const parts = allParts();
  for (const b of parts) {
    if (isBlock(b) && checkToppled(b)) {
      state.toppled++;
      state.score += 10;
      state.statsDirty = true;
    }
  }
  if (!state.active || state.won) return;

  if (state.active === 'crown') {
    const crown = parts.find((b) => b.plugin.gravitas && b.plugin.gravitas.kind === 'crown');
    if (crown) {
      const home = crown.plugin.gravitas.home;
      const fell = crown.position.y > home.y + 60;
      const tipped = Math.abs(crown.angle) > 0.9;
      if (fell || tipped) {
        declareWin('👑 Crown toppled!', `The crown is down. Demolition score: ${state.score}. Try the Bridge Load Test next!`);
      }
    }
  }

  if (state.active === 'bridge') {
    const car = state.carRef;
    if (car && car.chassis) {
      const x = car.chassis.position.x;
      const y = car.chassis.position.y;
      if (x > 905 && y < 700) {
        if (state.bridgeLevel === 1) {
          // Level 2: the deck is loaded with stone and the car goes back.
          // Crossing an unloaded bridge is carpentry; crossing a loaded one
          // is engineering — reinforce with beams and ropes if it sags.
          state.bridgeLevel = 2;
          state.score += 250;
          state.statsDirty = true;
          for (const cx of [500, 640, 780]) addBody(makeCrate(Matter, cx, GROUND_Y - 155, 40, 'stone'));
          resetCar();
          if (state.banner) state.banner('🌉 Level 2 — loaded deck!', 'Three stone crates now sit on your bridge. Drive across again — reinforce it first if you doubt it.');
          win();
        } else {
          declareWin('🌉 Bridge held — fully loaded!', `The loaded bridge carried the car across. Demolition score: ${state.score}. Engineer status: certified.`);
        }
      } else if (y > 735 && x > 380 && x < 900) {
        // Car in the river: not a win, but the player should know it registered.
        state.won = true;
        if (state.banner) state.banner('🌊 Splash!', 'The car took a swim. Rebuild the bridge and try again — Clear, then Bridge scene.');
      }
    }
  }

  if (state.active === 'demolition') {
    if (state.toppled >= 25) {
      declareWin('💥 Demolition complete!', `25+ blocks toppled with a score of ${state.score}. The wrecking crew salutes you.`);
    }
  }
}

export function challengeLabel() {
  if (!state.active) return 'free play';
  const base = { crown: '👑 Topple the Crown', bridge: '🌉 Bridge Load Test', demolition: '💥 Demolition Score' }[state.active];
  const lvl = state.active === 'bridge' ? ` (level ${state.bridgeLevel})` : '';
  return base + lvl + (state.won ? ' — done!' : '');
}
