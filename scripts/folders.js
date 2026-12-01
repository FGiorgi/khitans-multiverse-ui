/* Folder tints: Foundry paints a folder's colour inline (style="background-color: …") on .folder-header.
   We keep the wood and mix 30% of that colour in, then darken until the light label stays readable
   (≥ 4.6:1). Folders without a colour stay plain wood. */
import { W, state } from "./util.js";

const FOLDER_WOOD = [122, 78, 45], FOLDER_TEXT = [255, 246, 226];
const relLum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };

export function folderTint(css) {
  const m = String(css).match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  if (!(a > 0)) return null;
  const k = 0.3 * a;
  let c = FOLDER_WOOD.map((w, i) => w * (1 - k) + [r, g, b][i] * k);
  const t = relLum(FOLDER_TEXT);
  for (let n = 0; n < 30 && (t + .05) / (relLum(c) + .05) < 4.6; n++) c = c.map(v => v * .94);
  return `rgb(${c.map(Math.round).join(", ")})`;
}

export function tintFolders(root = document) {
  if (!state.on || !root?.querySelectorAll) return;
  root.querySelectorAll(".directory-item.folder > .folder-header").forEach(h => W(() => {
    const tint = h.style.backgroundColor ? folderTint(h.style.backgroundColor) : null;
    if (tint) { h.style.setProperty("--kmui-folder-tint", tint); h.classList.add("kmui-tinted"); }
    else { h.style.removeProperty("--kmui-folder-tint"); h.classList.remove("kmui-tinted"); }
  }));
}
