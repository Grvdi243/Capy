// ============================================================
//  Où passe leur temps : le chronomètre d'une visite (spec 2026-12-25-usage). Il ne connaît que des noms d'écran,
//  des secondes et des exercices : jamais ce qu'on tape. Branché sur la page par src/lib/usage.ts, seulement après
//  un oui ; lu par le tableau de bord (npm run usage). Logique pure, testée par tests/usage.test.mjs.
//  Une étape : { e écran, t seconde de départ, a secondes actives, p téléphone posé }, et selon l'écran
//    m avec lui (accueil), g gestes · l leçon, n exercices, fini, x [{ i place, k sorte, s secondes, r ratés }] · rc page rechargée
// ============================================================
export const POSE = 60_000;       // sans toucher l'écran pendant ce temps : le téléphone est posé
export const AVEC_LUI = 20_000;   // un toucher de la scène : on est avec l'animal
export const DEHORS = 600_000;    // parti plus longtemps : ce sera une autre visite
const TROU = 15_000;              // un battement arrive toutes les 5 s : au-delà, l'appareil dormait
const ETAPES = 250, EXERCICES = 60;

/**
 * @param {{ maintenant: () => number, heure: () => number, nouvelId: () => string, infos: object, garde: (visite: object) => void, reprise?: object | null, nouvelle?: () => void }} o
 *   maintenant : une montre qui ne recule jamais (performance.now) ; heure : Date.now ; garde : ranger la visite sur l'appareil ;
 *   reprise : la visite rangée par la page d'avant ; nouvelle : une visite commence (aussi au retour, l'app restée ouverte)
 */
export function creerUsage({ maintenant, heure, nouvelId, infos, garde, reprise = null, nouvelle = () => {} }) {
  let visite = null, etape = null, exo = null, dernier = maintenant(), touche = dernier, avecLui = -Infinity, cachee = false, partie = 0;
  let rechargee = false;
  if (reprise && heure() - reprise.vu >= 0 && heure() - reprise.vu < DEHORS && Array.isArray(reprise.info?.etapes)) { visite = reprise; rechargee = true; }

  const neuve = () => { visite = { id: nouvelId(), debut: heure(), vu: heure(), rev: 0, info: { ...infos, etapes: [] } }; nouvelle(); };
  // Ce qui s'est écoulé depuis le dernier appel, versé à l'étape en cours
  function avance() {
    const ici = maintenant(), de = dernier; dernier = ici;
    if (cachee || !etape || ici <= de || ici - de > TROU) return;
    const actif = Math.max(0, Math.min(ici, touche + POSE) - de);
    etape.a += actif; etape.p += ici - de - actif;
    if (etape.e === "home") etape.m += Math.max(0, Math.min(ici, avecLui, touche + POSE) - de);
    if (exo) exo.s += actif;
  }
  function range() { if (!visite || !etape) return; visite.vu = heure(); visite.rev++; garde(rend()); }
  function ouvre(e) {
    exo = null;
    const t = Math.max(0, heure() - visite.debut);
    etape = { e, t, a: 0, p: 0, m: 0 };
    if (rechargee) { etape.rc = 1; rechargee = false; }
    if (visite.info.etapes.length < ETAPES) visite.info.etapes.push(etape); // au-delà : comptée nulle part
  }
  const s = ms => Math.round(ms / 1000);
  /** La visite telle qu'elle part : en secondes, sans les champs vides. */
  function rend() {
    if (!visite) return null;
    const etapes = visite.info.etapes.map(o => {
      if (o.pret) return o; // vient de la page d'avant : déjà en secondes
      const { e, t, a, p, m, g, l, n, fini, x, rc } = o;
      return { e, t: s(t), a: s(a), p: s(p), ...(e === "home" && m ? { m: Math.min(s(m), s(a)) } : {}), ...(g && { g }), ...(n !== undefined && { l, n, fini, x: x.map(({ i, k, s: d, r }) => ({ i, k, s: s(d), ...(r && { r }) })) }), ...(rc && { rc }) };
    }).map(({ pret, ...o }) => o); // eslint-disable-line no-unused-vars
    return { id: visite.id, debut: visite.debut, vu: visite.vu, rev: visite.rev, info: { ...visite.info, etapes } };
  }
  if (visite) for (const e of visite.info.etapes) e.pret = true;

  return {
    rend,
    /** L'écran montré. Le même : rien. */
    ecran(e) {
      if (etape?.e === e) return;
      avance();
      if (!visite) neuve();
      ouvre(e); touche = maintenant();
      range();
    },
    bat() { avance(); },
    /** On a touché l'écran ; surLui : dans la scène de son animal. */
    touche(surLui = false) { avance(); touche = maintenant(); if (surLui) avecLui = touche + AVEC_LUI; },
    /** Nourrir, soigner, caresser. */
    geste(nom) {
      if (etape?.e !== "home") return;
      this.touche(true);
      etape.g = { ...etape.g, [nom]: (etape.g?.[nom] ?? 0) + 1 };
    },
    /** Une leçon ou une révision commence ; l : sa leçon, n : combien d'exercices, c : ses erreurs refaites. */
    seance({ l, n }) { if (etape && (etape.e === "quiz" || etape.e === "review") && !etape.x) Object.assign(etape, { l, n, fini: false, x: [] }); },
    exercice(i, k) {
      if (!etape?.x || exo?.i === i) return;
      avance();
      exo = { i, k, s: 0, r: 0 };
      if (etape.x.length < EXERCICES) etape.x.push(exo);
    },
    rate() { if (exo) exo.r++; },
    fini() { if (etape?.x) { avance(); etape.fini = true; } },
    /** L'app passe à l'arrière-plan, ou revient. Longtemps dehors : une autre visite. */
    cache(on) {
      if (on === cachee) return;
      if (on) { avance(); cachee = true; partie = heure(); range(); return; }
      cachee = false; dernier = touche = maintenant(); avecLui = -Infinity;
      if (visite && etape && heure() - partie >= DEHORS) { const e = etape; neuve(); delete visite.info.ouverture; ouvre(e.e); if (e.x) { Object.assign(etape, { l: e.l, n: e.n, fini: false, x: [] }); } range(); }
    },
    /** Un détail de la visite : { ouverture } en ms, { lieu }… Une seule fois chacun. id : arrivé trop tard pour cette visite, il est perdu. */
    detail(champs, id = visite?.id) { if (visite && visite.id === id) for (const [k, v] of Object.entries(champs)) visite.info[k] ??= v; },
    garde() { avance(); range(); },
  };
}
