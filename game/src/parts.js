// parts.js — materials and part factories.
// Every spawnable part is a Matter body tagged with plugin data the renderer
// and the scoreboard read: its material, whether it counts as a "block" for
// toppling, and the home pose it started in.

export const MATERIALS = {
  wood:   { density: 0.0016, friction: 0.55, frictionStatic: 0.9, restitution: 0.05, fill: '#b07a3f', edge: '#7d5225', label: 'Wood' },
  stone:  { density: 0.0042, friction: 0.75, frictionStatic: 1.0, restitution: 0.02, fill: '#8d9299', edge: '#5c6167', label: 'Stone' },
  metal:  { density: 0.0060, friction: 0.35, frictionStatic: 0.6, restitution: 0.18, fill: '#aebfd0', edge: '#6e8299', label: 'Metal' },
  rubber: { density: 0.0011, friction: 0.90, frictionStatic: 1.0, restitution: 0.92, fill: '#d95f4b', edge: '#a03a2a', label: 'Rubber' },
  ice:    { density: 0.0013, friction: 0.03, frictionStatic: 0.05, restitution: 0.25, fill: '#bfe6f2', edge: '#7fb8cc', label: 'Ice' },
  gold:   { density: 0.0050, friction: 0.45, frictionStatic: 0.7, restitution: 0.10, fill: '#f2c230', edge: '#b98d14', label: 'Gold' },
};

let nextId = 1;

function tag(body, kind, material, isBlock = true) {
  body.plugin.gravitas = {
    id: nextId++, kind, material,
    isBlock,
    home: { x: body.position.x, y: body.position.y, angle: body.angle },
    toppled: false,
  };
  body.label = kind;
  return body;
}

function opts(material, extra = {}) {
  const m = MATERIALS[material];
  return {
    density: m.density, friction: m.friction,
    frictionStatic: m.frictionStatic, restitution: m.restitution,
    ...extra,
  };
}

export function makeCrate(Matter, x, y, size = 44, material = 'wood') {
  return tag(Matter.Bodies.rectangle(x, y, size, size, opts(material, { chamfer: { radius: 3 } })), 'crate', material);
}

export function makeBall(Matter, x, y, r = 20, material = 'rubber') {
  return tag(Matter.Bodies.circle(x, y, r, opts(material, { frictionAir: 0.008 })), 'ball', material);
}

export function makeBoulder(Matter, x, y, r = 30, material = 'stone') {
  return tag(Matter.Bodies.circle(x, y, r, opts(material, { frictionAir: 0.004 })), 'boulder', material);
}

export function makeWheel(Matter, x, y, r = 24, material = 'wood') {
  const wheel = Matter.Bodies.circle(x, y, r, opts(material, { friction: 0.95, frictionAir: 0.01 }));
  return tag(wheel, 'wheel', material);
}

export function makePlank(Matter, x, y, w = 130, h = 16, material = 'wood', angle = 0) {
  const plank = Matter.Bodies.rectangle(x, y, w, h, opts(material, { chamfer: { radius: 2 } }));
  if (angle) Matter.Body.setAngle(plank, angle);
  return tag(plank, 'plank', material);
}

export function makeDomino(Matter, x, y, material = 'wood') {
  return tag(Matter.Bodies.rectangle(x, y, 14, 62, opts(material, { chamfer: { radius: 2 } })), 'domino', material);
}

export function makeBarrel(Matter, x, y, material = 'metal') {
  return tag(Matter.Bodies.rectangle(x, y, 34, 46, opts(material, { chamfer: { radius: 9 } })), 'barrel', material);
}

export function makeCrown(Matter, x, y) {
  const crown = Matter.Bodies.rectangle(x, y, 40, 26, opts('gold', { chamfer: { radius: 4 } }));
  return tag(crown, 'crown', 'gold');
}

// A drivable car: chassis + two wheels on springy axle constraints.
// Returns { group: [bodies...], constraints, chassis, wheels }.
export function makeCar(Matter, x, y, material = 'metal') {
  const group = Matter.Body.nextGroup(true);
  const chassis = Matter.Bodies.rectangle(x, y, 108, 22, {
    ...opts(material), collisionFilter: { group },
    chamfer: { radius: 6 },
  });
  tag(chassis, 'car-body', material, false);
  const cabin = Matter.Bodies.rectangle(x - 6, y - 20, 52, 20, {
    ...opts(material), density: 0.0012, collisionFilter: { group }, chamfer: { radius: 7 },
  });
  tag(cabin, 'car-cabin', material, false);
  const wheelOpts = { friction: 0.95, frictionStatic: 1.4, restitution: 0.1, density: 0.0022, collisionFilter: { group } };
  const wheelA = Matter.Bodies.circle(x - 34, y + 18, 15, wheelOpts);
  const wheelB = Matter.Bodies.circle(x + 34, y + 18, 15, wheelOpts);
  tag(wheelA, 'wheel', 'rubber', false);
  tag(wheelB, 'wheel', 'rubber', false);
  const weldBody = Matter.Constraint.create({ bodyA: chassis, bodyB: cabin, pointA: { x: -6, y: -10 }, pointB: { x: 0, y: 10 }, stiffness: 0.9, length: 0 });
  const axleA = Matter.Constraint.create({ bodyA: chassis, pointA: { x: -34, y: 12 }, bodyB: wheelA, stiffness: 0.45, damping: 0.12, length: 4 });
  const axleB = Matter.Constraint.create({ bodyA: chassis, pointA: { x: 34, y: 12 }, bodyB: wheelB, stiffness: 0.45, damping: 0.12, length: 4 });
  return {
    bodies: [chassis, cabin, wheelA, wheelB],
    constraints: [weldBody, axleA, axleB],
    chassis, wheels: [wheelA, wheelB],
  };
}

// A beam drawn by the player between two points (the Beam tool).
export function makeBeam(Matter, x1, y1, x2, y2, material = 'wood') {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 18) return null;
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  const beam = Matter.Bodies.rectangle(cx, cy, len, 13, opts(material, { chamfer: { radius: 2 } }));
  Matter.Body.setAngle(beam, Math.atan2(y2 - y1, x2 - x1));
  return tag(beam, 'beam', material);
}

// Static scenery: ground segments, cliffs, ramps. Not counted as blocks.
export function makeStatic(Matter, x, y, w, h, angle = 0, kind = 'ground') {
  const body = Matter.Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.9 });
  if (angle) Matter.Body.setAngle(body, angle);
  body.plugin.gravitas = { id: nextId++, kind, material: 'ground', isBlock: false, static: true };
  body.label = kind;
  return body;
}

export function isBlock(body) {
  return !!(body.plugin && body.plugin.gravitas && body.plugin.gravitas.isBlock);
}

// A block counts as toppled when it has fallen far from home or tipped over.
export function checkToppled(body) {
  const g = body.plugin.gravitas;
  if (!g || !g.isBlock || g.toppled) return false;
  const dx = body.position.x - g.home.x;
  const dy = body.position.y - g.home.y;
  let da = Math.abs(body.angle - g.home.angle) % (Math.PI * 2);
  if (da > Math.PI) da = Math.PI * 2 - da;
  if (Math.hypot(dx, dy) > 55 || da > 0.65) {
    g.toppled = true;
    return true;
  }
  return false;
}
