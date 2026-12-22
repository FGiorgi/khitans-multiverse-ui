/* Folder tints: Foundry paints a folder's colour inline (style="background-color: …") on .folder-header.
   We keep the theme's folder colour and mix 30% of that colour in, then darken until the folder's
   light label stays readable (≥ 4.6:1). Folders without a colour keep the theme's look. */
import { W, state, luminance } from "./util.js";
import { theme } from "./themes/index.js";

export function folderTint(css) {
  const m = String(css).match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  if (!(a > 0)) return null;
  const k = 0.3 * a;
  const { folder: FOLDER_BASE, folderText: FOLDER_TEXT } = theme.current;
  let c = FOLDER_BASE.map((w, i) => w * (1 - k) + [r, g, b][i] * k);
  const t = luminance(FOLDER_TEXT);
  for (let n = 0; n < 30 && (t + .05) / (luminance(c) + .05) < 4.6; n++) c = c.map(v => v * .94);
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
