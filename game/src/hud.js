// hud.js — the right-hand panel, banners, cards and overlays.

import { WORLD, captainTitle } from "./world-data.js";
import {
  siteById, distanceToSite, fuelCostTo, inScanRange,
  nearestScannable, formatTimer,
} from "./state.js";
import { resolvingReadout } from "./scan.js";
import { rewardSummary, renderDiscoveryLog } from "./discovery-log.js";

export function collectHud() {
  const byId = (id) => document.getElementById(id);
  return {
    fuelValue: byId("fuel-value"),
    fuelBar: byId("fuel-bar"),
    timerValue: byId("timer-value"),
    timerBar: byId("timer-bar"),
    hullValue: byId("hull-value"),
    hullBar: byId("hull-bar"),
    scoreValue: byId("score-value"),
    resAlloy: byId("res-alloy"),
    resVolatiles: byId("res-volatiles"),
    resData: byId("res-data"),
    targetName: byId("target-name"),
    targetStats: byId("target-stats"),
    targetReadout: byId("target-readout"),
    autopilotBtn: byId("autopilot-btn"),
    scanBtn: byId("scan-btn"),
    logList: byId("discovery-log"),
    logCount: byId("log-count"),
    progressBar: byId("chart-progress-bar"),
    progressText: byId("chart-progress-text"),
    banner: byId("banner"),
    card: byId("discovery-card"),
    overlay: byId("overlay"),
    lastLogLength: -1,
    lastCardSite: null,
  };
}

export function updateHud(hud, state) {
  hud.fuelValue.textContent = Math.ceil(state.fuel);
  hud.fuelBar.style.width = Math.min(100, (state.fuel / WORLD.startFuel) * 100) + "%";
  hud.timerValue.textContent = formatTimer(state.timer);
  hud.timerValue.className = "vital-value" + (state.timer < 30 ? " danger" : "");
  hud.timerBar.style.width = Math.max(0, (state.timer / WORLD.collapseSeconds) * 100) + "%";
  hud.hullValue.textContent = Math.ceil(state.hull);
  hud.hullBar.style.width = Math.max(0, state.hull) + "%";
  hud.hullBar.className = state.hull < 35 ? "hurt" : "";
  hud.scoreValue.textContent = state.score;
  hud.resAlloy.textContent = state.resources.alloy;
  hud.resVolatiles.textContent = state.resources.volatiles;
  hud.resData.textContent = state.resources.data;

  updateTargetPanel(hud, state);
  updateScanButton(hud, state);

  if (hud.lastLogLength !== state.log.length) {
    hud.lastLogLength = state.log.length;
    renderDiscoveryLog(state, hud.logList, hud.logCount);
  }
  const revealedSites = state.sites.filter((site) => site.revealed);
  const chartedSites = revealedSites.filter((site) => site.status === "charted").length;
  hud.progressBar.style.width =
    Math.round((chartedSites / Math.max(1, revealedSites.length)) * 100) + "%";
  hud.progressText.textContent =
    chartedSites + " of " + revealedSites.length + " sites charted — far sites pay more";

  if (state.banner && state.time < state.banner.until) {
    hud.banner.textContent = state.banner.text;
    hud.banner.classList.remove("hidden");
  } else {
    hud.banner.classList.add("hidden");
  }

  updateDiscoveryCard(hud, state);
}

function updateTargetPanel(hud, state) {
  const target = siteById(state, state.targetId);
  if (!target) {
    hud.targetName.textContent = "No target locked";
    hud.targetStats.textContent = "Click a site on the chart to lock it.";
    hud.targetReadout.textContent = "";
    hud.autopilotBtn.disabled = true;
    hud.autopilotBtn.textContent = "AUTOPILOT BURN [ENTER]";
    return;
  }
  const dist = Math.round(distanceToSite(state, target));
  const cost = fuelCostTo(state, target);
  const eta = Math.max(1, Math.round(dist / 105));
  const affordable = cost <= state.fuel;
  hud.targetName.textContent = target.icon + " " + target.name;
  hud.targetName.style.color = target.color;

  let statusText;
  if (target.status === "charted") statusText = "✓ charted";
  else if (target.status === "scanning") statusText = "◉ scanning…";
  else if (inScanRange(state, target)) statusText = "in scan range";
  else statusText = target.hazard ? "⚠ " + target.hazard : "unscanned";

  hud.targetStats.innerHTML =
    "Dist <b>" + dist + "</b> · Burn " +
    '<span class="' + (affordable ? "cost-ok" : "cost-bad") + '">' + cost + " fuel</span>" +
    " · ~" + eta + "s · " + statusText +
    "<br>" + target.tagline;

  if (state.scanning && state.scanning.siteId === target.id) {
    hud.targetReadout.textContent =
      resolvingReadout(target, state.scanning.progress).slice(0, 46);
  } else if (target.status === "charted") {
    hud.targetReadout.textContent = rewardSummary(target.rewards);
  } else {
    hud.targetReadout.textContent = affordable ? "" : "⚠ NOT ENOUGH FUEL FOR THIS BURN";
  }

  const canBurn = target.status !== "charted" && affordable && state.fuel > 0 &&
    !inScanRange(state, target) && state.phase === "playing";
  hud.autopilotBtn.disabled = !canBurn && !state.autopilot;
  hud.autopilotBtn.textContent = state.autopilot
    ? "■ BURNING — thrust to cancel"
    : affordable ? "AUTOPILOT BURN [ENTER]" : "INSUFFICIENT FUEL";
}

function updateScanButton(hud, state) {
  const scannable = nearestScannable(state);
  if (state.scanning) {
    const site = siteById(state, state.scanning.siteId);
    hud.scanBtn.disabled = true;
    hud.scanBtn.textContent = "◉ SCANNING " + (site ? site.name.toUpperCase() : "") +
      " " + Math.round(state.scanning.progress * 100) + "%";
    hud.scanBtn.style.fontSize = "17px";
  } else if (scannable && state.phase === "playing") {
    hud.scanBtn.disabled = false;
    hud.scanBtn.style.fontSize = scannable.name.length > 11 ? "16px" : "";
    hud.scanBtn.textContent = "◉ SCAN " + scannable.name.toUpperCase() + " [SPACE]";
  } else {
    hud.scanBtn.disabled = true;
    hud.scanBtn.style.fontSize = "";
    hud.scanBtn.textContent = "◉ SCAN [SPACE]";
  }
}

function updateDiscoveryCard(hud, state) {
  const card = state.discoveryCard;
  if (!card || state.time >= card.until) {
    hud.card.classList.add("hidden");
    hud.lastCardSite = null;
    return;
  }
  if (hud.lastCardSite !== card.site.id) {
    hud.lastCardSite = card.site.id;
    hud.card.innerHTML =
      '<div class="card-kicker">✦ DISCOVERY CHARTED</div>' +
      '<div class="card-name">' + card.site.icon + " " + card.site.name + "</div>" +
      '<div class="card-finding">' + card.site.finding + "</div>" +
      '<div class="card-rewards">' + rewardSummary(card.site.rewards) +
      " · +" + card.site.points + " pts</div>";
  }
  hud.card.classList.remove("hidden");
}

export function showBanner(state, text, seconds) {
  state.banner = { text, until: state.time + (seconds || 2.6) };
}

export function showReadyOverlay(hud) {
  hud.overlay.innerHTML =
    '<div class="overlay-box">' +
    "<h2>EMBERCHART</h2>" +
    '<div class="overlay-sub">LAST SURVEY OF VEYRA HOLLOW</div>' +
    "<p>The star is collapsing. You have <b>4 minutes</b> and one tank of fuel " +
    "to chart and salvage as much of Veyra Hollow as the Moth-9 can reach. " +
    "Far sites pay more — if the burn doesn't strand you.</p>" +
    '<p class="overlay-keys"><b>WASD</b> thrust · <b>Click</b> lock target · ' +
    "<b>Enter</b> autopilot burn · <b>Space</b> scan in range<br>" +
    "<b>H</b> help · <b>P</b> pause · <b>M</b> mute · <b>R</b> restart</p>" +
    "<p><b>Press any key or click to cast off</b></p>" +
    "</div>";
  hud.overlay.classList.remove("hidden");
}

export function showHelpOverlay(hud) {
  hud.overlay.innerHTML =
    '<div class="overlay-box">' +
    "<h2>SURVEY MANUAL</h2>" +
    '<div class="overlay-sub">HOW TO FLY THE MOTH-9</div>' +
    "<p>Every site shows its burn cost before you commit. Red means your " +
    "tank can't pay — find fuel first. Drifting is free; only thrust burns. " +
    "Gravity from the ember star and big worlds bends your route.</p>" +
    "<p>Scan inside a site's ring to chart it. Leads reveal hidden sites. " +
    "Hazard sites singe the hull. Charted sites can't be scanned twice.</p>" +
    '<p class="overlay-keys"><b>WASD / arrows</b> thrust · <b>Click</b> lock, ' +
    "click again or <b>Enter</b> to autopilot · <b>Space</b> scan<br>" +
    "<b>P / Esc</b> pause · <b>M</b> mute · <b>R</b> restart</p>" +
    "<p><b>Press H or Esc to return to the chart</b></p>" +
    "</div>";
  hud.overlay.classList.remove("hidden");
}

export function showPauseOverlay(hud) {
  hud.overlay.innerHTML =
    '<div class="overlay-box">' +
    "<h2>PAUSED</h2>" +
    '<div class="overlay-sub">THE COLLAPSE WAITS FOR NO ONE — EXCEPT NOW</div>' +
    "<p><b>Press P or Esc to resume</b></p>" +
    "</div>";
  hud.overlay.classList.remove("hidden");
}

export function showEndOverlay(hud, state) {
  const reasonText = {
    collapse: "The collapse front swallowed the chart.",
    hull: "The Moth-9 broke apart in the ember light.",
    complete: "Every site charted. The Hollow is yours.",
  }[state.endReason] || "The survey ends.";
  hud.overlay.innerHTML =
    '<div class="overlay-box">' +
    "<h2>SURVEY COMPLETE</h2>" +
    '<div class="overlay-sub">' + reasonText + "</div>" +
    '<div class="overlay-score">' + state.score + "</div>" +
    '<div class="overlay-title">✦ ' + captainTitle(state.score) + "</div>" +
    "<p>" + state.discoveries + " discoveries charted · " +
    state.resources.alloy + " alloy · " + state.resources.volatiles +
    " volatiles · " + state.resources.data + " data</p>" +
    "<p><b>Press R to survey again</b></p>" +
    "</div>";
  hud.overlay.classList.remove("hidden");
}

export function hideOverlay(hud) {
  hud.overlay.classList.add("hidden");
}
