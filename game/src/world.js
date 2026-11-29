// world.js — the physics engine, the custom canvas renderer and the frame loop.
// Matter.js does the simulation; GRAVITAS draws every body itself so materials
// read as wood, stone, metal, rubber, ice and gold instead of flat debug shapes.

import { MATERIALS, isBlock } from './parts.js';
import { updateParticles, drawParticles, shakeOffset } from './effects.js';
import { thud } from './audio.js';

export const WORLD_W = 1280;
export const WORLD_H = 800;
export const GROUND_Y = 748;

const Matter = window.Matter;

let engine = null;
let canvas = null;
let ctx = null;
let running = true;
let slowmo = false;
let wind = 0;
let frame = 0;
let lastFpsTime = 0;
let framesThisSecond = 0;
let fps = 60;
const tickCallbacks = [];

export function initWorld(cv) {
  canvas = cv;
  ctx = cv.getContext('2d');
  engine = Matter.Engine.create({ enableSleeping: true });
  engine.gravity.y = 1;

  // Ground and soft side walls keep the playfield tidy.
  const ground = Matter.Bodies.rectangle(WORLD_W / 2, GROUND_Y + 30, WORLD_W + 400, 60, { isStatic: true, friction: 0.95 });
  ground.label = 'ground';
  const left = Matter.Bodies.rectangle(-30, WORLD_H / 2, 60, WORLD_H * 2, { isStatic: true });
  const right = Matter.Bodies.rectangle(WORLD_W + 30, WORLD_H / 2, 60, WORLD_H * 2, { isStatic: true });
  Matter.Composite.add(engine.world, [ground, left, right]);

  Matter.Events.on(engine, 'collisionStart', (ev) => {
    for (const pair of ev.pairs) {
      const depth = Math.hypot(pair.collision.depth.x || 0, pair.collision.depth.y || 0);
      // Relative approach speed: the magnitude of the velocity DIFFERENCE, so
      // two bodies flying at each other register the full impact.
      const rel = Math.hypot(
        (pair.bodyA.velocity.x || 0) - (pair.bodyB.velocity.x || 0),
        (pair.bodyA.velocity.y || 0) - (pair.bodyB.velocity.y || 0),
      );
      const speed = depth + rel;
      if (Number.isFinite(speed)) thud(Math.min(1, speed / 9));
    }
  });

  lastFpsTime = performance.now();
  requestAnimationFrame(loop);
  return engine;
}

export function getEngine() { return engine; }
export function getCtx() { return ctx; }
export function onTick(fn) { tickCallbacks.push(fn); }
export function setRunning(v) { running = v; }
export function isRunning() { return running; }
export function setSlowmo(v) { slowmo = v; }
export function isSlowmo() { return slowmo; }
export function setWind(v) { wind = v; }
export function setGravity(v) { if (engine) engine.gravity.y = v; }
export function flipGravity() {
  if (!engine) return;
  // A true toggle: down becomes up, up becomes down, and zero becomes down.
  engine.gravity.y = engine.gravity.y > 0 ? -1 : 1;
}

const history = [];
export function addBody(body) {
  Matter.Composite.add(engine.world, body);
  if (!body.isStatic) history.push({ kind: 'body', obj: body });
}
export function addConstraint(c) {
  Matter.Composite.add(engine.world, c);
  history.push({ kind: 'constraint', obj: c });
}
export function removeBody(body) { Matter.Composite.remove(engine.world, body); }
export function removeConstraint(c) { Matter.Composite.remove(engine.world, c); }

// Undo the player's most recent build action (part or joint), if any.
export function undoLast() {
  const last = history.pop();
  if (!last) return false;
  Matter.Composite.remove(engine.world, last.obj);
  return true;
}

export function allParts() {
  return Matter.Composite.allBodies(engine.world).filter((b) => !b.isStatic);
}
export function allConstraints() { return Matter.Composite.allConstraints(engine.world); }

export function clearWorld() {
  const bodies = Matter.Composite.allBodies(engine.world);
  for (const b of bodies) if (!b.isStatic) Matter.Composite.remove(engine.world, b);
  for (const c of Matter.Composite.allConstraints(engine.world)) Matter.Composite.remove(engine.world, c);
  history.length = 0;
}

export function bodyAt(x, y) {
  const bodies = Matter.Composite.allBodies(engine.world);
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    if (b.isStatic) continue;
    if (Matter.Bounds.contains(b.bounds, { x, y }) && Matter.Vertices.contains(b.vertices, { x, y })) return b;
  }
  return null;
}

export function getFps() { return fps; }

function loop(now) {
  requestAnimationFrame(loop);
  framesThisSecond++;
  if (now - lastFpsTime >= 1000) { fps = framesThisSecond; framesThisSecond = 0; lastFpsTime = now; }
  if (running && engine) {
    // Wind pushes light bodies sideways, like a fan across the workshop.
    if (wind !== 0) {
      for (const b of allParts()) {
        if (b.isSleeping) continue;
        Matter.Body.applyForce(b, b.position, { x: wind * 0.00016 * b.mass, y: 0 });
      }
    }
    try {
      Matter.Engine.update(engine, slowmo ? 1000 / 240 : 1000 / 60);
      frame++;
      for (const fn of tickCallbacks) fn(frame);
    } catch (err) {
      // One bad frame must never freeze the sandbox: skip it and keep playing.
      if (!loop.warned) { loop.warned = true; console.warn('GRAVITAS: skipped a faulty frame', err); }
    }
  }
  updateParticles();
  draw();
}

// ---- rendering ------------------------------------------------------------

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, '#a8c8e0');
  sky.addColorStop(0.72, '#cfe3ee');
  sky.addColorStop(0.721, '#9a7d55');
  sky.addColorStop(1, '#7d6240');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  // Distant hills.
  ctx.fillStyle = 'rgba(90,120,110,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 120);
  ctx.quadraticCurveTo(220, GROUND_Y - 210, 470, GROUND_Y - 130);
  ctx.quadraticCurveTo(760, GROUND_Y - 220, 1030, GROUND_Y - 140);
  ctx.quadraticCurveTo(1180, GROUND_Y - 190, 1280, GROUND_Y - 150);
  ctx.lineTo(1280, GROUND_Y); ctx.lineTo(0, GROUND_Y); ctx.closePath(); ctx.fill();
  // Ground: soil with a blueprint grid so distances and angles read clearly.
  ctx.fillStyle = '#8a6d47';
  ctx.fillRect(0, GROUND_Y, WORLD_W, WORLD_H - GROUND_Y);
  ctx.fillStyle = '#a5855c';
  ctx.fillRect(0, GROUND_Y, WORLD_W, 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= WORLD_W; x += 40) { ctx.moveTo(x, GROUND_Y); ctx.lineTo(x, WORLD_H); }
  for (let y = GROUND_Y; y <= WORLD_H; y += 26) { ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); }
  ctx.stroke();
}

function bodyPath(b) {
  const v = b.vertices;
  ctx.beginPath();
  ctx.moveTo(v[0].x, v[0].y);
  for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
  ctx.closePath();
}

function drawBody(b) {
  const g = (b.plugin && b.plugin.gravitas) || { kind: b.label, material: 'ground' };
  if (b.isStatic) {
    if (g.kind === 'ground' || b.label === 'ground') return; // ground is the background
    ctx.fillStyle = '#6f7d6a';
    bodyPath(b); ctx.fill();
    ctx.strokeStyle = '#4c5847'; ctx.lineWidth = 2; ctx.stroke();
    // Grass lip on static scenery.
    ctx.fillStyle = '#7fae6d';
    const top = Math.min(...b.vertices.map((v) => v.y));
    ctx.fillRect(b.bounds.min.x, top, b.bounds.max.x - b.bounds.min.x, 5);
    return;
  }
  const m = MATERIALS[g.material] || MATERIALS.wood;
  ctx.save();
  // Soft contact shadow sells weight.
  ctx.fillStyle = 'rgba(30,30,20,0.18)';
  ctx.beginPath();
  ctx.ellipse(b.position.x, Math.min(GROUND_Y + 4, b.bounds.max.y + 6), (b.bounds.max.x - b.bounds.min.x) / 2, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  bodyPath(b);
  ctx.fillStyle = m.fill;
  ctx.fill();
  ctx.clip();
  ctx.translate(b.position.x, b.position.y);
  ctx.rotate(b.angle);
  const w = b.bounds.max.x - b.bounds.min.x;
  const h = b.bounds.max.y - b.bounds.min.y;
  drawTexture(g, m, w, h);
  ctx.restore();
  bodyPath(b);
  ctx.strokeStyle = m.edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (g.kind === 'crown') drawCrownSparkle(b);
  if (isBlock(b) && b.plugin.gravitas.toppled) {
    // A small tilt marker on toppled blocks helps the demolition score read.
    ctx.fillStyle = 'rgba(224,123,42,0.85)';
    ctx.beginPath();
    ctx.arc(b.position.x, b.position.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTexture(g, m, w, h) {
  const kind = g.kind;
  if (g.material === 'wood') {
    ctx.strokeStyle = 'rgba(90,55,20,0.35)';
    ctx.lineWidth = 1.4;
    for (let y = -h / 2 + 5; y < h / 2; y += 7) {
      ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y + (y % 14 === 0 ? 1.5 : -1)); ctx.stroke();
    }
    if (kind === 'crate') {
      ctx.strokeStyle = 'rgba(90,55,20,0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 3, -h / 2 + 3); ctx.lineTo(w / 2 - 3, h / 2 - 3);
      ctx.moveTo(w / 2 - 3, -h / 2 + 3); ctx.lineTo(-w / 2 + 3, h / 2 - 3);
      ctx.stroke();
    }
  } else if (g.material === 'stone') {
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(((i * 37) % Math.max(10, w)) - w / 2, ((i * 23) % Math.max(10, h)) - h / 2, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(40,42,46,0.3)';
    ctx.beginPath(); ctx.moveTo(-w / 4, -h / 2); ctx.lineTo(-w / 6, h / 2); ctx.stroke();
  } else if (g.material === 'metal') {
    const sheen = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    sheen.addColorStop(0, 'rgba(255,255,255,0.30)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(40,50,60,0.5)';
    for (const [rx, ry] of [[-w / 2 + 6, -h / 2 + 6], [w / 2 - 6, -h / 2 + 6], [-w / 2 + 6, h / 2 - 6], [w / 2 - 6, h / 2 - 6]]) {
      ctx.beginPath(); ctx.arc(rx, ry, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (g.material === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2); ctx.lineTo(-w / 6, -h / 2); ctx.lineTo(w / 6, -h / 2); ctx.lineTo(-w / 6, h / 2);
    ctx.closePath(); ctx.fill();
  } else if (g.material === 'rubber' || kind === 'ball') {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.arc(-w / 6, -h / 6, Math.min(w, h) / 5, 0, Math.PI * 2); ctx.fill();
  } else if (g.material === 'gold') {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(-w / 2, -h / 2, w, 5);
  }
  if (kind === 'wheel') {
    ctx.strokeStyle = 'rgba(30,25,20,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, Math.min(w, h) / 2 - 2, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (Math.min(w, h) / 2 - 3), Math.sin(a) * (Math.min(w, h) / 2 - 3));
      ctx.stroke();
    }
  }
  if (kind === 'car-body') {
    ctx.fillStyle = '#33566e';
    ctx.fillRect(-w / 2 + 8, -6, 26, 10);
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(w / 2 - 6, 2, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (kind === 'car-cabin') {
    ctx.fillStyle = 'rgba(190,225,245,0.85)';
    ctx.fillRect(-w / 2 + 6, -h / 2 + 4, w - 22, h - 8);
  }
  if (kind === 'barrel') {
    ctx.strokeStyle = 'rgba(40,50,60,0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 6); ctx.lineTo(w / 2, -h / 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w / 2, h / 6); ctx.lineTo(w / 2, h / 6); ctx.stroke();
  }
  if (kind === 'domino') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(0, -h / 4, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, h / 4, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  if (kind === 'crown') {
    ctx.fillStyle = '#fff3b0';
    for (const px of [-w / 3, 0, w / 3]) {
      ctx.beginPath();
      ctx.moveTo(px - 5, -h / 2); ctx.lineTo(px, -h / 2 - 9); ctx.lineTo(px + 5, -h / 2);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawCrownSparkle(b) {
  const t = performance.now() / 300;
  ctx.fillStyle = 'rgba(255,240,170,0.9)';
  for (let i = 0; i < 3; i++) {
    const a = t + (i * Math.PI * 2) / 3;
    const x = b.position.x + Math.cos(a) * 26;
    const y = b.position.y - 14 + Math.sin(a) * 6;
    ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawConstraint(c) {
  if (!c.bodyA || !c.bodyB) return;
  const a = Matter.Vector.add(c.bodyA.position, Matter.Vector.rotate(c.pointA || { x: 0, y: 0 }, c.bodyA.angle));
  const b = Matter.Vector.add(c.bodyB.position, Matter.Vector.rotate(c.pointB || { x: 0, y: 0 }, c.bodyB.angle));
  const stiff = (c.stiffness || 0) > 0.7;
  ctx.strokeStyle = stiff ? 'rgba(70,60,50,0.9)' : 'rgba(120,85,40,0.85)';
  ctx.lineWidth = stiff ? 3.4 : 2.2;
  ctx.setLineDash(stiff ? [] : [6, 4]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
}

export function draw() {
  if (!ctx || !engine) return;
  const off = shakeOffset();
  ctx.save();
  ctx.translate(off.x, off.y);
  drawBackground();
  for (const c of allConstraints()) drawConstraint(c);
  const bodies = Matter.Composite.allBodies(engine.world);
  for (const b of bodies) drawBody(b);
  drawParticles(ctx);
  ctx.restore();
}
