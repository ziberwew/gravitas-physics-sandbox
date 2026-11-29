// effects.js — particles, screen shake and explosion force.
// Pure canvas particles (dust, sparks, splinters, smoke) drawn over the world;
// explosions also push real physics bodies, so effects change the simulation.

const particles = [];
let shakeTime = 0;
let shakePower = 0;

export function spawnBurst(x, y, color, count = 10, speed = 3) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (0.3 + Math.random() * 0.7) * speed;
    particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1,
      life: 1, decay: 0.02 + Math.random() * 0.03,
      size: 2 + Math.random() * 3, color, gravity: 0.12, smoke: false,
    });
  }
}

export function spawnSmoke(x, y, count = 8) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 0.8,
      life: 1, decay: 0.008 + Math.random() * 0.01,
      size: 10 + Math.random() * 16, color: '90,90,95', gravity: -0.01, smoke: true,
    });
  }
}

export function shake(power, time = 18) {
  shakePower = Math.max(shakePower, power);
  shakeTime = Math.max(shakeTime, time);
}

export function shakeOffset() {
  if (shakeTime <= 0) return { x: 0, y: 0 };
  shakeTime--;
  const p = shakePower * (shakeTime / 18);
  return { x: (Math.random() - 0.5) * p, y: (Math.random() - 0.5) * p };
}

// Radial blast: returns nothing, but applies an impulse to every body in range
// and spawns the fireball, sparks and smoke that sell the force.
export function explode(Matter, engine, x, y, radius = 190, power = 0.055, fx = {}) {
  const bodies = Matter.Composite.allBodies(engine.world);
  for (const b of bodies) {
    if (b.isStatic) continue;
    const dx = b.position.x - x;
    const dy = b.position.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > radius + 40) continue;
    const fall = Math.max(0, 1 - dist / (radius + 40));
    const f = power * fall * (b.mass || 1);
    Matter.Body.applyForce(b, b.position, { x: (dx / dist) * f, y: (dy / dist) * f - f * 0.35 });
    Matter.Body.setAngularVelocity(b, b.angularVelocity + (Math.random() - 0.5) * 0.3 * fall);
  }
  spawnBurst(x, y, '255,170,40', 26, 7);
  spawnBurst(x, y, '255,90,30', 18, 5);
  spawnBurst(x, y, '120,110,100', 12, 3);
  spawnSmoke(x, y - 10, 10);
  shake(14, 20);
  if (fx.boom) fx.boom();
}

export function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += p.gravity;
    p.vx *= 0.99; p.life -= p.decay;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function drawParticles(ctx) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life) * (p.smoke ? 0.28 : 0.9);
    ctx.fillStyle = `rgba(${p.color},${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.smoke ? (1.6 - p.life * 0.6) : p.life), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function particleCount() { return particles.length; }
