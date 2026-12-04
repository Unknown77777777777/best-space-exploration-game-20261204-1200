// render-map.js — the chart itself: ember star, collapse ring,
// orbit lines, every site's portrait, labels, route, scan sweep.

import { WORLD } from "./world-data.js";
import { fuelCostTo, scanRadius, siteById } from "./state.js";
import { predictedRoute } from "./ship-physics.js";
import { drawBackdrop, drawParticles, drawHurtVignette } from "./render-effects.js";
import { drawShip } from "./render-ship.js";

export function drawMap(ctx, state, sky) {
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);
  drawBackdrop(ctx, sky, state.time);
  drawOrbits(ctx);
  drawCollapseRing(ctx, state);
  drawEmberStar(ctx, state);
  drawRoute(ctx, state);
  for (const site of state.sites) {
    if (site.revealed) drawSite(ctx, state, site);
  }
  drawParticles(ctx, state);
  drawShip(ctx, state);
  drawSiteLabels(ctx, state);
  drawHurtVignette(ctx, state);
}

function drawOrbits(ctx) {
  ctx.strokeStyle = "rgba(120, 145, 210, 0.16)";
  ctx.lineWidth = 1;
  for (const radius of [120, 195, 275, 355, 425]) {
    ctx.beginPath();
    ctx.arc(WORLD.starX, WORLD.starY, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The ring of collapse shrinks toward the star as the timer dies.
function drawCollapseRing(ctx, state) {
  const fraction = Math.max(0, state.timer / WORLD.collapseSeconds);
  const radius = 64 + fraction * 330;
  ctx.save();
  ctx.strokeStyle = state.timer < 30 ? "rgba(255, 82, 82, 0.85)" : "rgba(255, 150, 60, 0.55)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -state.time * 14;
  ctx.beginPath();
  ctx.arc(WORLD.starX, WORLD.starY, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = "800 11px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = state.timer < 30 ? "#ff8a8a" : "rgba(255, 185, 120, 0.9)";
  ctx.fillText("COLLAPSE FRONT", WORLD.starX, WORLD.starY - radius - 7);
  ctx.restore();
}

function drawEmberStar(ctx, state) {
  const { starX: x, starY: y, starRadius: r } = WORLD;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.4);
  glow.addColorStop(0, "rgba(255, 170, 70, 0.5)");
  glow.addColorStop(0.45, "rgba(255, 110, 40, 0.18)");
  glow.addColorStop(1, "rgba(255, 90, 30, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);

  // Corona spikes, slowly turning.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(state.time * 0.05);
  ctx.fillStyle = "rgba(255, 140, 50, 0.5)";
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const length = r * (1.45 + 0.22 * Math.sin(state.time * 2.1 + i * 1.7));
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle - 0.09) * r * 0.92, Math.sin(angle - 0.09) * r * 0.92);
    ctx.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
    ctx.lineTo(Math.cos(angle + 0.09) * r * 0.92, Math.sin(angle + 0.09) * r * 0.92);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  body.addColorStop(0, "#fff3cf");
  body.addColorStop(0.45, "#ffc46b");
  body.addColorStop(0.8, "#ff8c42");
  body.addColorStop(1, "#e85d26");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Cooling ember crust patches.
  ctx.fillStyle = "rgba(120, 40, 18, 0.55)";
  for (const patch of [[-12, 6, 8], [10, -12, 6.5], [14, 12, 5], [-4, -18, 5]]) {
    ctx.beginPath();
    ctx.ellipse(x + patch[0], y + patch[1], patch[2], patch[2] * 0.62, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRoute(ctx, state) {
  const points = predictedRoute(state);
  if (points.length < 2) return;
  const target = siteById(state, state.targetId);
  ctx.save();
  ctx.strokeStyle = target ? "rgba(87, 230, 201, 0.9)" : "rgba(160, 180, 230, 0.5)";
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 7]);
  ctx.lineDashOffset = -state.time * 26;
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  for (const point of points) ctx.lineTo(point.x, point.y);
  ctx.stroke();
  ctx.setLineDash([]);
  if (target) {
    ctx.strokeStyle = "rgba(87, 230, 201, 0.95)";
    ctx.lineWidth = 2;
    const pulse = scanRadius(target) + Math.sin(state.time * 3.2) * 3;
    ctx.beginPath();
    ctx.arc(target.x, target.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
    // Corner brackets on the locked target.
    const b = target.radius + 13;
    ctx.lineWidth = 2.6;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(target.x + sx * b, target.y + sy * b - sy * 11);
      ctx.lineTo(target.x + sx * b, target.y + sy * b);
      ctx.lineTo(target.x + sx * b - sx * 11, target.y + sy * b);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSite(ctx, state, site) {
  const { x, y, radius: r } = site;

  if (site.hazard && site.status !== "charted") {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 107, 107, 0.4)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(x, y, scanRadius(site) * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (site.pulse > 0) {
    const wave = (3 - site.pulse) / 3;
    ctx.strokeStyle = "rgba(255, 209, 102, " + (0.9 * (1 - wave)) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + wave * 56, 0, Math.PI * 2);
    ctx.stroke();
  }

  const painters = {
    dock: paintDock, rocky: paintRocky, ice: paintIce, ruin: paintRuin,
    gas: paintGasGiant, lava: paintLava, comet: paintComet,
    vault: paintVault, ocean: paintOcean, crown: paintCrown, cache: paintCache,
  };
  (painters[site.kind] || paintRocky)(ctx, state, site);

  if (site.status === "charted") {
    ctx.strokeStyle = "rgba(87, 230, 201, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#57e6c9";
    ctx.font = "900 15px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✓", x + r + 4, y - r - 2);
  }

  if (state.scanning && state.scanning.siteId === site.id) {
    drawScanSweep(ctx, state, site);
  }
}

function drawScanSweep(ctx, state, site) {
  const progress = state.scanning.progress;
  const sweepRadius = scanRadius(site);
  const angle = -Math.PI / 2 + progress * Math.PI * 4;
  ctx.save();
  // Filled progress arc.
  ctx.strokeStyle = "rgba(87, 230, 201, 0.95)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(site.x, site.y, sweepRadius, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(87, 230, 201, 0.28)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(site.x, site.y, sweepRadius, 0, Math.PI * 2);
  ctx.stroke();
  // Rotating sweep wedge.
  const wedge = ctx.createRadialGradient(site.x, site.y, 0, site.x, site.y, sweepRadius);
  wedge.addColorStop(0, "rgba(87, 230, 201, 0)");
  wedge.addColorStop(1, "rgba(87, 230, 201, 0.4)");
  ctx.fillStyle = wedge;
  ctx.beginPath();
  ctx.moveTo(site.x, site.y);
  ctx.arc(site.x, site.y, sweepRadius, angle - 0.55, angle);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#a9fff0";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(site.x, site.y);
  ctx.lineTo(site.x + Math.cos(angle) * sweepRadius, site.y + Math.sin(angle) * sweepRadius);
  ctx.stroke();
  ctx.restore();
}

function sphere(ctx, x, y, r, light, mid, dark) {
  const gradient = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.12, x, y, r);
  gradient.addColorStop(0, light);
  gradient.addColorStop(0.55, mid);
  gradient.addColorStop(1, dark);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(6, 8, 20, 0.55)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function paintDock(ctx, state, site) {
  const { x, y } = site;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#9fb2dd";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
    ctx.lineTo(Math.cos(angle) * 27, Math.sin(angle) * 27);
    ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(Math.cos(angle) * 27 - 4, Math.sin(angle) * 27 - 4, 8, 8);
  }
  sphere(ctx, 0, 0, 10, "#ffffff", "#c8d4f2", "#5a6b99");
  const blink = Math.sin(state.time * 4) > 0;
  ctx.fillStyle = blink ? "#3ddc84" : "#14532d";
  ctx.beginPath();
  ctx.arc(0, -19, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintRocky(ctx, state, site) {
  sphere(ctx, site.x, site.y, site.radius, "#e8b98a", "#a96f42", "#4d2f1a");
  ctx.fillStyle = "rgba(60, 34, 16, 0.6)";
  for (const crater of [[-8, -5, 5], [7, 4, 6.5], [2, -11, 3.6], [-3, 10, 4.2]]) {
    ctx.beginPath();
    ctx.arc(site.x + crater[0], site.y + crater[1], crater[2], 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(255, 205, 130, 0.8)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(site.x - 14, site.y + 8);
  ctx.lineTo(site.x - 2, site.y + 1);
  ctx.lineTo(site.x + 10, site.y + 6);
  ctx.stroke();
}

function paintIce(ctx, state, site) {
  sphere(ctx, site.x, site.y, site.radius, "#ffffff", "#bfe6ff", "#5b8fc4");
  ctx.strokeStyle = "rgba(70, 140, 200, 0.75)";
  ctx.lineWidth = 1.6;
  for (const crack of [[-12, -4, -2, 2], [-2, 2, 8, -3], [8, -3, 13, 5], [-6, 9, 4, 12]]) {
    ctx.beginPath();
    ctx.moveTo(site.x + crack[0], site.y + crack[1]);
    ctx.lineTo(site.x + crack[2], site.y + crack[3]);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.beginPath();
  ctx.ellipse(site.x - 6, site.y - 8, 6, 3.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function paintRuin(ctx, state, site) {
  const { x, y } = site;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  // Broken ark hull: two arcs with a gap, ribs inside.
  ctx.strokeStyle = "#b9a8e8";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0.5, 3.6);
  ctx.stroke();
  ctx.strokeStyle = "#7d6bb0";
  ctx.beginPath();
  ctx.arc(0, 0, 18, 4.1, 5.7);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "rgba(200, 180, 255, 0.8)";
  for (let i = 0; i < 5; i++) {
    const angle = 0.8 + i * 0.62;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 7, Math.sin(angle) * 7);
    ctx.lineTo(Math.cos(angle) * 18, Math.sin(angle) * 18);
    ctx.stroke();
  }
  ctx.restore();
  // Drifting debris + a still-blinking beacon.
  ctx.fillStyle = "#8d7fc0";
  for (const debris of [[-26, 12, 3], [24, -14, 2.6], [28, 10, 2], [-20, -18, 2.2]]) {
    ctx.fillRect(x + debris[0], y + debris[1], debris[2] * 2, debris[2] * 1.4);
  }
  if (Math.sin(state.time * 3) > 0.2) {
    ctx.fillStyle = "#c792ff";
    ctx.beginPath();
    ctx.arc(x, y, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintGasGiant(ctx, state, site) {
  const { x, y, radius: r } = site;
  // Ring behind the planet.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  ctx.strokeStyle = "rgba(255, 196, 130, 0.55)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.72, r * 0.42, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  sphere(ctx, x, y, r, "#ffd9ae", "#d98a4e", "#6e3c1e");
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  const bands = ["rgba(255, 230, 195, 0.55)", "rgba(160, 85, 40, 0.5)",
    "rgba(255, 205, 155, 0.5)", "rgba(140, 70, 34, 0.45)"];
  bands.forEach((color, index) => {
    ctx.fillStyle = color;
    const bandY = y - r + (index + 0.5) * (r * 2 / 5);
    ctx.beginPath();
    ctx.ellipse(x, bandY, r * 1.05, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  // Great copper storm.
  ctx.fillStyle = "rgba(255, 110, 60, 0.85)";
  ctx.beginPath();
  ctx.ellipse(x + r * 0.34, y + r * 0.3, r * 0.3, r * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Ring in front.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  ctx.strokeStyle = "rgba(255, 214, 160, 0.9)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.72, r * 0.42, 0, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 240, 210, 0.65)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.95, r * 0.5, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

function paintLava(ctx, state, site) {
  sphere(ctx, site.x, site.y, site.radius, "#8a4a3a", "#4a2320", "#170b0c");
  ctx.strokeStyle = "#ff7a33";
  ctx.lineWidth = 2.2;
  ctx.shadowColor = "rgba(255, 110, 40, 0.9)";
  ctx.shadowBlur = 7;
  const cracks = [
    [[-16, 4], [-6, -2], [3, 3], [13, -4]],
    [[-8, -13], [-2, -4], [-6, 7]],
    [[6, 12], [10, 3], [16, 6]],
  ];
  for (const crack of cracks) {
    ctx.beginPath();
    crack.forEach(([dx, dy], index) => {
      if (index === 0) ctx.moveTo(site.x + dx, site.y + dy);
      else ctx.lineTo(site.x + dx, site.y + dy);
    });
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(site.x + 3, site.y + 3, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function paintComet(ctx, state, site) {
  const { x, y } = site;
  // Tail streams away from the ember star.
  const away = Math.atan2(y - WORLD.starY, x - WORLD.starX);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(away);
  for (let i = 0; i < 26; i++) {
    const along = 12 + i * 4.6;
    const spread = Math.sin(i * 2.4 + state.time * 2) * (2 + i * 0.55);
    ctx.globalAlpha = 0.75 * (1 - i / 26);
    ctx.fillStyle = i % 3 === 0 ? "#ffffff" : "#a8e6ff";
    ctx.beginPath();
    ctx.arc(along, spread, 3.4 * (1 - i / 34), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  sphere(ctx, x, y, site.radius, "#ffffff", "#cfeeff", "#6fa8cc");
  ctx.fillStyle = "rgba(90, 150, 200, 0.55)";
  ctx.beginPath();
  ctx.arc(x - 4, y + 3, 4.4, 0, Math.PI * 2);
  ctx.arc(x + 6, y - 5, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function paintVault(ctx, state, site) {
  sphere(ctx, site.x, site.y, site.radius, "#fff6da", "#d9c48f", "#77683f");
  // Salt crystals.
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  for (const crystal of [[-12, 6, 7], [11, 9, 6], [13, -8, 5]]) {
    ctx.beginPath();
    ctx.moveTo(site.x + crystal[0], site.y + crystal[1] - crystal[2]);
    ctx.lineTo(site.x + crystal[0] + crystal[2] * 0.55, site.y + crystal[1] + crystal[2] * 0.6);
    ctx.lineTo(site.x + crystal[0] - crystal[2] * 0.55, site.y + crystal[1] + crystal[2] * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  // The vault door itself.
  ctx.strokeStyle = "#8a6d2f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(site.x, site.y - 2, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#c9a227";
  ctx.beginPath();
  ctx.arc(site.x, site.y - 2, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function paintOcean(ctx, state, site) {
  sphere(ctx, site.x, site.y, site.radius, "#bfe9ff", "#2e7fd9", "#0d2f5c");
  ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
  ctx.lineWidth = 2.2;
  for (const swirl of [[-8, -7, 9], [9, 5, 11], [-4, 12, 7]]) {
    ctx.beginPath();
    ctx.arc(site.x + swirl[0], site.y + swirl[1], swirl[2], 0.4, 4.4);
    ctx.stroke();
  }
  // Glass shell glint.
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.ellipse(site.x - 10, site.y - 12, 7, 3.6, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

function paintCrown(ctx, state, site) {
  const { x, y, radius: r } = site;
  const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6);
  glow.addColorStop(0, "rgba(255, 130, 50, 0.42)");
  glow.addColorStop(1, "rgba(255, 130, 50, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  sphere(ctx, x, y, r, "#6e4a3a", "#33201c", "#120a0a");
  // Ember crown spikes around the rim.
  ctx.fillStyle = "#ff8c42";
  ctx.shadowColor = "rgba(255, 130, 50, 0.95)";
  ctx.shadowBlur = 9;
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + 0.35;
    const baseX = x + Math.cos(angle) * r * 0.94;
    const baseY = y + Math.sin(angle) * r * 0.94;
    const tipX = x + Math.cos(angle) * r * 1.42;
    const tipY = y + Math.sin(angle) * r * 1.42;
    const sideX = Math.cos(angle + Math.PI / 2) * 4.4;
    const sideY = Math.sin(angle + Math.PI / 2) * 4.4;
    ctx.beginPath();
    ctx.moveTo(baseX + sideX, baseY + sideY);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(baseX - sideX, baseY - sideY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function paintCache(ctx, state, site) {
  const { x, y } = site;
  ctx.save();
  ctx.translate(x, y);
  // Cluster of fuel canisters lashed together.
  const tanks = [[-10, 2, "#3ddc84"], [0, -5, "#ffd166"], [10, 3, "#3ddc84"]];
  for (const [dx, dy, color] of tanks) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(dx - 6, dy - 11, 12, 22, 5);
    ctx.fill();
    ctx.fillStyle = "rgba(8, 20, 14, 0.75)";
    ctx.fillRect(dx - 6, dy - 2, 12, 4);
  }
  ctx.strokeStyle = "#c8d4f2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, 8);
  ctx.lineTo(16, 8);
  ctx.stroke();
  if (Math.sin(state.time * 5) > 0) {
    ctx.fillStyle = "#3ddc84";
    ctx.beginPath();
    ctx.arc(0, -18, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Name + burn cost under every site; red when the tank can't pay.
function drawSiteLabels(ctx, state) {
  ctx.textAlign = "center";
  for (const site of state.sites) {
    if (!site.revealed) continue;
    const labelY = site.y + site.radius + 19;
    const flipped = labelY > WORLD.height - 34;
    const nameY = flipped ? site.y - site.radius - 24 : labelY;
    const costY = flipped ? nameY + 15 : nameY + 15;
    const clampedX = Math.max(74, Math.min(WORLD.width - 74, site.x));

    ctx.font = "800 14.5px 'Segoe UI', system-ui, sans-serif";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(4, 6, 16, 0.85)";
    ctx.strokeText(site.name, clampedX, nameY);
    ctx.fillStyle = site.status === "charted" ? "#9fe8d8" : "#f2f5ff";
    ctx.fillText(site.name, clampedX, nameY);

    ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
    let costText;
    let costColor;
    if (site.status === "charted") {
      costText = "✓ CHARTED";
      costColor = "#57e6c9";
    } else if (site.status === "scanning") {
      costText = "SCANNING…";
      costColor = "#a9fff0";
    } else {
      const cost = fuelCostTo(state, site);
      const hazardMark = site.hazard ? " ⚠" : "";
      costText = cost + " FUEL" + hazardMark;
      costColor = cost > state.fuel ? "#ff6b6b" : "#ffd166";
    }
    ctx.strokeText(costText, clampedX, costY);
    ctx.fillStyle = costColor;
    ctx.fillText(costText, clampedX, costY);
  }
}
