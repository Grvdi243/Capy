// Une icône de Windows (.ico) : une table de tailles, suivie des images PNG telles quelles
export const TAILLES = [16, 20, 24, 32, 40, 48, 64, 128, 256];

/** `images` : un PNG par taille de TAILLES, dans l'ordre. */
export function ico(images) {
  const table = Buffer.alloc(6 + 16 * images.length); table.writeUInt16LE(1, 2); table.writeUInt16LE(images.length, 4);
  let place = table.length;
  images.forEach((image, i) => {
    const o = 6 + 16 * i; table[o] = table[o + 1] = TAILLES[i] % 256; // 0 veut dire 256
    table.writeUInt16LE(1, o + 4); table.writeUInt16LE(32, o + 6); table.writeUInt32LE(image.length, o + 8); table.writeUInt32LE(place, o + 12);
    place += image.length;
  });
  return Buffer.concat([table, ...images]);
}
