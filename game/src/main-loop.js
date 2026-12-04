// main-loop.js — boot, fixed-step simulation, event wiring.
// EMBERCHART: Last Survey — chart Veyra Hollow before it collapses.

import { WORLD } from "./world-data.js";
import {
  createState, siteById, fuelCostTo, inScanRange, nearestScannable,
} from "./state.js";
import { updateShip } from "./ship-physics.js";
import { startScan, updateScan } from "./scan.js";
import { applyDiscovery } from "./discovery-log.js";
import {
  collectHud, updateHud, showBanner, showReadyOverlay,
  showHelpOverlay, showPauseOverlay, showEndOverlay, hideOverlay,
} from "./hud.js";
import { drawMap } from "./render-map.js";
import { buildStarfield, updateParticles } from "./render-effects.js";
import { createInput, siteAtPoint } from "./input.js";
import {
  initAudio, setMuted, playClick, playLock, playScanPing,
  playDiscovery, playAlarm, playThud, setThrustSound,
} from "./audio.js";
import { applyStagingScene } from "./staging-scenes.js";

const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");
const hud = collectHud();
const sky = buildStarfield();
let state = createState();

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(320, Math.round(rect.width * scale));
  canvas.height = Math.max(240, Math.round(rect.height * scale));
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function restart() {
  const muted = state.muted;
  state = createState();
  state.muted = muted;
  state.phase = "playing";
  hud.lastLogLength = -1;
  hud.lastCardSite = null;
  hideOverlay(hud);
  showBanner(state, "✦ SURVEY BEGUN — 4:00 TO COLLAPSE", 2.4);
}

function endRun(reason) {
  if (state.phase === "ended") return;
  state.phase = "ended";
  state.endReason = reason;
  state.autopilot = false;
  setThrustSound(false);
  showEndOverlay(hud, state);
}

function tryAutopilot() {
  const target = siteById(state, state.targetId);
  if (!target || state.phase !== "playing") return;
  if (state.autopilot) {
    state.autopilot = false;
    playClick();
    return;
  }
  if (target.status === "charted") {
    showBanner(state, "✓ " + target.name.toUpperCase() + " ALREADY CHARTED");
    return;
  }
  if (inScanRange(state, target)) {
    showBanner(state, "◉ IN RANGE — PRESS SPACE TO SCAN");
    return;
  }
  if (fuelCostTo(state, target) > state.fuel) {
    showBanner(state, "⚠ NOT ENOUGH FUEL FOR " + target.name.toUpperCase());
    playAlarm();
    return;
  }
  state.autopilot = true;
  playLock();
  showBanner(state, "➤ BURNING TO " + target.name.toUpperCase(), 1.8);
}

function tryScan() {
  if (state.phase !== "playing" || state.scanning) return;
  const site = nearestScannable(state);
  if (!site) {
    showBanner(state, "◉ NO SITE IN SCAN RANGE", 1.6);
    return;
  }
  state.targetId = site.id;
  if (startScan(state, site)) playScanPing(0);
}

function handleKey(code) {
  initAudio();
  if (state.frozen) {
    state.frozen = false;
    return;
  }
  if (code === "KeyR") { restart(); return; }
  if (code === "KeyM") {
    state.muted = !state.muted;
    setMuted(state.muted);
    showBanner(state, state.muted ? "SOUND OFF" : "SOUND ON", 1.4);
    return;
  }
  if (state.phase === "ready") {
    state.phase = "playing";
    hideOverlay(hud);
    showBanner(state, "✦ SURVEY BEGUN — 4:00 TO COLLAPSE", 2.4);
    return;
  }
  if (code === "KeyH") {
    if (state.phase === "help") { state.phase = "playing"; hideOverlay(hud); }
    else if (state.phase === "playing") { state.phase = "help"; showHelpOverlay(hud); }
    return;
  }
  if (code === "KeyP" || code === "Escape") {
    if (state.phase === "playing") { state.phase = "paused"; showPauseOverlay(hud); }
    else if (state.phase === "paused" || state.phase === "help") {
      state.phase = "playing";
      hideOverlay(hud);
    }
    return;
  }
  if (state.phase !== "playing") return;
  if (code === "Space") tryScan();
  if (code === "Enter") tryAutopilot();
}

function handleChartClick(x, y) {
  initAudio();
  if (state.frozen) {
    state.frozen = false;
    return;
  }
  if (state.phase === "ready") {
    state.phase = "playing";
    hideOverlay(hud);
    showBanner(state, "✦ SURVEY BEGUN — 4:00 TO COLLAPSE", 2.4);
    return;
  }
  if (state.phase !== "playing") return;
  const site = siteAtPoint(state, x, y);
  if (!site) return;
  if (state.targetId === site.id) {
    tryAutopilot();
  } else {
    state.targetId = site.id;
    playLock();
  }
}

const input = createInput(canvas, { onKey: handleKey, onChartClick: handleChartClick });
hud.scanBtn.addEventListener("click", () => { initAudio(); tryScan(); });
hud.autopilotBtn.addEventListener("click", () => { initAudio(); tryAutopilot(); });

function handleEvents(events) {
  for (const event of events) {
    if (event === "arrived") {
      const target = siteById(state, state.targetId);
      showBanner(state, "◉ ARRIVED — " + (target ? target.name.toUpperCase() : "") + " IN RANGE");
      playLock();
    } else if (event === "autopilot-off") {
      showBanner(state, "✋ MANUAL CONTROL", 1.4);
    } else if (event === "fuel-empty") {
      showBanner(state, "⚠ FUEL EMPTY — DRIFTING", 3);
      playAlarm();
    } else if (event.startsWith("scan-ping:")) {
      playScanPing(parseFloat(event.slice(10)));
    } else if (event.startsWith("scan-lost:")) {
      showBanner(state, "◉ SCAN LOST — STAY IN RANGE", 2);
    } else if (event.startsWith("hazard-warning:")) {
      showBanner(state, "⚠ " + event.slice(15), 2.2);
      playAlarm();
    } else if (event.startsWith("damaged:")) {
      showBanner(state, "⚠ " + event.slice(8).toUpperCase(), 2.4);
      playThud();
      playAlarm();
    }
  }
}

function stepSimulation(dt) {
  state.time += dt;
  state.timer -= dt;
  state.alarmCooldown = Math.max(0, state.alarmCooldown - dt);
  state.hurtFlash = Math.max(0, state.hurtFlash - dt * 1.6);
  for (const site of state.sites) {
    site.pulse = Math.max(0, site.pulse - dt);
  }

  const events = [];
  updateShip(state, dt, input, events);
  const finished = updateScan(state, dt, events);
  if (finished) {
    const revealed = applyDiscovery(state, finished);
    playDiscovery();
    if (revealed) {
      showBanner(state, "➤ LEAD: " + revealed.name.toUpperCase() + " ON THE CHART", 3.2);
    }
    const remaining = state.sites.some(
      (site) => site.status === "unscanned" || site.status === "scanning"
    );
    if (!remaining) endRun("complete");
  }
  updateParticles(state, dt);
  handleEvents(events);
  setThrustSound(state.ship.thrusting && state.phase === "playing");

  if (state.timer <= 0) endRun("collapse");
  if (state.hull <= 0) endRun("hull");
}

let lastTimestamp = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(timestamp) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;

  if (state.phase === "playing" && !state.frozen) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      stepSimulation(STEP);
      accumulator -= STEP;
      if (state.phase !== "playing") { accumulator = 0; break; }
    }
  } else if (!state.frozen) {
    state.time += elapsed * 0.25; // gentle twinkle behind overlays
  }

  ctx.setTransform(canvas.width / WORLD.width, 0, 0, canvas.height / WORLD.height, 0, 0);
  drawMap(ctx, state, sky);
  updateHud(hud, state);
}

// Boot: staging scene if requested, otherwise the ready overlay.
const sceneName = new URLSearchParams(window.location.search).get("scene");
if (sceneName && applyStagingScene(state, sceneName)) {
  hideOverlay(hud);
} else {
  showReadyOverlay(hud);
}
requestAnimationFrame(frame);
