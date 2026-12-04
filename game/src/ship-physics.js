// ship-physics.js — thrust, drift, gravity, autopilot, hazards.
// Fuel only ever burns while the engine does; drifting is free,
// which is the whole temptation of the game.

import { WORLD } from "./world-data.js";
import { siteById, scanRadius, fuelCostTo } from "./state.js";
import { spawnPlume } from "./render-effects.js";

const THRUST_ACCEL = 105;
const MANUAL_BURN_RATE = 10.5; // fuel per second of manual thrust
const STAR_GRAVITY = 95000;
const DRAG = 0.012; // whisper-thin: velocity is kept

function gravityAt(state, x, y) {
  let ax = 0;
  let ay = 0;
  const bodies = [{ x: WORLD.starX, y: WORLD.starY, mu: STAR_GRAVITY }];
  for (const site of state.sites) {
    if (site.gravity > 0) bodies.push({ x: site.x, y: site.y, mu: site.gravity });
  }
  for (const body of bodies) {
    const dx = body.x - x;
    const dy = body.y - y;
    const distSq = dx * dx + dy * dy + 900;
    const dist = Math.sqrt(distSq);
    const pull = Math.min(42, body.mu / distSq);
    ax += (dx / dist) * pull;
    ay += (dy / dist) * pull;
  }
  return { ax, ay };
}

// Steering vector for the autopilot: arrive, don't orbit.
function autopilotThrust(state, target) {
  const dx = target.x - state.ship.x;
  const dy = target.y - state.ship.y;
  const dist = Math.hypot(dx, dy);
  const stopAt = scanRadius(target) * 0.55;
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (dist <= scanRadius(target) && speed < 30) {
    return { x: 0, y: 0, arrived: true };
  }
  const desiredSpeed = Math.min(138, Math.max(0, (dist - stopAt) * 0.55));
  const dvx = dist > 1 ? (dx / dist) * desiredSpeed - state.ship.vx : -state.ship.vx;
  const dvy = dist > 1 ? (dy / dist) * desiredSpeed - state.ship.vy : -state.ship.vy;
  const dv = Math.hypot(dvx, dvy);
  if (dv < 4) return { x: 0, y: 0, arrived: dist <= scanRadius(target) };
  const scale = Math.min(1, dv / 45);
  return { x: (dvx / dv) * scale, y: (dvy / dv) * scale, arrived: false };
}

export function updateShip(state, dt, input, events) {
  const ship = state.ship;
  let thrustX = input.x;
  let thrustY = input.y;
  const manual = Math.hypot(thrustX, thrustY) > 0.01;

  if (manual && state.autopilot) {
    state.autopilot = false;
    state.autopilotBudget = null;
    events.push("autopilot-off");
  }

  let autopilotVector = null;
  if (!manual && state.autopilot) {
    const target = siteById(state, state.targetId);
    if (!target) {
      state.autopilot = false;
      state.autopilotBudget = null;
    } else {
      if (state.autopilotBudget === null) {
        state.autopilotBudget = fuelCostTo(state, target);
      }
      autopilotVector = autopilotThrust(state, target);
      thrustX = autopilotVector.x;
      thrustY = autopilotVector.y;
      if (autopilotVector.arrived) {
        state.autopilot = false;
        state.autopilotBudget = null;
        events.push("arrived");
      }
    }
  }

  const thrustMag = Math.min(1, Math.hypot(thrustX, thrustY));
  ship.thrusting = thrustMag > 0.05 && state.fuel > 0;
  ship.thrustX = thrustMag > 0 ? thrustX / Math.max(1, thrustMag) : 0;
  ship.thrustY = thrustMag > 0 ? thrustY / Math.max(1, thrustMag) : 0;

  if (ship.thrusting) {
    ship.vx += ship.thrustX * THRUST_ACCEL * thrustMag * dt;
    ship.vy += ship.thrustY * THRUST_ACCEL * thrustMag * dt;
    ship.heading = Math.atan2(ship.thrustY, ship.thrustX);
    if (state.autopilot) {
      // A burn plan pays the quoted rate per unit travelled, and
      // never more than the quote shown before committing.
      const travelled = Math.hypot(ship.vx, ship.vy) * dt;
      const charge = Math.min(
        travelled * WORLD.fuelPerUnit,
        Math.max(0, state.autopilotBudget || 0)
      );
      state.autopilotBudget -= charge;
      state.fuel = Math.max(0, state.fuel - charge);
    } else {
      state.fuel = Math.max(0, state.fuel - MANUAL_BURN_RATE * thrustMag * dt);
    }
    spawnPlume(state, thrustMag);
    if (state.fuel <= 0) {
      state.autopilot = false;
      state.autopilotBudget = null;
      events.push("fuel-empty");
    }
  } else if (Math.hypot(ship.vx, ship.vy) > 6) {
    ship.heading = Math.atan2(ship.vy, ship.vx);
  }

  const gravity = gravityAt(state, ship.x, ship.y);
  ship.vx += gravity.ax * dt;
  ship.vy += gravity.ay * dt;
  const dragFactor = Math.max(0, 1 - DRAG * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Chart edges: soft bounce so the tug never leaves the survey.
  const margin = 26;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.55; }
  if (ship.x > WORLD.width - margin) { ship.x = WORLD.width - margin; ship.vx = -Math.abs(ship.vx) * 0.55; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.55; }
  if (ship.y > WORLD.height - margin) { ship.y = WORLD.height - margin; ship.vy = -Math.abs(ship.vy) * 0.55; }

  collideWithBodies(state, events);
  applyHazards(state, dt, events);
}

function collideWithBodies(state, events) {
  const ship = state.ship;
  const bodies = [
    { x: WORLD.starX, y: WORLD.starY, radius: WORLD.starRadius, name: "the ember star", damage: 16 },
    ...state.sites
      .filter((site) => site.revealed && site.kind !== "dock" && site.kind !== "cache")
      .map((site) => ({ x: site.x, y: site.y, radius: site.radius, name: site.name, damage: 9 })),
  ];
  for (const body of bodies) {
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const dist = Math.hypot(dx, dy);
    const minDist = body.radius + 13;
    if (dist >= minDist || dist === 0) continue;
    const nx = dx / dist;
    const ny = dy / dist;
    ship.x = body.x + nx * minDist;
    ship.y = body.y + ny * minDist;
    const closing = -(ship.vx * nx + ship.vy * ny);
    ship.vx += nx * closing * 1.5;
    ship.vy += ny * closing * 1.5;
    if (closing > 42) {
      damageHull(state, body.damage, "Hard impact — " + body.name, events);
    }
  }
}

function applyHazards(state, dt, events) {
  const ship = state.ship;
  const starDist = Math.hypot(ship.x - WORLD.starX, ship.y - WORLD.starY);
  if (starDist < 104) {
    state.hull = Math.max(0, state.hull - 2.4 * dt);
    state.hurtFlash = Math.max(state.hurtFlash, 0.35);
    if (state.alarmCooldown <= 0) {
      events.push("hazard-warning:STAR HEAT — pull away");
      state.alarmCooldown = 2.4;
    }
  }
  for (const site of state.sites) {
    if (!site.hazard || !site.revealed || site.status === "charted") continue;
    const dist = Math.hypot(ship.x - site.x, ship.y - site.y);
    if (dist < scanRadius(site) * 0.72) {
      state.hull = Math.max(0, state.hull - 0.6 * dt);
      state.hurtFlash = Math.max(state.hurtFlash, 0.22);
    }
  }
}

export function damageHull(state, amount, reason, events) {
  state.hull = Math.max(0, state.hull - amount);
  state.hurtFlash = 1;
  events.push("damaged:" + reason);
}

// Dotted predicted route: where the burn plan (or the drift) takes her.
export function predictedRoute(state) {
  const points = [];
  let x = state.ship.x;
  let y = state.ship.y;
  let vx = state.ship.vx;
  let vy = state.ship.vy;
  const target = siteById(state, state.targetId);
  const step = 0.14;
  const steps = target ? 64 : 26;
  for (let i = 0; i < steps; i++) {
    if (target && state.fuel > 0) {
      const dx = target.x - x;
      const dy = target.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist <= scanRadius(target) * 0.55) break;
      const desiredSpeed = Math.min(138, (dist - scanRadius(target) * 0.55) * 0.55);
      const dvx = (dx / dist) * desiredSpeed - vx;
      const dvy = (dy / dist) * desiredSpeed - vy;
      const dv = Math.hypot(dvx, dvy);
      if (dv > 4) {
        const accel = THRUST_ACCEL * Math.min(1, dv / 45);
        vx += (dvx / dv) * accel * step;
        vy += (dvy / dv) * accel * step;
      }
    }
    const gravity = gravityAt(state, x, y);
    vx += gravity.ax * step;
    vy += gravity.ay * step;
    x += vx * step;
    y += vy * step;
    if (i % 2 === 0) points.push({ x, y });
  }
  return points;
}
