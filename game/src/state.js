// state.js — one run of the survey: ship, resources, sites, log.

import { WORLD, SITES } from "./world-data.js";

export function createState() {
  const sites = SITES.map((site) => ({
    ...site,
    status: site.startCharted ? "charted" : "unscanned",
    revealed: !site.hidden,
    pulse: 0,
  }));
  const dock = sites.find((site) => site.id === "lantern-dock");
  return {
    phase: "ready", // ready | playing | paused | help | ended
    frozen: false, // staging scenes hold the sim until first input
    time: 0,
    timer: WORLD.collapseSeconds,
    fuel: WORLD.startFuel,
    hull: WORLD.startHull,
    score: 0,
    resources: { alloy: 0, volatiles: 0, data: 0 },
    sites,
    ship: {
      x: dock.x + 52,
      y: dock.y - 34,
      vx: 0,
      vy: 0,
      heading: -0.6,
      thrusting: false,
      thrustX: 0,
      thrustY: 0,
    },
    targetId: null,
    autopilot: false,
    autopilotBudget: null, // fuel the quoted burn plan may spend
    scanning: null, // { siteId, progress }
    log: [],
    discoveries: 0,
    particles: [],
    banner: null, // { text, until }
    discoveryCard: null, // { site, rewards, until }
    hurtFlash: 0,
    alarmCooldown: 0,
    endReason: null,
    muted: false,
  };
}

export function siteById(state, id) {
  return state.sites.find((site) => site.id === id) || null;
}

export function distanceToSite(state, site) {
  return Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
}

// The burn estimate shown before committing to a hop.
export function fuelCostTo(state, site) {
  const travel = Math.max(0, distanceToSite(state, site) - scanRadius(site) * 0.6);
  return Math.ceil(travel * WORLD.fuelPerUnit);
}

export function scanRadius(site) {
  return site.radius + 58;
}

export function inScanRange(state, site) {
  return distanceToSite(state, site) <= scanRadius(site);
}

export function nearestScannable(state) {
  let best = null;
  let bestDist = Infinity;
  for (const site of state.sites) {
    if (!site.revealed || site.status !== "unscanned") continue;
    const dist = distanceToSite(state, site);
    if (dist <= scanRadius(site) && dist < bestDist) {
      best = site;
      bestDist = dist;
    }
  }
  return best;
}

export function formatTimer(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return minutes + ":" + String(rest).padStart(2, "0");
}
