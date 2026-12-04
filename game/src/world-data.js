// world-data.js — the fixed chart of Veyra Hollow.
// The layout never changes between runs and every scan result is
// deterministic: the skill is route planning, not luck.

export const WORLD = {
  width: 860,
  height: 680,
  starX: 430,
  starY: 338,
  starRadius: 34,
  startFuel: 80,
  startHull: 100,
  collapseSeconds: 240,
  // Fuel burned by an autopilot plan, per chart unit travelled.
  // The estimate shown before committing uses the same rate, so the
  // number on the map is the number you actually pay.
  fuelPerUnit: 0.14,
};

export const SITES = [
  {
    id: "lantern-dock",
    name: "Lantern Dock",
    kind: "dock",
    x: 108, y: 522, radius: 24, gravity: 0,
    tagline: "Safe harbour. The Moth-9 casts off here.",
    finding: "Dockmaster's farewell: a thermos, a warning, and one last green light.",
    rewards: { alloy: 0, volatiles: 0, data: 2, fuel: 0, hull: 0 },
    points: 40,
    icon: "⚓", color: "#ffd166",
    startCharted: true,
  },
  {
    id: "bracken",
    name: "Bracken",
    kind: "rocky",
    x: 218, y: 398, radius: 23, gravity: 9000,
    tagline: "Copper-veined rock world, close and cheap.",
    finding: "Ore seams glitter in every crater; the tug's hold fills fast.",
    rewards: { alloy: 14, volatiles: 0, data: 3, fuel: 0, hull: 0 },
    points: 120,
    icon: "⛏", color: "#ffb347",
  },
  {
    id: "pale-sister",
    name: "Pale Sister",
    kind: "ice",
    x: 252, y: 188, radius: 19, gravity: 7000,
    tagline: "Ice moon with a whispering subsurface sea.",
    finding: "Cryo-vents sigh methane through blue cracks in the ice.",
    rewards: { alloy: 0, volatiles: 16, data: 4, fuel: 4, hull: 0 },
    points: 130,
    icon: "❄", color: "#a8e6ff",
  },
  {
    id: "hollow-ark",
    name: "Hollow Ark",
    kind: "ruin",
    x: 552, y: 528, radius: 21, gravity: 5000,
    tagline: "A colony ark, split open a century ago.",
    finding: "The ark's manifest still pings — a fuel cache it never reached.",
    rewards: { alloy: 6, volatiles: 0, data: 12, fuel: 0, hull: 0 },
    points: 170,
    icon: "✦", color: "#c792ff",
    leadTo: "quiet-sump",
  },
  {
    id: "copper-giant",
    name: "Copper Giant",
    kind: "gas",
    x: 642, y: 176, radius: 42, gravity: 26000,
    tagline: "Ringed gas giant. Rich air, rough radiation.",
    finding: "Skimmed the ring plane: charged volatiles and a singed dish.",
    rewards: { alloy: 4, volatiles: 22, data: 6, fuel: 6, hull: -6 },
    points: 260,
    icon: "◎", color: "#ff9e57",
    hazard: "radiation",
  },
  {
    id: "cinder-psalm",
    name: "Cinder Psalm",
    kind: "lava",
    x: 592, y: 330, radius: 24, gravity: 11000,
    tagline: "Lava world humming in the star's glare.",
    finding: "Basalt choirs and rare metals — the hull ticks as it cools.",
    rewards: { alloy: 20, volatiles: 0, data: 5, fuel: 0, hull: -8 },
    points: 250,
    icon: "♨", color: "#ff6b6b",
    hazard: "flare",
  },
  {
    id: "widows-thread",
    name: "Widow's Thread",
    kind: "comet",
    x: 148, y: 104, radius: 15, gravity: 3000,
    tagline: "A comet trailing a bright, shearing tail.",
    finding: "Tail shear rattled the boom, but the ice is pure profit.",
    rewards: { alloy: 0, volatiles: 18, data: 7, fuel: 8, hull: -5 },
    points: 240,
    icon: "☄", color: "#bfe9ff",
    hazard: "shear",
  },
  {
    id: "vault-of-salt",
    name: "Vault of Salt",
    kind: "vault",
    x: 764, y: 88, radius: 22, gravity: 9000,
    tagline: "Far vault world. The richest chart on the board.",
    finding: "Salt vaults crack open: ingots, archives, a king's ransom.",
    rewards: { alloy: 30, volatiles: 0, data: 24, fuel: 0, hull: -10 },
    points: 480,
    icon: "◆", color: "#ffe9a8",
    hazard: "radiation",
  },
  {
    id: "glassmother",
    name: "Glassmother",
    kind: "ocean",
    x: 772, y: 548, radius: 27, gravity: 14000,
    tagline: "Ocean moon under a skin of living glass.",
    finding: "The glass sea blooms at your ping and gifts its volatiles.",
    rewards: { alloy: 0, volatiles: 34, data: 10, fuel: 10, hull: -8 },
    points: 460,
    icon: "◐", color: "#4da3ff",
    hazard: "flare",
  },
  {
    id: "crown-of-cinders",
    name: "Crown of Cinders",
    kind: "crown",
    x: 812, y: 318, radius: 25, gravity: 16000,
    tagline: "Edge of the chart. The greatest prize — if you can reach it.",
    finding: "The Crown yields its ember heart to the last surveyor.",
    rewards: { alloy: 36, volatiles: 26, data: 30, fuel: 0, hull: -14 },
    points: 750,
    icon: "♛", color: "#ff8c42",
    hazard: "radiation",
  },
  {
    id: "quiet-sump",
    name: "Quiet Sump",
    kind: "cache",
    x: 386, y: 596, radius: 16, gravity: 2000,
    tagline: "The ark's lost fuel cache, drifting in the dark.",
    finding: "Tanks still full. The Moth-9 drinks deep and sighs.",
    rewards: { alloy: 0, volatiles: 0, data: 4, fuel: 46, hull: 6 },
    points: 200,
    icon: "✚", color: "#3ddc84",
    hidden: true,
  },
];

export const CAPTAIN_TITLES = [
  { min: 0, title: "Drift Clerk" },
  { min: 350, title: "Chart Runner" },
  { min: 800, title: "Ember Captain" },
  { min: 1400, title: "Survey Legend" },
  { min: 2100, title: "Last Cartographer of Veyra" },
];

export function captainTitle(score) {
  let title = CAPTAIN_TITLES[0].title;
  for (const tier of CAPTAIN_TITLES) {
    if (score >= tier.min) title = tier.title;
  }
  return title;
}
