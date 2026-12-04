// main.ts — build entry: copies game/ and screenshots/ into the
// output directory and writes dossier.json. Node standard library only.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Empty the contents of the output directory, never the directory
// itself: it is the grader's mount point.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir).sort()) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

// Deterministic recursive copy: entries always in sorted order.
function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const source = join(sourceDir, entry.name);
    const target = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(source, target);
    } else if (entry.isFile()) {
      copyFileSync(source, target);
    }
  }
}

for (const folder of ["game", "screenshots"]) {
  const source = join(repoRoot, folder);
  if (existsSync(source)) {
    copyTree(source, join(outputDir, folder));
  }
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
