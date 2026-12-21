// L'ambiance de chaque lieu : lumières, brume et ciel, de jour et de nuit. Aucune teinte jaune générale.
// sky : haut, milieu et horizon. clouds / orb : cumulus et soleil (ou lune) visibles.
// haze : début et fin de la brume, comptés depuis la distance de la caméra.
const COMMON = {
  day: { ambient: 0xffffff, ground: 0xc9cbce, sun: 0xffffff, power: 1.83, rim: 0xe6f1ff, fog: 0xc3e6ee, haze: [7, 65],
    sky: ["#5cbce5", "#a3dcf4", "#e6f5fa"], clouds: true, orb: true },
  night: { ambient: 0x99bffa, ground: 0x83678e, sun: 0xd5defa, power: 1.12, rim: 0x94dfff, fog: 0x485579, haze: [7, 65],
    sky: ["#182849", "#415995", "#c494a8"], clouds: true, orb: true },
};

const MOODS = {
  // Source chaude dans la jungle : brume blanche et jade, puis l'eau éclaire la nuit.
  capybara: {
    day: { ambient: 0xf1fffb, ground: 0xb4d2ca, sun: 0xfafffe, power: 1.6, rim: 0xc9fff0, fog: 0xd9f1ea, haze: [2, 34],
      sky: ["#83cfca", "#bfe9e0", "#eefaf6"], clouds: false, orb: false },
    night: { ambient: 0x7fb4e8, ground: 0x2f8fa6, sun: 0xa9d4ff, power: .8, rim: 0x3fe6ff, fog: 0x17405a, haze: [3, 42],
      sky: ["#071a2e", "#0f3d57", "#1f7487"], clouds: false, orb: false },
  },
  chat: {
    day: COMMON.day,
    night: { ...COMMON.night, ambient: 0xc9cbf6, ground: 0x85829c, sun: 0xe2e4fa, power: 1.38 },
  },
  chien: COMMON,
};

export const moodOf = (species, night) => (MOODS[species] ?? COMMON)[night ? "night" : "day"];
