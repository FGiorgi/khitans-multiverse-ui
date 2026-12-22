/* The list of themes. Each theme is one stylesheet (styles/themes/<id>.css) plus one small script
   (scripts/themes/<id>.js) with its frame art and colour scheme. The layout is shared (styles/core.css,
   scripts/frame.js): a theme restyles the interface, it never moves things.
   To add a theme: write both files, import it here, add its name to lang/en.json and lang/it.json. */
import woodParchment from "./wood-parchment.js";
import blackFlag from "./grim-pirate.js";

export const THEMES = [woodParchment, blackFlag];
export const DEFAULT_THEME = woodParchment.id;

/* the theme in use, picked once in init (the setting needs a reload) */
export const theme = { current: woodParchment };

export function pickTheme(id) {
  theme.current = THEMES.find(t => t.id === id) ?? THEMES.find(t => t.id === DEFAULT_THEME);
  return theme.current;
}

/* choices for the setting: { id: "KMUI.Theme.…" } */
export const themeChoices = () => Object.fromEntries(THEMES.map(t => [t.id, t.name]));
