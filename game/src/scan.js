// scan.js — the 1.6 second survey sweep and its resolving readout.

import { siteById, inScanRange } from "./state.js";

export const SCAN_SECONDS = 1.6;
const GLYPHS = "ABCDEFGHJKMNPQRSTUVWXYZ0123456789#%&@$?";

export function startScan(state, site) {
  if (!site || site.status !== "unscanned" || state.scanning) return false;
  if (!inScanRange(state, site)) return false;
  site.status = "scanning";
  state.scanning = { siteId: site.id, progress: 0, lastPing: 0 };
  state.autopilot = false;
  return true;
}

// Advances the sweep; returns the finished site, or null.
export function updateScan(state, dt, events) {
  if (!state.scanning) return null;
  const site = siteById(state, state.scanning.siteId);
  if (!site) {
    state.scanning = null;
    return null;
  }
  if (!inScanRange(state, site)) {
    site.status = "unscanned";
    state.scanning = null;
    events.push("scan-lost:" + site.name);
    return null;
  }
  state.scanning.progress += dt / SCAN_SECONDS;
  const pingStep = Math.floor(state.scanning.progress * 6);
  if (pingStep > state.scanning.lastPing) {
    state.scanning.lastPing = pingStep;
    events.push("scan-ping:" + state.scanning.progress.toFixed(2));
  }
  if (state.scanning.progress >= 1) {
    state.scanning = null;
    site.status = "charted";
    return site;
  }
  return null;
}

// Readout text that resolves from glyph noise into the finding.
export function resolvingReadout(site, progress) {
  const text = site.finding.toUpperCase();
  const revealed = Math.floor(text.length * Math.min(1, progress * 1.15));
  let output = "";
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (i < revealed || char === " " || char === "." || char === ",") {
      output += char;
    } else {
      const seed = Math.floor(progress * 24) * 31 + i * 17;
      output += GLYPHS[seed % GLYPHS.length];
    }
  }
  return output;
}
