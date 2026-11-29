// tools.js — the player's hands: drag, beam drawing, ropes, welds, bombs, eraser.
// Pointer input is converted from screen pixels to world coordinates so the
// tools stay exact whatever size the browser window is.

import { makeBeam } from './parts.js';
import { addBody, addConstraint, removeBody, removeConstraint, bodyAt, getEngine, getCtx, allConstraints } from './world.js';
import { explode } from './effects.js';
import { boom, click } from './audio.js';

const Matter = window.Matter;

const tool = { name: 'drag', material: 'wood' };
let snapOn = false;
export function setSnap(v) { snapOn = v; }
export function isSnap() { return snapOn; }
const GRID = 20;
export function snapPoint(p) {
  if (!snapOn) return p;
  return { x: Math.round(p.x / GRID) * GRID, y: Math.round(p.y / GRID) * GRID };
}
let dragConstraint = null;
let beamStart = null;
let beamPreview = null;
let joinFirst = null;
let mouse = { x: 0, y: 0 };
let carRef = null;
const keysDown = new Set();

export function setTool(name) { tool.name = name; joinFirst = null; beamStart = null; }
export function debugKeys() { return [...keysDown]; }
export function getTool() { return tool; }
export function setMaterial(m) { tool.material = m; }
export function setCar(car) { carRef = car; }

function toWorld(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  const raw = {
    x: ((ev.clientX - r.left) / r.width) * 1280,
    y: ((ev.clientY - r.top) / r.height) * 800,
  };
  // Beam endpoints snap to the grid for precise construction; free tools
  // (drag, erase, bomb) always use the exact pointer position.
  return tool.name === 'beam' ? snapPoint(raw) : raw;
}

export function attachTools(canvas) {
  canvas.addEventListener('pointerdown', (ev) => {
    mouse = toWorld(canvas, ev);
    const engine = getEngine();
    if (tool.name === 'drag') {
      const b = bodyAt(mouse.x, mouse.y);
      if (b) {
        // A constraint with no bodyA anchors pointA in the world: the classic
        // mouse-drag spring. pointB is the grab point in the body's own frame.
        dragConstraint = Matter.Constraint.create({
          pointA: { x: mouse.x, y: mouse.y },
          bodyB: b, pointB: Matter.Vector.rotate(Matter.Vector.sub({ x: mouse.x, y: mouse.y }, b.position), -b.angle),
          stiffness: 0.12, damping: 0.08, length: 0,
        });
        Matter.Composite.add(engine.world, dragConstraint);
        Matter.Sleeping.set(b, false);
      }
    } else if (tool.name === 'beam') {
      beamStart = { ...mouse };
    } else if (tool.name === 'rope' || tool.name === 'weld') {
      const b = bodyAt(mouse.x, mouse.y);
      if (b) {
        if (!joinFirst) {
          joinFirst = b;
          click();
        } else if (b !== joinFirst) {
          const stiff = tool.name === 'weld';
          addConstraint(Matter.Constraint.create({
            bodyA: joinFirst, bodyB: b,
            stiffness: stiff ? 0.85 : 0.06,
            damping: stiff ? 0.1 : 0.04,
            length: stiff ? undefined : Math.hypot(b.position.x - joinFirst.position.x, b.position.y - joinFirst.position.y),
          }));
          joinFirst = null;
          click();
        }
      }
    } else if (tool.name === 'bomb') {
      dropBomb(mouse.x, mouse.y);
    } else if (tool.name === 'erase') {
      const b = bodyAt(mouse.x, mouse.y);
      if (b) {
        for (const c of allConstraints()) {
          if (c.bodyA === b || c.bodyB === b) removeConstraint(c);
        }
        removeBody(b);
        click();
      }
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    mouse = toWorld(canvas, ev);
    if (dragConstraint) dragConstraint.pointA = { x: mouse.x, y: mouse.y };
    if (beamStart) beamPreview = { from: beamStart, to: { ...mouse } };
  });

  const release = () => {
    if (dragConstraint) {
      Matter.Composite.remove(getEngine().world, dragConstraint);
      dragConstraint = null;
    }
    if (beamStart && beamPreview) {
      const beam = makeBeam(Matter, beamStart.x, beamStart.y, mouse.x, mouse.y, tool.material);
      if (beam) { addBody(beam); click(); }
    }
    beamStart = null;
    beamPreview = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (ev) => {
    keysDown.add(ev.code);
    if (carRef && (ev.code === 'ArrowLeft' || ev.code === 'ArrowRight')) ev.preventDefault();
  });
  window.addEventListener('keyup', (ev) => keysDown.delete(ev.code));
}

// Drive the car while arrow keys are held (called every tick from main.js).
// Sleeping wheels ignore a new angular velocity, so wake the whole car first
// and add a gentle chassis push: the drive must bite even from a standstill.
export function driveCar() {
  if (!carRef) return;
  const dir = (keysDown.has('ArrowRight') ? 1 : 0) - (keysDown.has('ArrowLeft') ? 1 : 0);
  if (!dir) return;
  for (const wheel of carRef.wheels) {
    Matter.Sleeping.set(wheel, false);
    Matter.Body.setAngularVelocity(wheel, dir * 0.5);
  }
  Matter.Sleeping.set(carRef.chassis, false);
  Matter.Body.applyForce(carRef.chassis, carRef.chassis.position, { x: dir * 0.0009 * carRef.chassis.mass, y: 0 });
}

export function dropBomb(x, y) {
  explode(Matter, getEngine(), x, y, 200, 0.06, { boom });
}

export function drawToolOverlay() {
  const ctx = getCtx();
  if (!ctx) return;
  if (beamPreview) {
    ctx.strokeStyle = 'rgba(224,123,42,0.9)';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(beamPreview.from.x, beamPreview.from.y);
    ctx.lineTo(beamPreview.to.x, beamPreview.to.y);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
  if (joinFirst) {
    ctx.strokeStyle = 'rgba(42,111,151,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(joinFirst.position.x, joinFirst.position.y, 18 + Math.sin(performance.now() / 150) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(joinFirst.position.x, joinFirst.position.y);
    ctx.lineTo(mouse.x, mouse.y);
    ctx.stroke();
  }
}
