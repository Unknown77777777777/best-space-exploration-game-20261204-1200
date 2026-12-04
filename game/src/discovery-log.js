// discovery-log.js — applying scan rewards and the log panel.

import { siteById } from "./state.js";

const RESOURCE_VALUE = { alloy: 3, volatiles: 3, data: 5 };

export function rewardSummary(rewards) {
  const parts = [];
  if (rewards.alloy) parts.push("+" + rewards.alloy + " alloy");
  if (rewards.volatiles) parts.push("+" + rewards.volatiles + " volatiles");
  if (rewards.data) parts.push("+" + rewards.data + " data");
  if (rewards.fuel) parts.push("+" + rewards.fuel + " fuel");
  if (rewards.hull > 0) parts.push("+" + rewards.hull + " hull");
  if (rewards.hull < 0) parts.push(rewards.hull + " hull");
  return parts.join(" · ") || "charted";
}

// Short form for log rows, so each entry stays on one detail line.
export function compactRewardSummary(rewards) {
  const parts = [];
  if (rewards.alloy) parts.push("+" + rewards.alloy + " alloy");
  if (rewards.volatiles) parts.push("+" + rewards.volatiles + " vol");
  if (rewards.data) parts.push("+" + rewards.data + " data");
  if (rewards.fuel) parts.push("+" + rewards.fuel + " fuel");
  if (rewards.hull) parts.push((rewards.hull > 0 ? "+" : "") + rewards.hull + " hull");
  return parts.join("·") || "charted";
}

// Banks a finished scan: resources, score, log entry, and any lead
// that reveals a hidden site. Returns the revealed site or null.
export function applyDiscovery(state, site) {
  const rewards = site.rewards;
  state.resources.alloy += rewards.alloy;
  state.resources.volatiles += rewards.volatiles;
  state.resources.data += rewards.data;
  state.fuel = Math.min(140, state.fuel + rewards.fuel);
  state.hull = Math.min(100, Math.max(0, state.hull + rewards.hull));
  const resourceScore =
    rewards.alloy * RESOURCE_VALUE.alloy +
    rewards.volatiles * RESOURCE_VALUE.volatiles +
    rewards.data * RESOURCE_VALUE.data;
  state.score += site.points + resourceScore;
  state.discoveries += 1;

  state.log.unshift({
    icon: site.icon,
    color: site.color,
    name: site.name,
    detail: compactRewardSummary(rewards),
    kind: rewards.hull < 0 ? "hazard" : "normal",
  });

  let revealed = null;
  if (site.leadTo) {
    revealed = siteById(state, site.leadTo);
    if (revealed && !revealed.revealed) {
      revealed.revealed = true;
      revealed.pulse = 3;
      state.log.unshift({
        icon: "➤",
        color: "#ffd166",
        name: "Lead: " + revealed.name,
        detail: "new site on the chart — fuel cache",
        kind: "lead",
      });
    } else {
      revealed = null;
    }
  }

  state.discoveryCard = { site, until: state.time + 4.2 };
  return revealed;
}

export function renderDiscoveryLog(state, listElement, countElement) {
  const total = state.sites.filter((site) => site.revealed).length;
  countElement.textContent = "— " + state.discoveries + " charted";
  listElement.innerHTML = "";
  if (state.log.length === 0) {
    const item = document.createElement("li");
    item.innerHTML = '<span class="log-icon">✧</span><span><span class="log-name">No discoveries yet</span><span class="log-detail">burn to a site, scan it</span></span>';
    listElement.appendChild(item);
    return;
  }
  for (const entry of state.log.slice(0, 7)) {
    const item = document.createElement("li");
    item.className = entry.kind;
    item.style.borderLeftColor = entry.color;
    const icon = document.createElement("span");
    icon.className = "log-icon";
    icon.textContent = entry.icon;
    icon.style.color = entry.color;
    const body = document.createElement("span");
    const name = document.createElement("span");
    name.className = "log-name";
    name.textContent = entry.name;
    const detail = document.createElement("span");
    detail.className = "log-detail";
    detail.textContent = entry.detail;
    body.append(name, detail);
    item.append(icon, body);
    listElement.appendChild(item);
  }
  void total;
}
