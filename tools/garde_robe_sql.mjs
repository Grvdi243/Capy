// Écrit supabase/migrations/033_garde_robe_objets.sql (et sa copie dans schema.sql) à partir de js/garde-robe.js.
//   node tools/garde_robe_sql.mjs     après tout changement de nom, d'emplacement, de rareté ou de prix
import { readFileSync, writeFileSync } from "node:fs";
import { GARDE_ROBE, LECONS, PRIX } from "../js/garde-robe.js";
const BASE = { toy: 200, decor: 210, wear: 220, jewel: 230 }, FIN = "slot = excluded.slot;\n";
const lignes = Object.entries(GARDE_ROBE).map(([id, c]) => `  ('${id}', '${c.species}', '${c.kind}', ${PRIX[c.kind][c.rarete]}, ${LECONS[c.kind][c.rarete]}, 1, ${BASE[c.kind] + c.rarete}, '${c.look}', ${c.slot ? `'${c.slot}'` : "null"})`);
const sql = `-- 033 : les 200 objets de la garde-robe. Écrite par tools/garde_robe_sql.mjs (js/garde-robe.js) : ne pas la modifier à la main.
-- À coller APRÈS la 032 ET une fois l'app à jour en ligne : l'app d'avant ne connaît ni leurs noms ni leurs modèles.
-- Relançable : remet les prix et les emplacements, ne touche pas à ce que chacun possède.
insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort, look, slot) values
${lignes.join(",\n")}
on conflict (id) do update set species = excluded.species, kind = excluded.kind, price = excluded.price, need_lessons = excluded.need_lessons,
  max_qty = excluded.max_qty, sort = excluded.sort, look = excluded.look, ${FIN}`;
const f = new URL("../supabase/migrations/033_garde_robe_objets.sql", import.meta.url), schema = new URL("../supabase/schema.sql", import.meta.url);
writeFileSync(f, sql);
const s = readFileSync(schema, "utf8").replaceAll("\r\n", "\n"), i = s.indexOf("-- 033 : les 200 objets"), j = s.indexOf(FIN, i) + FIN.length;
if (i < 0 || j < FIN.length) throw new Error("bloc 033 introuvable dans schema.sql");
writeFileSync(schema, s.slice(0, i) + sql + s.slice(j));
console.log(lignes.length, "objets");
