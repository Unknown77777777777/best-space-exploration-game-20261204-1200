// input.js — keyboard thrust vector and chart clicks.

import { WORLD } from "./world-data.js";

const KEY_VECTORS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas, handlers) {
  const held = new Set();
  const input = { x: 0, y: 0 };

  function refreshVector() {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const vector = KEY_VECTORS[code];
      if (vector) { x += vector[0]; y += vector[1]; }
    }
    const length = Math.hypot(x, y);
    input.x = length > 0 ? x / length : 0;
    input.y = length > 0 ? y / length : 0;
  }

  window.addEventListener("keydown", (event) => {
    if (KEY_VECTORS[event.code] || event.code === "Space") event.preventDefault();
    if (event.repeat) return;
    if (KEY_VECTORS[event.code]) {
      held.add(event.code);
      refreshVector();
    }
    handlers.onKey(event.code);
  });

  window.addEventListener("keyup", (event) => {
    held.delete(event.code);
    refreshVector();
  });

  window.addEventListener("blur", () => {
    held.clear();
    refreshVector();
  });

  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const worldX = ((event.clientX - rect.left) / rect.width) * WORLD.width;
    const worldY = ((event.clientY - rect.top) / rect.height) * WORLD.height;
    handlers.onChartClick(worldX, worldY);
  });

  return input;
}

// Nearest revealed site to a chart click, generous with the radius.
export function siteAtPoint(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const site of state.sites) {
    if (!site.revealed) continue;
    const dist = Math.hypot(site.x - x, site.y - y);
    if (dist < site.radius + 26 && dist < bestDist) {
      best = site;
      bestDist = dist;
    }
  }
  return best;
}
