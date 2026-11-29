// scenes.js — one-click builds. Each scene is a small physics story:
// a tower begging for a wrecking ball, a bridge waiting for its load test,
// a ramp with a car, a domino run, and a pyramid that begs to be demolished.

import { makeCrate, makePlank, makeBall, makeBoulder, makeDomino, makeBarrel, makeCrown, makeCar, makeStatic } from './parts.js';
import { addBody, addConstraint, clearWorld, GROUND_Y } from './world.js';

const Matter = window.Matter;
const G = GROUND_Y;

function add(b) { addBody(b); return b; }
function addCar(x, y) {
  const car = makeCar(Matter, x, y);
  car.bodies.forEach(addBody);
  car.constraints.forEach(addConstraint);
  return car;
}

// A six-storey tower of wood and stone with the golden crown on top,
// and a wrecking ball hanging beside it, ready to swing.
export function buildTower() {
  clearWorld();
  const cx = 700;
  for (let floor = 0; floor < 6; floor++) {
    const y = G - 25 - floor * 52;
    const mat = floor % 2 === 0 ? 'wood' : 'stone';
    add(makeCrate(Matter, cx - 52, y, 48, mat));
    add(makeCrate(Matter, cx + 52, y, 48, mat));
    add(makePlank(Matter, cx, y - 30, 168, 15, 'wood'));
  }
  const topY = G - 25 - 6 * 52;
  add(makePlank(Matter, cx, topY + 22, 150, 14, 'stone'));
  add(makeCrown(Matter, cx, topY + 2));
  // Wrecking ball on a rope from a crane post.
  add(makeStatic(Matter, 330, G - 210, 18, 420, 0, 'post'));
  add(makeStatic(Matter, 430, G - 428, 220, 16, 0, 'post'));
  const ball = add(makeBoulder(Matter, 470, G - 330, 30, 'metal'));
  const anchor = Matter.Bodies.rectangle(520, G - 428, 4, 4, { isStatic: true });
  anchor.label = 'anchor';
  addBody(anchor);
  addConstraint(Matter.Constraint.create({ bodyA: anchor, bodyB: ball, length: 95, stiffness: 0.9, damping: 0.02 }));
  add(makeCrate(Matter, 180, G - 22, 44, 'wood'));
  add(makeBarrel(Matter, 1080, G - 24));
  add(makeBarrel(Matter, 1124, G - 24));
  return { name: 'Crown Tower' };
}

// Two cliffs, a player-finished plank bridge, and a car that wants across.
export function buildBridge() {
  clearWorld();
  add(makeStatic(Matter, 190, G - 60, 380, 120, 0, 'cliff'));
  add(makeStatic(Matter, 1090, G - 60, 380, 120, 0, 'cliff'));
  // Bridge deck: five planks whose ends rest on the cliff tops (x 380 and
  // x 900) and whose middles rest on two pillars, so the deck top is flush
  // with the cliffs. Loose planks seesaw under a car, so the deck is welded
  // plank-to-plank, anchored to both cliffs and tied to the pillars: it
  // carries the car as one structure, yet a bomb can still tear it apart.
  const pillarA = add(makeStatic(Matter, 520, G - 60, 26, 120, 0, 'post'));
  const pillarB = add(makeStatic(Matter, 760, G - 60, 26, 120, 0, 'post'));
  const anchorL = add(makeStatic(Matter, 380, G - 120, 6, 6, 0, 'anchor'));
  const anchorR = add(makeStatic(Matter, 900, G - 120, 6, 6, 0, 'anchor'));
  const deck = [434, 538, 642, 746, 850].map((px) => add(makePlank(Matter, px, G - 127, 112, 14, 'wood')));
  const weld = (bodyA, pointA, bodyB, pointB) => addConstraint(Matter.Constraint.create({
    bodyA, pointA, bodyB, pointB, stiffness: 0.85, damping: 0.08, length: 1,
  }));
  weld(anchorL, { x: 0, y: 0 }, deck[0], { x: -52, y: 0 });
  weld(anchorR, { x: 0, y: 0 }, deck[4], { x: 52, y: 0 });
  for (let i = 0; i < deck.length - 1; i++) weld(deck[i], { x: 52, y: 0 }, deck[i + 1], { x: -52, y: 0 });
  weld(pillarA, { x: 0, y: -58 }, deck[1], { x: -18, y: 6 });
  weld(pillarB, { x: 0, y: -58 }, deck[3], { x: 18, y: 6 });
  const car = addCar(170, G - 165);
  add(makeCrate(Matter, 1120, G - 142, 40, 'wood'));
  add(makeCrown(Matter, 1180, G - 146));
  return { name: 'Bridge Load Test', car };
}

// A big ramp, a car at the top, and a pyramid of crates at the landing zone.
export function buildRamp() {
  clearWorld();
  add(makeStatic(Matter, 300, G - 90, 520, 26, -0.32, 'ramp'));
  add(makeStatic(Matter, 120, G - 130, 200, 220, 0, 'cliff'));
  const car = addCar(210, G - 268);
  // Landing pyramid.
  const bx = 950;
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i <= row; i++) {
      add(makeCrate(Matter, bx - row * 25 + i * 50, G - 22 - (3 - row) * 46, 44, row % 2 ? 'stone' : 'wood'));
    }
  }
  add(makeCrown(Matter, bx, G - 22 - 4 * 46));
  add(makeBall(Matter, 620, G - 300, 20, 'rubber'));
  return { name: 'Ramp Jump', car };
}

// A winding domino run with a starter ball on a slope and a barrel finale.
export function buildDomino() {
  clearWorld();
  add(makeStatic(Matter, 170, G - 150, 300, 20, 0.22, 'ramp'));
  add(makeBall(Matter, 90, G - 205, 17, 'rubber'));
  for (let i = 0; i < 13; i++) {
    add(makeDomino(Matter, 330 + i * 52, G - 31, i % 3 === 0 ? 'stone' : 'wood'));
  }
  add(makeBarrel(Matter, 1035, G - 24));
  add(makeBarrel(Matter, 1035, G - 72));
  add(makeCrown(Matter, 1035, G - 108));
  add(makeCrate(Matter, 1150, G - 22, 44, 'wood'));
  return { name: 'Domino Run' };
}

// The Great Pyramid: ten rows of mixed crates with the crown at the apex.
export function buildPyramid() {
  clearWorld();
  const cx = 640;
  const rows = 8;
  for (let row = 0; row < rows; row++) {
    const n = rows - row;
    const y = G - 22 - row * 45;
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * 47;
      const mat = row % 3 === 2 ? 'metal' : (i % 2 ? 'stone' : 'wood');
      add(makeCrate(Matter, x, y, 44, mat));
    }
  }
  add(makeCrown(Matter, cx, G - 22 - rows * 45));
  add(makeBoulder(Matter, 180, G - 30, 30, 'stone'));
  add(makeBall(Matter, 1100, G - 20, 20, 'rubber'));
  return { name: 'Great Pyramid' };
}

// A working catapult the player can re-aim and re-load: a long arm pivots on
// a frame, a stone counterweight sits on the short end, and the projectile
// rests in a cup on the long end. Drop the counterweight (or delete the prop
// crate) and the arm snaps around, hurling the projectile at the crate stack.
export function buildCatapult() {
  clearWorld();
  // Frame: two posts and a crossbar holding the pivot axle.
  add(makeStatic(Matter, 330, G - 55, 16, 110, 0, 'post'));
  add(makeStatic(Matter, 410, G - 55, 16, 110, 0, 'post'));
  add(makeStatic(Matter, 370, G - 116, 120, 14, 0, 'post'));
  const pivot = add(makeStatic(Matter, 370, G - 108, 8, 8, 0, 'anchor'));
  // Arm: a long plank through the pivot, counterweight welded to the short
  // end, a small cup plank welded near the long end.
  const arm = add(makePlank(Matter, 400, G - 108, 300, 13, 'wood'));
  addConstraint(Matter.Constraint.create({ bodyA: pivot, bodyB: arm, pointB: { x: -30, y: 0 }, stiffness: 0.95, length: 0 }));
  // The counterweight HANGS from the short end on a short rope, so its full
  // weight pulls the lever down from the very first frame (a stone resting
  // on the arm balances too evenly and the throwing side sags first).
  const weight = add(makeBoulder(Matter, 260, G - 66, 34, 'stone'));
  addConstraint(Matter.Constraint.create({ bodyA: arm, pointA: { x: -140, y: 0 }, bodyB: weight, stiffness: 0.9, length: 30 }));
  // The cup is a shallow V of two angled plates, so the shot stays seated
  // while the arm starts to move and only leaves at the top of the swing.
  const cup = add(makePlank(Matter, 520, G - 122, 44, 8, 'metal'));
  addConstraint(Matter.Constraint.create({ bodyA: arm, pointA: { x: 118, y: -6 }, bodyB: cup, stiffness: 0.9, length: 0 }));
  const cupLip = add(makePlank(Matter, 543, G - 130, 8, 22, 'metal'));
  addConstraint(Matter.Constraint.create({ bodyA: arm, pointA: { x: 140, y: -12 }, bodyB: cupLip, stiffness: 0.9, length: 0 }));
  const shot = add(makeBall(Matter, 520, G - 143, 14, 'rubber'));
  // Prop crate holds the long end up until the player removes it.
  const prop = add(makeCrate(Matter, 520, G - 82, 40, 'wood'));
  // Target: a neat stack of crates with the crown on top.
  const tx = 1010;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3 - row; i++) {
      add(makeCrate(Matter, tx + (i - (2 - row) / 2) * 47, G - 22 - row * 46, 44, row % 2 ? 'stone' : 'wood'));
    }
  }
  add(makeCrown(Matter, tx, G - 22 - 3 * 46));
  return { name: 'Catapult Range', projectile: shot, prop };
}

export const SCENES = {
  tower: buildTower,
  bridge: buildBridge,
  ramp: buildRamp,
  domino: buildDomino,
  pyramid: buildPyramid,
  catapult: buildCatapult,
};
