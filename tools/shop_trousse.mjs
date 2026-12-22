// Image de la trousse de soins (public/shop/trousse.webp, 256 px) : pas de découpe source, dessinée en SVG.
// Couleurs = variables de src/styles/global.css (--paper-deep, --card, --ink, --tomato).
// Usage : node tools/shop_trousse.mjs
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <rect width="256" height="256" fill="#eadfc8"/>
  <ellipse cx="128" cy="206" rx="78" ry="9" fill="#1c2a22" opacity=".18"/>
  <g stroke="#1c2a22" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
    <path d="M96 78V62a10 10 0 0 1 10-10h44a10 10 0 0 1 10 10v16" fill="none"/>
    <rect x="42" y="78" width="172" height="118" rx="16" fill="#fffaf0"/>
    <path d="M42 112h172" fill="none"/>
    <path d="M114 128h28v18h18v28h-18v18h-28v-18h-18v-28h18Z" fill="#d9472f"/>
  </g>
</svg>`;
await sharp(Buffer.from(svg)).webp({ quality: 85 }).toFile(fileURLToPath(new URL("../public/shop/trousse.webp", import.meta.url)));
console.log("✓ trousse");
