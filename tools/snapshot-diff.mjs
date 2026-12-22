// Compare two snapshots (files from the macro in real Foundry, or folders from tools/snapshot.mjs):
// every element's box and computed styles, old vs new. Exit 1 when anything differs.
// Usage: node tools/snapshot-diff.mjs <old file|dir> <new file|dir> [-v]
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, basename } from "node:path";
const [a, b] = process.argv.slice(2), verbose = process.argv.includes("-v");
const parse = (f) => {
  const m = new Map();
  for (const line of readFileSync(f, "utf8").split("\n")) {
    if (line.startsWith("E|")) { const [, tag, key, rect, vals] = line.split("|"); m.set(`E ${tag} ${key}`, { rect, vals: Object.fromEntries(vals.split(";").map(x => [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1)])) }); }
    else if (line.startsWith("P|")) { const [, tag, key, vals] = line.split("|"); m.set(`P ${tag} ${key}`, { rect: "", vals: Object.fromEntries(vals.split(";").map(x => [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1)])) }); }
  }
  return m;
};
const files = statSync(a).isDirectory() ? readdirSync(a).filter(f => f.endsWith(".txt")).map(f => [join(a, f), join(b, f)]) : [[a, b]];
let total = 0;
for (const [fa, fb] of files) {
  const A = parse(fa), B = parse(fb), diffs = [];
  for (const [k, va] of A) {
    const vb = B.get(k);
    if (!vb) { diffs.push(`missing in new: ${k}`); continue; }
    if (va.rect !== vb.rect) diffs.push(`${k} box ${va.rect} → ${vb.rect}`);
    for (const p of Object.keys(va.vals)) if (va.vals[p] !== vb.vals[p]) diffs.push(`${k} ${p}: ${va.vals[p]} → ${vb.vals[p]}`);
  }
  for (const k of B.keys()) if (!A.has(k)) diffs.push(`new only: ${k}`);
  total += diffs.length;
  console.log(`${basename(fa)}: ${A.size} items, ${diffs.length} differences`);
  if (verbose || diffs.length < 15) for (const d of diffs.slice(0, verbose ? Infinity : 15)) console.log("   ", d);
}
console.log(total ? `DIFFERENCES: ${total}` : "IDENTICAL");
process.exit(total ? 1 : 0);
