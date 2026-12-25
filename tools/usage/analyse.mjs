// ============================================================
//  Le tableau de bord d'usage : des visites (table app_visits, js/usage.js) aux réponses. Pur, testé par
//  tests/usage-analyse.test.mjs. Aucun chiffre deviné : ce qui manque de données ne dit rien.
// ============================================================
import { nomSupport } from "../../js/support.js";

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
// Ce qu'on peut aimer dans Capy, en six choses : la réponse à « qu'est-ce qui l'intéresse le plus ? »
// (nom : un titre ; dit : dans une phrase ; Aménager s'ouvre depuis la boutique)
export const GOUTS = {
  animal: { nom: "Son animal", dit: "son animal", de: ["animal"] },
  lecon: { nom: "Les leçons", dit: "les leçons", de: ["lecon"] },
  revision: { nom: "Les révisions", dit: "les révisions", de: ["review", "savoir"] },
  boutique: { nom: "La boutique", dit: "la boutique", de: ["shop", "amenager"] },
  duel: { nom: "Les duels", dit: "les duels", de: ["duel"] },
  spy: { nom: "Espionner", dit: "l'espionnage", de: ["spy"] },
};
const GOUT_DE = Object.fromEntries(Object.entries(GOUTS).flatMap(([g, { de }]) => de.map(a => [a, g])));
const DE = { lesson: "lecon", quiz: "lecon", end: "lecon", games: "duel" };
export const activiteDe = e => DE[e] ?? (ACTIVITES[e] ? e : "home");
// Les écrans, pour les chemins et le pas à pas
export const ECRANS = { home: "Accueil", lesson: "Explication", quiz: "Leçon", review: "Révision", end: "Fin de séance", savoir: "Carnet", shop: "Boutique",
  amenager: "Aménager", games: "Page Duels", duel: "Duel", spy: "Espionner", invite: "Inviter", debut: "Ouvre Capy", fin: "Quitte Capy" };
export const SORTES = { new: "Carte «\u00a0Nouveau\u00a0»", qcm: "Question à choix", tiles: "Construire la phrase", pairs: "Associer les paires", drill: "Transformer", scene: "Contexte", say: "À toi de dire" };
export const MOMENTS = { nuit: "La nuit", matin: "Le matin", aprem: "L'après-midi", soir: "Le soir" }; // six heures chacun, dès minuit
const NOTEES = new Set(["qcm", "tiles", "pairs", "drill"]);
export const FAMILLE_ECRAN = e => ACTIVITES[activiteDe(e)].famille;

const JOUR = 86_400_000, VITE = 5, LENT = 6000, ABANDON = 7 * JOUR, ABSENT = 3, ASSEZ = 3;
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

/** Les secondes de chaque goût. */
const parGout = act => { const g = Object.fromEntries(Object.keys(GOUTS).map(k => [k, 0])); for (const [a, k] of Object.entries(GOUT_DE)) g[k] += act[a]; return g; };
/** La visite en quelques mots : ce qu'on y a fait, dans l'ordre, sans les passages par l'accueil. */
const recit = etapes => etapes.map(e => GOUT_DE[e.e === "home" ? (e.m ? "animal" : "home") : activiteDe(e.e)]).filter(Boolean).filter((g, i, l) => g !== l[i - 1]);

/** Le lieu noté, s'il est lisible : le pays (deux lettres), et la ville quand on y croit. */
const lisLieu = l => (/^[A-Z]{2}$/.test(l?.pays) && typeof l.pays === "string" ? { pays: l.pays, ville: typeof l.ville === "string" && l.ville ? l.ville : null } : null);

const fuseau = tz => { try { new Intl.DateTimeFormat("fr", { timeZone: tz }); return typeof tz === "string" ? tz : null; } catch { return null; } };

/** Une ligne de la base → une visite prête à lire. Son heure : le fuseau noté ce jour-là, sinon celui d'aujourd'hui (il change en voyage). */
export function lisVisite(l) {
  const at = typeof l.at === "number" ? l.at : Date.parse(l.at), info = l.info ?? {}, tz = fuseau(info.tz) ?? l.tz ?? undefined;
  const etapes = (Array.isArray(info.etapes) ? info.etapes : []).filter(e => e && typeof e.e === "string").map(e => ({ ...e, a: Number(e.a) || 0, p: Number(e.p) || 0, t: Number(e.t) || 0 }));
  const act = repartit(etapes);
  return { id: `${l.user_id}/${l.id}`, qui: l.user_id, at, ...chezElle(at, tz), etapes, act, familles: parFamille(act), gouts: parGout(act), recit: recit(etapes),
    actif: somme(etapes, e => e.a), pose: somme(etapes, e => e.p), ouverture: typeof info.ouverture === "number" ? info.ouverture : null, lieu: lisLieu(info.lieu), support: nomSupport(info), tz };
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

/** Où l'on va en quittant un écran : { ecran: { apres: {x: n}, fois, secondes } }. */
function chemins(visites) {
  const r = {}, vide = () => ({ apres: {}, fois: 0, secondes: 0 });
  for (const v of visites) {
    const c = chemin(v);
    c.forEach((e, i) => {
      const o = (r[e.e] ??= vide()), vers = c[i + 1]?.e ?? "fin";
      o.fois++; o.secondes += e.a; o.apres[vers] = (o.apres[vers] ?? 0) + 1;
    });
  }
  return r;
}

/** Ce qui plaît le plus, dans l'ordre : moitié temps passé, moitié visites où l'on y revient (sans cela, une longue leçon gagnerait toujours). */
function gouts(visites) {
  const total = somme(visites, v => somme(Object.values(v.gouts), x => x));
  return Object.keys(GOUTS).map(id => {
    const l = visites.filter(v => v.gouts[id] >= VITE), secondes = somme(l, v => v.gouts[id]);
    return { id, secondes, visites: l.length, sur: visites.length, part: l.length ? (secondes / total + l.length / visites.length) / 2 : 0 };
  }).filter(g => g.visites).sort((a, b) => b.part - a.part);
}

/** Ce qui ne prend pas chez une personne, et ce qu'on sait du pourquoi. null : trop peu de visites pour le dire. */
function ignore(p, dans, toutes) {
  if (toutes.length < ASSEZ) return null;
  const sait = id => {
    if (dans.some(v => v.gouts[id] >= VITE)) return null;
    if (p.seul && (id === "duel" || id === "spy")) return { pourquoi: "seul" };
    const avant = toutes.filter(v => v.gouts[id] >= VITE).at(-1);
    if (avant) return { pourquoi: "avant", at: avant.at };
    const ouvert = toutes.filter(v => v.etapes.some(e => GOUT_DE[activiteDe(e.e)] === id)).length;
    return ouvert ? { pourquoi: "vite", fois: ouvert } : { pourquoi: "jamais" };
  };
  const ordre = { vite: 0, avant: 1, jamais: 2, seul: 3 };
  return Object.keys(GOUTS).map(id => ({ id, ...sait(id) })).filter(x => x.pourquoi).sort((a, b) => ordre[a.pourquoi] - ordre[b.pourquoi]);
}

/** Où ça bloque dans l'application, du plus gênant au moins gênant. Jamais les leçons : une leçon difficile n'est pas un défaut de Capy.
 *  Une seule fois ne prouve rien : deux au moins, sauf quelqu'un qui ne vient plus. */
function bloque({ visites, toutes, maintenant }) {
  const l = [], note = (quoi, vs, plus) => l.push({ quoi, fois: vs.length, gens: [...new Set(vs.map(v => v.qui))], visites: [...new Set(vs.map(v => v.id))].reverse(), ...plus });
  for (const qui of new Set(toutes.map(v => v.qui))) {
    const d = toutes.filter(v => v.qui === qui).at(-1), jours = Math.round((Date.parse(chezElle(maintenant, d.tz).jour) - Date.parse(d.jour)) / JOUR); // en jours du calendrier, chez elle
    if (jours >= ABSENT) note("absent", [d], { jours, id: d.etapes.at(-1).e, poids: 200 + jours });
  }
  const mesurees = visites.filter(v => v.ouverture !== null), lentes = mesurees.filter(v => v.ouverture > LENT);
  if (lentes.length >= 2) note("ouverture", lentes, { sur: mesurees.length, secondes: Math.round(mediane(lentes.map(v => v.ouverture)) / 1000), poids: 90 * lentes.length / mesurees.length + lentes.length });
  const relances = visites.flatMap(v => v.etapes.filter(e => e.rc).map(() => v));
  if (relances.length >= 2) note("relance", relances, { poids: 50 + relances.length * 5 });
  const vus = {}, vites = {}, sorties = {}, met = (o, e, v) => (o[e] ??= []).push(v);
  for (const v of visites) {
    const c = chemin(v);
    c.forEach((e, i) => {
      if (e.e === "home" || GOUT_DE[activiteDe(e.e)] === "lecon" || e.e === "review") return;
      met(vus, e.e, v);
      // Ouvert par erreur, ou rien trouvé : quelques secondes, puis retour là d'où l'on venait
      if (i && i < c.length - 1 && e.a + e.p < VITE && c[i + 1].e === c[i - 1].e) met(vites, e.e, v);
      if (i === c.length - 1) met(sorties, e.e, v);
    });
  }
  for (const [e, vs] of Object.entries(vites)) if (vs.length >= 2) note("vite", vs, { id: e, sur: vus[e].length, poids: 60 * vs.length / vus[e].length + vs.length * 3 });
  for (const [e, vs] of Object.entries(sorties)) if (vs.length >= 2 && vs.length * 2 >= vus[e].length) note("sortie", vs, { id: e, sur: vus[e].length, poids: 40 * vs.length / vus[e].length + vs.length * 3 });
  return l.sort((a, b) => b.poids - a.poids);
}

/** Qui vient, et quand : une case par jour, ou par semaine sur 90 jours ; la dernière finit aujourd'hui, chez chacun. */
function presence(visites, personnes, jours, maintenant) {
  const large = jours > 30 ? 7 : 1, n = Math.ceil(jours / large);
  const lignes = personnes.map(p => {
    const fin = chezElle(maintenant, p.tz).jour, siennes = visites.filter(v => v.qui === p.id);
    return { qui: p.id, cases: Array.from({ length: n }, (_, i) => {
      const a = plusJours(fin, -(n - i) * large + 1), b = plusJours(a, large - 1), l = siennes.filter(v => v.jour >= a && v.jour <= b);
      return { de: a, a: b, secondes: somme(l, v => v.actif), visites: l.map(v => v.id) };
    }) };
  });
  return { large, lignes, max: Math.max(1, ...lignes.flatMap(l => l.cases.map(x => x.secondes))) };
}

/** À quel moment de la journée Capy s'ouvre, chez la personne : quatre moments pour le dire, huit tranches de trois heures pour le montrer. */
function moments(visites) {
  const l = Object.keys(MOMENTS).map((id, i) => ({ id, visites: visites.filter(v => Math.floor(v.heure / 6) === i).length }));
  const h = Array(24).fill(0); for (const v of visites) h[v.heure]++;
  const max = Math.max(...h), top = h.flatMap((x, i) => (x === max ? [i] : []));
  const tranches = Array.from({ length: 8 }, (_, i) => ({ de: i * 3, visites: h[i * 3] + h[i * 3 + 1] + h[i * 3 + 2] }));
  return { l, tranches, heure: max > 1 && top.length === 1 ? top[0] : null };
}

/** Où et sur quoi, en visites. Ce qui n'est pas noté n'est pas deviné : on dit combien de visites le savent. */
function ouEtQuoi(visites) {
  const compte = (l, cle, sous) => {
    const m = new Map();
    for (const v of l) { const o = m.get(cle(v)) ?? { id: cle(v), visites: 0, gens: new Set(), dedans: new Map() }, d = sous(v); o.visites++; o.gens.add(v.qui); if (d) o.dedans.set(d, (o.dedans.get(d) ?? 0) + 1); m.set(o.id, o); }
    return [...m.values()].sort((a, b) => b.visites - a.visites).map(({ dedans, gens, ...o }) => ({ ...o, gens: gens.size, dedans: [...dedans].map(([nom, n]) => ({ nom, visites: n })).sort((a, b) => b.visites - a.visites) }));
  };
  const situees = visites.filter(v => v.lieu), sues = visites.filter(v => v.support);
  return { sur: visites.length, lieuxConnus: situees.length, supportsConnus: sues.length,
    pays: compte(situees, v => v.lieu.pays, v => v.lieu.ville).map(({ dedans, ...o }) => ({ ...o, villes: dedans })),
    // Un modèle qui n'en dit pas plus que la sorte (« iPhone ») n'est pas un modèle
    supports: compte(sues, v => v.support.sorte, v => (v.support.nom.toLowerCase() === v.support.sorte.toLowerCase() ? null : v.support.nom)).map(({ dedans, ...o }) => ({ ...o, modeles: dedans })) };
}

function chiffres(visites) {
  const act = repartit(visites.flatMap(v => v.etapes));
  return { actif: somme(visites, v => v.actif), visites: visites.length, act, familles: parFamille(act) };
}

/**
 * @param {{ personnes: object[], visites: object[] }} donnees  personnes : { id, nom, look, espece, langue, tz, seul, accord } (accord false : rien n'est noté) ; visites : lignes de app_visits
 * @param {{ qui: string | null, jours: number, maintenant: number, masques?: Set<string> }} o  qui : null = tout le monde
 */
export function resume({ personnes, visites }, { qui = null, jours, maintenant, masques = new Set() }) {
  const tz = Object.fromEntries(personnes.map(p => [p.id, p.tz]));
  const toutes = visites.filter(v => !masques.has(v.user_id) && tz[v.user_id] !== undefined).map(v => lisVisite({ ...v, tz: tz[v.user_id] })).filter(v => v.etapes.length).sort((a, b) => a.at - b.at);
  // Des jours entiers, chez chacun : « 7 jours » = aujourd'hui et les six d'avant
  const debutDe = v => plusJours(chezElle(maintenant, v.tz).jour, 1 - jours);
  const dans = toutes.filter(v => v.jour >= debutDe(v));
  const de = l => l.filter(v => qui === null || v.qui === qui), ici = de(dans);

  return {
    personnes: personnes.filter(p => !masques.has(p.id)).map(p => {
      const l = dans.filter(v => v.qui === p.id), t = toutes.filter(v => v.qui === p.id);
      return { ...p, actif: somme(l, v => v.actif), visites: l.length, gouts: gouts(l), ignore: ignore(p, l, t), derniere: t.at(-1)?.at ?? null, dernierTz: t.at(-1)?.tz ?? null, dernierLieu: t.at(-1)?.lieu ?? null, dernierSupport: t.at(-1)?.support ?? null };
    }).sort((a, b) => b.actif - a.actif),
    chiffres: chiffres(ici), gouts: gouts(ici), bloque: bloque({ visites: ici, toutes: de(toutes), maintenant }),
    presence: presence(ici, personnes.filter(p => p.accord !== false && !masques.has(p.id) && (qui === null || p.id === qui)), jours, maintenant), moments: moments(ici), ou: ouEtQuoi(ici), lecons: lecons(ici, maintenant), exercices: exercices(ici), chemins: chemins(ici), visites: [...ici].reverse(), toutes: de(toutes).reverse(),
  };
}

/** « 1 h 12 », « 34 min », « 45 s » */
export function duree(s) {
  s = Math.round(s ?? 0);
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
}
