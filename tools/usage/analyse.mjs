// ============================================================
//  Le tableau de bord d'usage : des visites (table app_visits, js/usage.js) aux réponses. Pur, testé par
//  tests/usage-analyse.test.mjs. Aucun chiffre deviné : ce qui manque de données ne dit rien.
// ============================================================

// Une activité = une famille (sa couleur) et un nom. « home » se partage : avec lui, ou sans le toucher.
export const FAMILLES = {
  lui: { nom: "S'occuper de lui", couleur: "#bf4a2c" },
  apprendre: { nom: "Apprendre", couleur: "#2f6299" },
  ensemble: { nom: "Ensemble", couleur: "#f0a070" },
  accueil: { nom: "À l'accueil, sans le toucher", couleur: "#b9c1cc" },
};
export const ACTIVITES = {
  animal: { nom: "Avec son animal", famille: "lui" },
  shop: { nom: "Boutique", famille: "lui" },
  amenager: { nom: "Aménager", famille: "lui" },
  lecon: { nom: "Leçons", famille: "apprendre" },
  review: { nom: "Révision", famille: "apprendre" },
  savoir: { nom: "Carnet", famille: "apprendre" },
  duel: { nom: "Duels", famille: "ensemble" },
  spy: { nom: "Espionner", famille: "ensemble" },
  invite: { nom: "Inviter quelqu'un", famille: "ensemble" },
  home: { nom: "Accueil, sans le toucher", famille: "accueil" },
};
const DE = { lesson: "lecon", quiz: "lecon", end: "lecon", games: "duel" };
export const activiteDe = e => DE[e] ?? (ACTIVITES[e] ? e : "home");
// Les écrans, pour les chemins et le pas à pas
export const ECRANS = { home: "Accueil", lesson: "Explication", quiz: "Leçon", review: "Révision", end: "Fin de séance", savoir: "Carnet", shop: "Boutique",
  amenager: "Aménager", games: "Page Duels", duel: "Duel", spy: "Espionner", invite: "Inviter", debut: "Ouvre Capy", fin: "Quitte Capy" };
export const SORTES = { new: "Carte « Nouveau »", qcm: "Question à choix", tiles: "Construire la phrase", pairs: "Associer les paires", drill: "Transformer", scene: "Contexte", say: "À toi de dire" };
const NOTEES = new Set(["qcm", "tiles", "pairs", "drill"]);
export const FAMILLE_ECRAN = e => ACTIVITES[activiteDe(e)].famille;

const JOUR = 86_400_000, VITE = 5, LENT = 6000, ABANDON = 7 * JOUR;
const somme = (l, f) => l.reduce((n, x) => n + f(x), 0);
const mediane = l => { if (!l.length) return null; const t = [...l].sort((a, b) => a - b), m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };

const formats = new Map();
/** Le jour (AAAA-MM-JJ) et l'heure d'un instant, chez la personne. */
export function chezElle(ms, tz = "Europe/Brussels") {
  if (!formats.has(tz)) {
    let f; const o = { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" };
    try { f = new Intl.DateTimeFormat("en-CA", { ...o, timeZone: tz }); } catch { f = new Intl.DateTimeFormat("en-CA", { ...o, timeZone: "Europe/Brussels" }); }
    formats.set(tz, f);
  }
  const p = Object.fromEntries(formats.get(tz).formatToParts(ms).map(x => [x.type, x.value]));
  return { jour: `${p.year}-${p.month}-${p.day}`, heure: Number(p.hour) };
}
const plusJours = (jour, n) => new Date(Date.parse(`${jour}T12:00:00Z`) + n * JOUR).toISOString().slice(0, 10);

/** Les secondes de chaque activité, dans une liste d'étapes. */
function repartit(etapes) {
  const r = Object.fromEntries(Object.keys(ACTIVITES).map(k => [k, 0]));
  for (const e of etapes) {
    if (e.e === "home") { const m = Math.min(e.m ?? 0, e.a); r.animal += m; r.home += e.a - m; }
    else r[activiteDe(e.e)] += e.a;
  }
  return r;
}
const parFamille = act => { const f = Object.fromEntries(Object.keys(FAMILLES).map(k => [k, 0])); for (const [k, v] of Object.entries(act)) f[ACTIVITES[k].famille] += v; return f; };

/** Une ligne de la base → une visite prête à lire. */
export function lisVisite(l) {
  const at = typeof l.at === "number" ? l.at : Date.parse(l.at), info = l.info ?? {};
  const etapes = (Array.isArray(info.etapes) ? info.etapes : []).filter(e => e && typeof e.e === "string").map(e => ({ ...e, a: Number(e.a) || 0, p: Number(e.p) || 0, t: Number(e.t) || 0 }));
  const act = repartit(etapes);
  return { id: `${l.user_id}/${l.id}`, qui: l.user_id, at, ...chezElle(at, l.tz ?? undefined), etapes, act, familles: parFamille(act),
    actif: somme(etapes, e => e.a), pose: somme(etapes, e => e.p), ouverture: typeof info.ouverture === "number" ? info.ouverture : null, telephone: info.telephone ?? null, tz: l.tz ?? undefined };
}

// Le chemin d'une visite : une page rechargée n'est pas un départ
const chemin = v => v.etapes.filter((e, i) => !(e.rc && v.etapes[i - 1]?.e === e.e));

/** Chaque passage dans une leçon, par personne. Ouvrir l'explication puis revenir n'est pas en sortir. */
function passages(visites) {
  const l = [];
  for (const v of visites) v.etapes.forEach((e, i) => {
    if (e.e !== "quiz" || !e.l) return;
    const suite = v.etapes.slice(i + 1), revient = (suite[0]?.e === "lesson" && suite[1]?.e === "quiz" && suite[1].l === e.l) || (suite[0]?.rc && suite[0].e === "quiz");
    l.push({ v, qui: v.qui, l: e.l, at: v.at + e.t * 1000, n: e.n, fini: Boolean(e.fini), sortie: !e.fini && !revient, x: e.x ?? [], place: (e.x?.at(-1)?.i ?? 0) + 1, a: e.a });
  });
  return l.sort((a, b) => a.at - b.at);
}

function lecons(visites, maintenant) {
  const parL = new Map();
  for (const p of passages(visites)) { if (!parL.has(p.l)) parL.set(p.l, []); parL.get(p.l).push(p); }
  return [...parL].map(([id, ps]) => {
    const gens = [...new Set(ps.map(p => p.qui))], sorties = ps.filter(p => p.sortie);
    // Laissée en plan : la dernière fois n'est pas allée au bout, et personne n'y est revenu
    const enPlan = gens.map(q => ps.filter(p => p.qui === q).at(-1)).filter(p => p.sortie);
    return { id, passages: ps.length, secondes: somme(ps, p => p.a), finies: ps.filter(p => p.fini).length, sorties: sorties.map(p => ({ place: p.place, n: p.n, qui: p.qui, at: p.at, visite: p.v.id })),
      enPlan: enPlan.map(p => ({ qui: p.qui, place: p.place, n: p.n, perdue: maintenant - p.at > ABANDON })) };
  }).sort((a, b) => b.secondes - a.secondes);
}

function exercices(visites) {
  const r = {};
  for (const v of visites) for (const e of v.etapes) for (const x of e.x ?? []) {
    const o = (r[x.k] ??= { sorte: x.k, faits: 0, rates: 0, s: [] });
    o.faits++; o.rates += x.r ? 1 : 0; o.s.push(x.s);
  }
  return Object.values(r).map(({ s, ...o }) => ({ ...o, notee: NOTEES.has(o.sorte), secondes: mediane(s), part: o.faits ? o.rates / o.faits : 0 })).sort((a, b) => b.secondes - a.secondes);
}

/** D'où l'on vient et où l'on va : { ecran: { avant: {x: n}, apres: {x: n}, fois, secondes, vite } }. */
function chemins(visites) {
  const r = {}, note = (e, sens, vers) => { const o = (r[e] ??= { avant: {}, apres: {}, fois: 0, secondes: 0, vite: 0 }); if (sens) o[sens][vers] = (o[sens][vers] ?? 0) + 1; return o; };
  for (const v of visites) {
    const c = chemin(v);
    c.forEach((e, i) => {
      const o = note(e.e); o.fois++; o.secondes += e.a;
      note(e.e, "avant", i ? c[i - 1].e : "debut"); note(e.e, "apres", i < c.length - 1 ? c[i + 1].e : "fin");
      // Ouvert par erreur, ou rien trouvé : quelques secondes, puis retour là d'où l'on venait
      if (i && i < c.length - 1 && e.e !== "home" && e.e !== "end" && !e.fini && e.a + e.p < VITE && c[i + 1].e === c[i - 1].e) o.vite++;
    });
  }
  return r;
}

/** Ce qui coince, du plus gênant au moins gênant. Une seule fois ne prouve rien : deux au moins. */
function aRegarder({ visites, lec, exo, che }) {
  const l = [];
  for (const x of lec) if (x.sorties.length >= 2) {
    const places = x.sorties.map(s => s.place).sort((a, b) => a - b);
    l.push({ quoi: "lecon", id: x.id, fois: x.sorties.length, places, enPlan: x.enPlan.length, poids: 100 + x.sorties.length * 10 + x.enPlan.length * 15 });
  }
  const ouvertures = visites.map(v => v.ouverture).filter(o => o !== null), lentes = ouvertures.filter(o => o > LENT);
  if (lentes.length >= 2) l.push({ quoi: "ouverture", fois: lentes.length, sur: ouvertures.length, secondes: Math.round(mediane(lentes) / 1000), poids: 90 * lentes.length / ouvertures.length + lentes.length });
  for (const x of exo) if (x.notee && x.faits >= 10 && x.part >= .5) l.push({ quoi: "exercice", id: x.sorte, part: x.part, faits: x.faits, poids: 60 + x.part * 50 });
  for (const [e, o] of Object.entries(che)) if (o.vite >= 2) l.push({ quoi: "vite", id: e, fois: o.vite, sur: o.fois, poids: 40 * o.vite / o.fois + o.vite * 3 });
  return l.sort((a, b) => b.poids - a.poids);
}

function chiffres(visites, jours) {
  const act = repartit(visites.flatMap(v => v.etapes)), actif = somme(visites, v => v.actif);
  return { actif, pose: somme(visites, v => v.pose), visites: visites.length, parVisite: visites.length ? actif / visites.length : null, joursActifs: new Set(visites.map(v => v.jour)).size, jours,
    act, familles: parFamille(act), ouverture: mediane(visites.map(v => v.ouverture).filter(o => o !== null)) };
}

/**
 * @param {{ personnes: object[], visites: object[] }} donnees  personnes : { id, nom, look, espece, langue, tz } ; visites : lignes de app_visits
 * @param {{ qui: string | null, jours: number, maintenant: number, masques?: Set<string> }} o  qui : null = tout le monde
 */
export function resume({ personnes, visites }, { qui = null, jours, maintenant, masques = new Set() }) {
  const tz = Object.fromEntries(personnes.map(p => [p.id, p.tz]));
  const toutes = visites.filter(v => !masques.has(v.user_id) && tz[v.user_id] !== undefined).map(v => lisVisite({ ...v, tz: tz[v.user_id] })).filter(v => v.etapes.length).sort((a, b) => a.at - b.at);
  // Des jours entiers, chez chacun : « 7 jours » = aujourd'hui et les six d'avant
  const debutDe = v => plusJours(chezElle(maintenant, v.tz).jour, 1 - jours);
  const dans = toutes.filter(v => v.jour >= debutDe(v)), avant = toutes.filter(v => v.jour < debutDe(v) && v.jour >= plusJours(debutDe(v), -jours));
  const de = l => l.filter(v => qui === null || v.qui === qui), ici = de(dans);

  const aujourdhui = chezElle(maintenant, qui ? tz[qui] : undefined).jour;
  const calendrier = Array.from({ length: jours }, (_, i) => { const jour = plusJours(aujourdhui, 1 - jours + i), l = ici.filter(v => v.jour === jour); return { jour, actif: somme(l, v => v.actif), visites: l.length, familles: parFamille(repartit(l.flatMap(v => v.etapes))) }; });
  const heures = Array.from({ length: 24 }, (_, h) => ({ heure: h, visites: ici.filter(v => v.heure === h).length }));
  const lec = lecons(ici, maintenant), exo = exercices(ici), che = chemins(ici), c = chiffres(ici, jours), k = chiffres(de(avant), jours);
  return {
    personnes: personnes.filter(p => !masques.has(p.id)).map(p => { const l = dans.filter(v => v.qui === p.id), x = chiffres(l, jours); return { ...p, actif: x.actif, visites: x.visites, familles: x.familles, derniere: toutes.filter(v => v.qui === p.id).at(-1)?.at ?? null }; }).sort((a, b) => b.actif - a.actif),
    tous: chiffres(dans, jours), chiffres: c,
    avant: jours < 90 && k.visites ? k : null, // 90 jours : ce qui précède est déjà effacé
    calendrier, heures, lecons: lec, exercices: exo, chemins: che, aRegarder: aRegarder({ visites: ici, lec, exo, che }), visites: [...ici].reverse(),
  };
}

/** « 1 h 12 », « 34 min », « 45 s » */
export function duree(s) {
  s = Math.round(s ?? 0);
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
}
