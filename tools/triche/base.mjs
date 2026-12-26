// La base de la partie de test : le vrai supabase/schema.sql dans un Postgres en mémoire (PGlite).
// Mêmes règles qu'en ligne, mais rien ne sort de l'ordinateur, et tout est oublié à l'arrêt.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { COMPAGNONS } from "../../js/compagnons.js";
import { canTile, visibleLessons } from "../../js/course.js";
import { departMax } from "../../js/niveau.js";
import { COURSES } from "../../js/lessons.js";
import { exoDe } from "../../js/notes.js";
import { DAY, notesOf } from "../../js/memoire.js";

export const MOI = "00000001-1111-1111-1111-111111111111";
const AMI = "00000002-1111-1111-1111-111111111111";
const JAUGES = { ventre: "hunger", amour: "love", sante: "health" };

export async function creerPartie() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;`);
  await db.exec(readFileSync(new URL("../../supabase/schema.sql", import.meta.url), "utf8"));
  await db.exec("create table public._cadenas as select id, need_lessons from public.shop_items");

  // Une fonction du serveur, appelée comme par l'app : connecté, avec les seuls droits « authenticated »
  async function rpc(nom, args = {}, qui = MOI) {
    const cles = Object.keys(args);
    if (![nom, ...cles].every(m => /^[a-z_][a-z0-9_]*$/.test(m))) throw new Error("appel invalide");
    return db.transaction(async tx => {
      if (nom === "register") await tx.query("insert into auth.users values ($1) on conflict do nothing", [qui]); // compte supprimé : on peut se réinscrire
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [qui]);
      await tx.exec("set local role authenticated");
      const { rows } = await tx.query(`select public.${nom}(${cles.map((c, i) => `${c} => $${i + 1}`)}) as r`, Object.values(args));
      return rows[0].r;
    });
  }

  // Écrire directement, sans les déclencheurs (ils recalculeraient la santé)
  const force = faire => db.transaction(async tx => {
    await tx.exec("set local session_replication_role = replica");
    await faire(tx);
  });
  const moi = async () => (await db.query(
    `select f.learning, f.coins, f.pair_id, p.species, p.look from public.profiles f join public.pets p on p.owner_id = f.user_id where f.user_id = $1`, [MOI])).rows[0];
  const lecons = learning => visibleLessons(COURSES[learning]).map(l => l.id);

  async function recommencer() {
    await db.exec("delete from auth.users; delete from public.profiles; delete from public.pairs");
    await db.query("insert into auth.users values ($1), ($2)", [MOI, AMI]);
    for (const [qui, nom, langue, look, animal] of [[MOI, "Testeur", "espagnol", "chat-gris", "Mango"], [AMI, "Ami", "lingala", "renard-roux", "Biscuit"]]) {
      await rpc("register", { p_name: nom, p_learning: langue }, qui);
      await rpc("choose_pet", { p_species: COMPAGNONS[look].species, p_look: look }, qui);
      await rpc("name_pet", { p_name: animal }, qui);
    }
    const { pair } = await rpc("create_pair");
    await rpc("join_pair", { p_code: pair.code }, AMI);
    await db.exec("update public.profiles set coins = 100");
    await actions.cadenas(false);
  }

  const actions = {
    recommencer,
    // Plus personne : la connexion, puis l'inscription, comme un nouvel arrivant (sans partenaire, jusqu'à « Recommencer »)
    inscription: () => db.exec("delete from auth.users; delete from public.profiles; delete from public.pairs"),
    pieces: n => db.query("update public.profiles set coins = greatest(0, coins + $1::int) where user_id = $2", [n, MOI]),
    // Les n premières leçons de sa langue sont réussies (10, 8, 9 sur 10…), les autres non
    async lecons(n) {
      const ids = lecons((await moi()).learning);
      await db.query("delete from public.lesson_progress where user_id = $1", [MOI]);
      await db.query("update public.profiles set depart = null where user_id = $1", [MOI]);
      await db.query(`insert into public.lesson_progress (user_id, lesson_id, best, passed_at)
        select $1, id, (array[10, 8, 9])[1 + (rang - 1) % 3], now() from unnest($2::text[]) with ordinality as x(id, rang)`, [MOI, ids.slice(0, Math.max(0, n))]);
    },
    // Comme si le test de l'inscription avait fait commencer à la leçon n (99 : le plus haut) ; rien n'est encore réussi
    async depart(n) {
      const ids = lecons((await moi()).learning);
      await actions.lecons(0);
      await db.query("update public.profiles set depart = $2 where user_id = $1", [MOI, ids[Math.max(1, Math.min(departMax(ids.length), n)) - 1]]);
    },
    // Un carnet varié : sans faute, solide, fragile, à revoir, avec leurs erreurs ; la leçon en cours est à 10/15
    async notes() {
      const { learning } = await moi(), toutes = visibleLessons(COURSES[learning]);
      const faites = new Set((await rpc("get_progress")).filter(p => p.passed).map(p => p.lesson_id));
      const enCours = toutes.find(l => !faites.has(l.id));
      const t = { sens: 3, dire: 4, paires: 2, traduire: 2, construire: 4 };
      const rates = (l, sorte, n) => l.items.filter(canTile).slice(0, n).map(item =>
        exoDe(sorte === "construire" ? { kind: "tiles", item } : { kind: "qcm", reverse: sorte === "dire", item }));
      const varie = [[15], [13, "construire", 2], [14, "sens", 1], [11, "construire", 4], [8, "construire", 4]];
      const notes = toutes.filter(l => faites.has(l.id)).map((l, i) => [l, ...varie[i % varie.length]]);
      if (enCours) notes.push([enCours, 10, "sens", 2]);
      // Et ses réponses d'avant-hier, pour le coach : tout compris, les constructions ratées comme ci-dessus
      let at = Date.now() - 2 * DAY;
      const traces = notes.flatMap(([l, , sorte, k = 0]) => l.items.filter(canTile).flatMap((item, i) => [{ kind: "qcm", item }, { kind: "tiles", item }].flatMap((s, j) =>
        notesOf(s, j === 0 || sorte !== "construire" || i >= k, learning, {}, at += 1000))));
      for (let i = 0; i < traces.length; i += 80) await rpc("note_phrases", { p_notes: JSON.stringify(traces.slice(i, i + 80)) });
      await rpc("note_lessons", { p_notes: JSON.stringify(notes.map(([l, n, sorte, k]) => ({ lesson: l.id, n, e: sorte ? rates(l, sorte, k) : [], t, at: Date.now() }))) });
    },
    cadenas: ouverts => db.query(`update public.shop_items s set need_lessons = case when $1::boolean then 0 else c.need_lessons end
      from public._cadenas c where c.id = s.id`, [ouverts]),
    // Tout ce que la boutique propose à son animal. Rangé (« Mes affaires ») : tout sorti, la pièce serait pleine
    async toutAvoir() {
      const { species, look } = await moi();
      await db.query(`insert into public.inventory (user_id, item_id, qty, used)
        select $1, id, max_qty, kind in ('food', 'care') from public.shop_items
         where (species is null or species = $2) and (look is null or look = $3)
        on conflict (user_id, item_id) do update set qty = excluded.qty`, [MOI, species, look]);
    },
    viderSac: () => db.query("delete from public.inventory where user_id = $1", [MOI]),
    async jauge({ nom, valeur }) {
      const col = JAUGES[nom];
      if (!col) throw new Error("jauge inconnue");
      const ecrire = tx => tx.query(`update public.pets set ${col} = $1, ${col}_at = now() where owner_id = $2`, [valeur, MOI]);
      await (nom === "sante" ? force(ecrire) : ecrire(db)); // ventre et amour : la santé se fige d'abord, comme en vrai
    },
    // Son âge et celui de l'animal de l'autre : l'xp d'une étape (js/croissance.js) ; session : une leçon parfaite de plus
    age: xp => db.query("update public.pets set xp = $1, xp_avant = null where owner_id in ($2, $3)", [xp, MOI, AMI]),
    // Un animal d'avant la croissance (celui des vrais comptes) : il garde sa taille et est fêté une fois
    avant: xp => db.query("update public.pets set xp = $1, xp_avant = $1 where owner_id in ($2, $3)", [xp, MOI, AMI]),
    // Le premier jour : un bébé sans nom, qui a faim (la fenêtre remet l'étape 1 sur l'appareil)
    premierJour: () => db.query("update public.pets set name = null, xp = 0, xp_avant = null, hunger = 70, hunger_at = now(), love = 70, love_at = now() where owner_id = $1", [MOI]),
    nommer: nom => rpc("name_pet", { p_name: nom }),
    prenom: nom => db.query("update public.profiles set name = $1 where user_id = $2", [nom, MOI]),
    session: () => db.query("update public.pets set xp = xp + 10 where owner_id in ($1, $2)", [MOI, AMI]),
    fievre: () => force(async tx => {
      await tx.query("insert into public.pet_illnesses (owner_id, kind, cause) values ($1, 'fever', 'neglect') on conflict do nothing", [MOI]);
      await tx.query("update public.pets set ill_since = now(), health = 20, health_at = now() where owner_id = $1", [MOI]);
    }),
    guerir: () => force(async tx => {
      await tx.query("update public.pet_illnesses set cured_at = now(), cured_by = 'owner' where owner_id = $1 and cured_at is null", [MOI]);
      await tx.query(`update public.pets set ill_since = null, health = 100, health_at = now(),
        hunger = 80, hunger_at = now(), love = 80, love_at = now() where owner_id = $1`, [MOI]);
    }),
    async urgence() {
      const { species } = await moi();
      await db.query("delete from public.pet_events where owner_id = $1", [MOI]); // une seule par jour en vrai
      await db.query(`insert into public.pet_events (owner_id, kind, day, started_at, deadline)
        select user_id, (public._event_kinds($2, false, 0))[1], (now() at time zone tz)::date, now(), now() + interval '3 hours'
          from public.profiles where user_id = $1`, [MOI, species]);
    },
    farce: niveau => force(async tx => {
      await tx.query("update public.pranks set resolved_at = now(), resolution = 'expired' where to_id = $1 and resolved_at is null", [MOI]);
      await tx.query(`insert into public.pranks (pair_id, from_id, to_id, kind, level, item)
        select pair_id, $2, user_id, 'mess', $3, (select i.item_id from public.inventory i join public.shop_items s on s.id = i.item_id
                 where i.user_id = $1 and i.qty > 0 and s.kind = 'decor' order by random() limit 1)
          from public.profiles where user_id = $1`, [MOI, AMI, niveau]);
    }),
    // Une lettre de l'autre : un avion en papier arrive
    lettre: () => db.query(`insert into public.notes (pair_id, from_id, to_id, body)
      select pair_id, $2, user_id, (array['Coucou toi, on mange quoi ce soir ?', E'J’ai pensé à toi toute la journée.\nJe t’embrasse très fort !', 'Biscuit a encore mangé ma chaussette. Je te raconte ce soir, prépare-toi à rire.'])[1 + floor(random() * 3)::int]
        from public.profiles where user_id = $1 and (select count(*) from public.notes where to_id = $1 and opened_at is null) < 10`, [MOI, AMI]),
    // L'autre me défie (30 s pour répondre) ; seul : plus de partenaire, jusqu'à « Recommencer »
    async defi() {
      await db.query("delete from public.duels");
      await db.query("update public.profiles set coins = greatest(coins, 100)");
      await rpc("create_duel", { p_stake: 10, p_game: "bomb" }, AMI);
    },
    seul: () => rpc("leave_pair"),
    // Urgence et farce s'arrêtent, sans perte
    async calme() {
      await db.query("update public.pet_events set resolved_at = now(), outcome = 'saved' where owner_id = $1 and resolved_at is null", [MOI]);
      await db.query("update public.pranks set resolved_at = now(), resolution = 'expired' where to_id = $1 and resolved_at is null", [MOI]);
    },
    // Comme si les jours avaient passé : ses phrases reviennent à revoir
    memoire: jours => db.query(`update public.phrase_memory set due_at = due_at - make_interval(days => $1::int),
      seen_at = seen_at - make_interval(days => $1::int) where user_id = $2`, [jours, MOI]),
    async langue(l) {
      if (!COURSES[l]) throw new Error("langue inconnue");
      await db.query("update public.profiles set learning = $1 where user_id = $2", [l, MOI]);
    },
    async animal(look) {
      const c = COMPAGNONS[look];
      if (!c) throw new Error("animal inconnu");
      await actions.calme(); // une urgence ou une farce appartient à un lieu
      await db.query("update public.pets set species = $1, look = $2 where owner_id = $3", [c.species, look, MOI]);
      await db.query(`delete from public.inventory i using public.shop_items s where s.id = i.item_id and i.user_id = $1
        and (s.species <> $2 or s.look <> $3)`, [MOI, c.species, look]);
    },
  };

  async function etat() {
    const s = await rpc("get_state");
    if (!s.me || !s.my_pet) return null; // l'inscription n'est pas finie
    const ids = lecons(s.me.learning), faites = new Set((await rpc("get_progress")).filter(p => p.passed).map(p => p.lesson_id));
    return {
      pieces: s.me.coins, langue: s.me.learning, animal: s.my_pet.look, xp: s.my_pet.xp,
      lecons: ids.filter(id => faites.has(id)).length, total: ids.length,
      cadenas: s.shop.every(o => o.need_lessons === 0),
      ventre: Math.round(s.my_pet.hunger), amour: Math.round(s.my_pet.love), sante: Math.round(s.my_pet.health),
      malade: s.my_pet.sick, urgence: s.event?.kind ?? null, farce: s.social?.mess?.level ?? null,
    };
  }

  async function agir(nom, valeur) {
    if (!Object.hasOwn(actions, nom)) throw new Error("triche inconnue");
    await actions[nom](valeur);
    return etat();
  }

  await recommencer();
  return { rpc, agir, etat };
}
