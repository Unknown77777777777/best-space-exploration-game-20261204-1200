// render-effects.js — seeded starfield, nebula, plume particles.
// Everything is drawn from code; there are no image assets.

import { WORLD } from "./world-data.js";

// Small deterministic RNG so the sky is the same on every load.
function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function buildStarfield() {
  const random = seededRandom(20261204);
  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({
      x: random() * WORLD.width,
      y: random() * WORLD.height,
      size: 0.6 + random() * 1.7,
      alpha: 0.25 + random() * 0.75,
      warm: random() > 0.72,
    });
  }
  const nebulae = [
    { x: 150, y: 150, radius: 240, color: "64, 90, 200", alpha: 0.16 },
    { x: 720, y: 560, radius: 270, color: "20, 140, 150", alpha: 0.13 },
    { x: 700, y: 110, radius: 210, color: "140, 60, 170", alpha: 0.12 },
    { x: 430, y: 338, radius: 300, color: "200, 90, 30", alpha: 0.10 },
    { x: 180, y: 580, radius: 200, color: "30, 110, 190", alpha: 0.12 },
  ];
  return { stars, nebulae };
}

export function drawBackdrop(ctx, sky, time) {
  for (const nebula of sky.nebulae) {
    const gradient = ctx.createRadialGradient(
      nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius
    );
    gradient.addColorStop(0, "rgba(" + nebula.color + ", " + nebula.alpha + ")");
    gradient.addColorStop(1, "rgba(" + nebula.color + ", 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius,
      nebula.radius * 2, nebula.radius * 2);
  }
  for (const star of sky.stars) {
    const twinkle = 0.75 + 0.25 * Math.sin(time * 1.7 + star.x * 0.11);
    ctx.globalAlpha = star.alpha * twinkle;
    ctx.fillStyle = star.warm ? "#ffe3b3" : "#dfe9ff";
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Exhaust particles sprayed from the tug's engine block while burning.
export function spawnPlume(state, strength) {
  const ship = state.ship;
  const backX = ship.x - Math.cos(ship.heading) * 22;
  const backY = ship.y - Math.sin(ship.heading) * 22;
  const count = strength > 0.6 ? 4 : 2;
  for (let i = 0; i < count; i++) {
    const spread = (Math.random() - 0.5) * 0.55;
    const angle = ship.heading + Math.PI + spread;
    const speed = 70 + Math.random() * 90;
    state.particles.push({
      x: backX,
      y: backY,
      vx: ship.vx * 0.35 + Math.cos(angle) * speed,
      vy: ship.vy * 0.35 + Math.sin(angle) * speed,
      life: 0.55 + Math.random() * 0.5,
      maxLife: 1.05,
      size: 2.4 + Math.random() * 3.4,
    });
  }
  if (state.particles.length > 420) {
    state.particles.splice(0, state.particles.length - 420);
  }
}

export function updateParticles(state, dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.965;
    particle.vy *= 0.965;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

export function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const fade = Math.max(0, particle.life / particle.maxLife);
    ctx.globalAlpha = fade * 0.85;
    ctx.fillStyle = fade > 0.55 ? "#ffd166" : "#ff8c42";
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * (1.25 - fade * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Red edge vignette when the hull is taking punishment.
export function drawHurtVignette(ctx, state) {
  if (state.hurtFlash <= 0.01) return;
  const gradient = ctx.createRadialGradient(
    WORLD.width / 2, WORLD.height / 2, WORLD.height * 0.34,
    WORLD.width / 2, WORLD.height / 2, WORLD.height * 0.78
  );
  gradient.addColorStop(0, "rgba(255, 40, 40, 0)");
  gradient.addColorStop(1, "rgba(255, 40, 40, " + (0.42 * state.hurtFlash) + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
}
