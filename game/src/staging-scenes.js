// staging-scenes.js — frozen attract/demo states for screenshots.
// Each scene arranges the real game state mid-run and holds the
// simulation still until the player's first input resumes it.

import { siteById } from "./state.js";
import { applyDiscovery } from "./discovery-log.js";

function chartSite(state, id) {
  const site = siteById(state, id);
  site.status = "charted";
  applyDiscovery(state, site);
  state.discoveryCard = null;
  return site;
}

function seedTrail(state, count, spacing) {
  const ship = state.ship;
  for (let i = 0; i < count; i++) {
    const back = 26 + i * spacing;
    state.particles.push({
      x: ship.x - Math.cos(ship.heading) * back + Math.sin(i * 2.7) * 5,
      y: ship.y - Math.sin(ship.heading) * back + Math.cos(i * 2.1) * 5,
      vx: 0, vy: 0,
      life: 1 - i / (count * 1.25),
      maxLife: 1,
      size: 2.6 + (i % 4),
    });
  }
}

export function applyStagingScene(state, sceneName) {
  state.phase = "playing";
  state.frozen = true;
  state.time = 42;

  if (sceneName === "cover") {
    chartSite(state, "bracken");
    chartSite(state, "pale-sister");
    state.ship.x = 318;
    state.ship.y = 462;
    state.ship.vx = 34;
    state.ship.vy = -22;
    state.ship.heading = Math.atan2(-22, 34);
    state.fuel = 62;
    state.hull = 88;
    state.timer = 161; // 2:41 left on the collapse clock
    state.targetId = "copper-giant";
  } else if (sceneName === "burn") {
    chartSite(state, "bracken");
    state.ship.x = 478;
    state.ship.y = 248;
    state.ship.vx = 104;
    state.ship.vy = -46;
    state.ship.heading = Math.atan2(-46, 104);
    state.ship.thrusting = true;
    state.fuel = 74;
    state.hull = 94;
    state.timer = 198;
    state.targetId = "copper-giant";
    state.autopilot = true;
    seedTrail(state, 34, 7);
  } else if (sceneName === "scan") {
    chartSite(state, "bracken");
    const pale = siteById(state, "pale-sister");
    pale.status = "scanning";
    state.scanning = { siteId: pale.id, progress: 0.55, lastPing: 3 };
    state.ship.x = pale.x + 66;
    state.ship.y = pale.y - 8;
    state.ship.heading = Math.atan2(pale.y - state.ship.y, pale.x - state.ship.x);
    state.fuel = 71;
    state.hull = 96;
    state.timer = 205;
    state.targetId = pale.id;
  } else if (sceneName === "payoff") {
    chartSite(state, "bracken");
    chartSite(state, "pale-sister");
    chartSite(state, "hollow-ark");
    chartSite(state, "copper-giant");
    const vault = chartSite(state, "vault-of-salt");
    state.discoveryCard = { site: vault, until: state.time + 999 };
    state.ship.x = vault.x + 64;
    state.ship.y = vault.y + 34;
    state.ship.heading = -2.65;
    state.fuel = 18;
    state.hull = 64;
    state.timer = 24; // red clock, under thirty seconds
    state.targetId = vault.id;
  } else {
    state.frozen = false;
    state.phase = "ready";
    return false;
  }
  return true;
}
