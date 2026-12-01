#!/usr/bin/env node
// Agnostic audit: the shipped module must not know any game system or carry the old theme's names.
// Scans scripts/, styles/, lang/, module.json and README.md (not tools/). Must report 0.
//   1. game-system ids (a list of common systems + anything passed with --system-ids a,b)
//   2. fixed actor/item data paths: "system.<something>" in code (settings-driven paths are typed by the GM,
//      so the code only ever reads `actor.system` as a whole and hands it a path from the settings)
//   3. checks on which system is running (game.system.id / game.system?.id) outside the support report
//   4. old prefixes and names from the earlier theme module
// Usage: node agnostic-audit.mjs <module-dir> [--system-ids x,y]
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const dir = process.argv[2] ?? ".";
const extraIds = process.argv.includes("--system-ids") ? process.argv[process.argv.indexOf("--system-ids") + 1].split(",") : [];
const SYSTEM_IDS = ["dnd5e", "pf2e", "pf1", "sfrpg", "pirateborg", "pirate-borg", "morkborg", "mork-borg", "cy-borg", "cyborg", "swade", "wfrp4e", "coc7", "alienrpg", "forbidden-lands", "dragonbane", "worldbuilding", "simple-worldbuilding",
  "custom-system-builder", "a5e", "sw5e", "cyberpunk-red-core", "twodsix", "starwarsffg", "vaesen", "blades-in-the-dark", "dsa5", "shadowrun6-elysium", "ose", "dcc", "black-flag", ...extraIds];
const OLD = [/twilight[\s-]?sword/i, /\btsui\b/i, /TSUI/, /(?<![\w-])tsa-/, /(?<![\w-])ts-/, /(?<![\w-])gmt-/, /ionrift/i, /custom-system/i, /\bCSB\b/, /harvest/i, /hearts|stamina|\bhope\b/i];
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = ["scripts", "styles", "lang"].filter(d => existsSync(join(dir, d))).flatMap(d => walk(join(dir, d)))
  .concat(["module.json", "README.md"].map(f => join(dir, f)).filter(existsSync))
  .filter(f => /\.(js|mjs|css|json|md|hbs|html)$/.test(f));

const hits = [];
for (const f of files) {
  const rel = relative(dir, f); const code = /\.(js|mjs)$/.test(f);
  readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    const at = (why) => hits.push(`${rel}:${i + 1}  ${why}  │ ${line.trim().slice(0, 110)}`);
    for (const id of SYSTEM_IDS) if (new RegExp(`(^|[^\\w-])${id.replace(/[-]/g, "\\-")}([^\\w-]|$)`, "i").test(line)) at(`system id "${id}"`);
    if (code && /\bsystem\??\.(?!id\b|version\b)[A-Za-z_$]/.test(line)) at("fixed data path system.…");
    if (code && /\bsystem\??\.id\b/.test(line) && !/report|out\.push/.test(line)) at("checks which system is running");
    for (const re of OLD) if (re.test(line)) at(`old name ${re}`);
  });
}
console.log(`agnostic audit: ${files.length} files scanned, ${hits.length} finding(s)`);
hits.forEach(h => console.log("  " + h));
process.exit(hits.length ? 1 : 0);
