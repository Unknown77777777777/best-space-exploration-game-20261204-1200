// render-ship.js — the survey tug Moth-9.
// Asymmetric silhouette: fat engine block astern, thin sensor boom
// and round dish forward, one cargo pod bigger than the other.

export function drawShip(ctx, state) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);

  if (ship.thrusting) drawPlume(ctx, state.time);

  // Sensor boom reaching ahead of the hull.
  ctx.strokeStyle = "#c8d4f2";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(30, -3);
  ctx.stroke();
  // Round sensor dish on the boom tip.
  ctx.fillStyle = "#e8eefc";
  ctx.beginPath();
  ctx.arc(31, -4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#57e6c9";
  ctx.beginPath();
  ctx.arc(31, -4, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Big cargo pod (starboard) and small pod (port): deliberately uneven.
  ctx.fillStyle = "#8a5a33";
  roundRect(ctx, -12, 7, 24, 9, 4);
  ctx.fill();
  ctx.fillStyle = "#6e7fa8";
  roundRect(ctx, -8, -14, 15, 7, 3);
  ctx.fill();

  // Main hull spine.
  const hullGradient = ctx.createLinearGradient(0, -11, 0, 11);
  hullGradient.addColorStop(0, "#f2f5ff");
  hullGradient.addColorStop(0.55, "#b9c7ea");
  hullGradient.addColorStop(1, "#7d8fb8");
  ctx.fillStyle = hullGradient;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(8, -9);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(20, 28, 60, 0.65)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Fat engine block astern.
  ctx.fillStyle = "#3c4a78";
  roundRect(ctx, -24, -10, 13, 20, 4);
  ctx.fill();
  ctx.fillStyle = "#ffb347";
  ctx.fillRect(-24, -10, 3.5, 20);
  ctx.fillStyle = "#141c3c";
  ctx.beginPath();
  ctx.ellipse(-24, 0, 3.2, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cockpit glass.
  ctx.fillStyle = "#123a4d";
  ctx.beginPath();
  ctx.ellipse(9, 0, 6.5, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(168, 230, 255, 0.85)";
  ctx.beginPath();
  ctx.ellipse(11, -1.4, 2.8, 1.7, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Survey stripe.
  ctx.fillStyle = "#ff8c42";
  ctx.fillRect(-8, -2.2, 15, 4.4);

  // Navigation lights, blinking out of phase.
  const blink = Math.sin(state.time * 5) > 0;
  ctx.fillStyle = blink ? "#ff5252" : "#7a1f1f";
  ctx.beginPath();
  ctx.arc(-4, -13.5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? "#1f7a4d" : "#3ddc84";
  ctx.beginPath();
  ctx.arc(2, 14.5, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Name tag under the tug.
  ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(238, 242, 255, 0.85)";
  ctx.fillText("MOTH-9", ship.x, ship.y + 30);
}

function drawPlume(ctx, time) {
  const flicker = 0.82 + Math.random() * 0.36;
  const length = 60 * flicker;
  const gradient = ctx.createLinearGradient(-24, 0, -24 - length, 0);
  gradient.addColorStop(0, "rgba(255, 240, 190, 0.95)");
  gradient.addColorStop(0.35, "rgba(255, 170, 60, 0.85)");
  gradient.addColorStop(1, "rgba(255, 90, 30, 0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(-24, -6.5);
  ctx.quadraticCurveTo(-24 - length * 0.55, -3.4, -24 - length, Math.sin(time * 31) * 2.2);
  ctx.quadraticCurveTo(-24 - length * 0.55, 3.4, -24, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 235, 0.9)";
  ctx.beginPath();
  ctx.ellipse(-27, 0, 5.5 * flicker, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
