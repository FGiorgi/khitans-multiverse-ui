/* Theme: Wood & Parchment — carved wood with gold trim, parchment windows.
   Everything a theme can change, besides its stylesheet:
     css        its stylesheet (loaded after styles/core.css)
     scheme     Foundry's colour scheme while the theme is on ("light" or "dark")
     ink/light/paper   colours the readability guard falls back to (dark text, light text, the page)
     folder/folderText a directory folder's own colour and its label colour, [r, g, b]: GM folder colours are mixed into it
     frame.defs SVG <defs> content: must define the filter #kmui-fx (it paints the frame shape)
     frame.ornament    SVG drawn in the two bottom corners (a 92×92 box, top-left corner at 0,0) */
const ORNAMENT = `
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="#1a0d06" stroke-width="8" opacity=".8">
      <path d="M8 88 V30 Q8 8 30 8 H88"/><path d="M50 18 C32 14 18 24 21 40 C23 51 37 51 39 41 C40 33 33 30 29 35"/>
      <path d="M30 8 C46 -1 60 18 80 9"/><path d="M8 30 C-1 46 18 60 9 80"/>
    </g>
    <g stroke="url(#kmui-gold)">
      <path d="M8 88 V30 Q8 8 30 8 H88" stroke-width="4.5"/><path d="M50 18 C32 14 18 24 21 40 C23 51 37 51 39 41 C40 33 33 30 29 35" stroke-width="3.5"/>
      <path d="M30 8 C46 -1 60 18 80 9" stroke-width="3"/><path d="M8 30 C-1 46 18 60 9 80" stroke-width="3"/>
    </g>
    <g fill="url(#kmui-gold)" stroke="#1a0d06" stroke-width="1.2">
      <path d="M58 6 q7 -7 13 -2 q-6 7 -13 2z"/><path d="M6 58 q-7 7 -2 13 q7 -6 2 -13z"/><circle cx="8" cy="8" r="6"/>
    </g>
    <circle cx="8" cy="8" r="2.6" fill="#41f9f1"/>
  </g>`;

/* the frame: wood grain inside the shape, a dark rim, a gold ring, a soft shadow */
const DEFS = `
    <filter id="kmui-fx" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="blur"/>
      <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 24 -11" result="shape"/>
      <feFlood flood-color="#7a4e2d" result="base"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.0032 0.15" numOctaves="3" seed="9" result="noise"/>
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.22  0 0 0 0 0.12  0 0 0 0 0.05  0 0 0 1.5 -0.55" result="grain"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.35" numOctaves="2" seed="3" result="noise2"/>
      <feColorMatrix in="noise2" type="matrix" values="0 0 0 0 1  0 0 0 0 0.9  0 0 0 0 0.75  0 0 0 0.9 -0.5" result="sheen"/>
      <feMerge result="woodfull"><feMergeNode in="base"/><feMergeNode in="grain"/><feMergeNode in="sheen"/></feMerge>
      <feComposite in="woodfull" in2="shape" operator="in" result="wood"/>
      <feGaussianBlur in="shape" stdDeviation="4" result="sb"/>
      <feComposite in="shape" in2="sb" operator="arithmetic" k2="1" k3="-1" result="rim"/>
      <feColorMatrix in="rim" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 0 0.02  0 0 0 1.3 0" result="rimShade"/>
      <feMorphology in="shape" operator="dilate" radius="2.5" result="d1"/>
      <feComposite in="d1" in2="shape" operator="out" result="ring"/>
      <feFlood flood-color="#d0a24d"/><feComposite in2="ring" operator="in" result="goldFlat"/>
      <feFlood flood-color="#f8e2a2" flood-opacity=".55"/><feComposite in2="ring" operator="in" result="goldHi"/>
      <feOffset in="goldHi" dy="-1" result="goldHiOff"/><feComposite in="goldHiOff" in2="ring" operator="in" result="goldHiIn"/>
      <feMorphology in="shape" operator="dilate" radius="3.7" result="d2"/>
      <feComposite in="d2" in2="d1" operator="out" result="ring2"/>
      <feFlood flood-color="#1a0d06" flood-opacity=".85"/><feComposite in2="ring2" operator="in" result="dark"/>
      <feGaussianBlur in="d2" stdDeviation="5" result="sh"/><feOffset in="sh" dy="2" result="sh2"/>
      <feColorMatrix in="sh2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0" result="shadow"/>
      <feMerge><feMergeNode in="shadow"/><feMergeNode in="dark"/><feMergeNode in="wood"/><feMergeNode in="rimShade"/><feMergeNode in="goldFlat"/><feMergeNode in="goldHiIn"/></feMerge>
    </filter>
    <linearGradient id="kmui-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e2a2"/><stop offset=".45" stop-color="#d0a24d"/><stop offset="1" stop-color="#85601f"/></linearGradient>`;

export default {
  id: "wood-parchment",
  name: "KMUI.Theme.WoodParchment",
  css: "styles/themes/wood-parchment.css",
  scheme: "light",
  ink: "#2b2118", light: "#fffaf0", paper: { r: 247, g: 240, b: 222, a: 1 },
  folder: [122, 78, 45], folderText: [255, 246, 226],
  frame: { defs: DEFS, ornament: ORNAMENT }
};
