// ============================================================
//  Espionner : la caméra cachée chez l'autre (demande de Glady, 24/12/2026).
//  Conception : docs/superpowers/specs/2026-12-24-camera-cachee-design.md
//  Trois caméras : « droite » et « gauche », fixées en haut dans un coin, et « face », la vue normale de js/animals.js,
//  pour les coups de folie (mis en scène de face) et quand un meuble cache l'animal des deux coins.
//  Au coin, elle ne se déplace pas : elle tourne, avec un petit moteur, seulement quand il s'éloigne du centre.
//  On la tourne aussi du doigt (tourne) ; sans geste, elle revient sur lui.
//  Angles : lacet 0 = vers le fond (−z), positif = vers la droite ; site négatif = vers le bas.
//  Pur (sans three.js), testé par tests/cameras.test.mjs.
// ============================================================
const rad = d => d * Math.PI / 180;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

// Sa place (en valeur absolue de x : une à gauche, une à droite), dans chaque lieu. Haute et large : à 6 de haut,
// Glady la trouvait « beaucoup trop proche du sol » (24/12/2026)
const PLACES = {
  chat: { x: 6.8, y: 8.6, z: 5.6 },   // juste sous la charpente du salon : plus haut, les poutres bouchent l'image
  chien: { x: 7.2, y: 11, z: 7 },
  capybara: { x: 7, y: 11, z: 7 },
};
const PREFERE = { chat: "droite", chien: "droite", capybara: "gauche" }; // à la lagune, le palmier est à droite
export const NUMERO = { droite: 1, gauche: 2, face: 3 };

export const placeDe = (lieu, nom) => { const p = PLACES[lieu]; return { x: nom === "gauche" ? -p.x : p.x, y: p.y, z: p.z }; };

/** Son ouverture en hauteur (degrés) : 58 sur un téléphone, moins sur un écran large (sinon on verrait hors de la pièce).
 *  large (0 à 1) : une farce se joue à plusieurs, on élargit pour que tout le monde tienne. */
export const ouverture = (aspect, large = 0) => 2 * Math.atan(Math.min(Math.tan(rad(29)), .7 / aspect) * (1 + .4 * large)) * 180 / Math.PI;
const demiLargeur = (aspect, large = 0) => Math.atan(Math.tan(rad(ouverture(aspect, large) / 2)) * aspect);
// Sur un téléphone, il se tient un peu à gauche du milieu : les boutons sont à droite
const biais = aspect => (aspect < 1 ? Math.atan(.2 * Math.tan(demiLargeur(aspect))) : 0);

/** Jusqu'où elle peut tourner : jamais vers le côté sans décor, derrière nous. */
export function limites(nom, aspect, large = 0) {
  const demi = demiLargeur(aspect, large); // la moitié de ce qu'elle voit en largeur
  const vers = nom === "gauche" ? 1 : -1, a = vers * rad(4), b = vers * (rad(90) - demi);
  return { lacet: [Math.min(a, b), Math.max(a, b)], site: [rad(-68), rad(-12)] };
}
/** Dehors, le terrain s'arrête sur les côtés : plus elle regarde de côté, moins elle lève les yeux. */
export function plusHaut(lieu, lacet, aspect, large = 0) {
  if (lieu === "chat") return rad(-12);
  const k = borne((Math.abs(lacet) + demiLargeur(aspect, large) - rad(62)) / rad(16), 0, 1);
  return rad(-12) + (rad(-25 - ouverture(aspect, large) / 2) - rad(-12)) * k * k * (3 - 2 * k);
}

/** Les angles pour regarder un point depuis une place. */
export function vers(de, p) {
  const dx = p.x - de.x, dy = p.y - de.y, dz = p.z - de.z;
  return { lacet: Math.atan2(dx, -dz), site: Math.atan2(dy, Math.hypot(dx, dz)) };
}
/** La direction (vecteur unité) de deux angles. */
export const direction = ({ lacet, site }) => ({ x: Math.sin(lacet) * Math.cos(site), y: Math.sin(site), z: -Math.cos(lacet) * Math.cos(site) });

const CENTRE = .22;           // en part de la demi-image : il peut bouger d'autant sans que la caméra le suive
const RETOUR = 5;             // s sans geste : elle revient sur lui
const PATIENCE = 2;           // s caché avant de changer de caméra
const REPOS = 6;              // s au moins entre deux changements
const NOIR = .14;             // s : l'écran grésille déjà quand la vue change
const VU = .5;                // part de lui qu'on doit voir

/**
 * @param {{ lieu: string, calm?: boolean, prevenir?: (e: { type: "coupe" | "vue", nom: string }) => void }} o
 */
export function creerCameras({ lieu, calm = false, prevenir = () => {} }) {
  let nom = PREFERE[lieu], prochaine = null, noirA = 0;
  let angles = null, but = null, suit = false, vl = 0, vs = 0, aspect = .55;
  let geste = -Infinity, cacheDepuis = null, change = -Infinity, regardeA = 0, choisie = false, large = 0;

  const auCoin = () => nom !== "face";
  function installe(n) {
    nom = n; angles = but = null; vl = vs = 0; suit = false; cacheDepuis = null; geste = -Infinity;
    prevenir({ type: "vue", nom });
  }
  function passe(n, t) {
    if (n === nom || prochaine) return;
    change = t;
    if (calm) { installe(n); return; }
    prochaine = n; noirA = t + NOIR;
    prevenir({ type: "coupe", nom: n });
  }
  const dansLimites = a => { const l = limites(nom, aspect, large), lacet = borne(a.lacet, ...l.lacet); return { lacet, site: borne(a.site, l.site[0], plusHaut(lieu, lacet, aspect, large)) }; };
  // La meilleure caméra pour le voir : la préférée du lieu, l'autre coin, puis la face
  function meilleure(voit) {
    const a = PREFERE[lieu], b = a === "droite" ? "gauche" : "droite", va = voit(a), vb = voit(b);
    if (va >= VU && va >= vb) return a;
    if (vb >= VU) return b;
    return voit("face") >= VU ? "face" : va >= vb ? a : b;
  }

  return {
    get nom() { return nom; },
    get auCoin() { return auCoin(); },
    /** On regarde nous-mêmes ailleurs. */
    regarde: t => t - geste < RETOUR,
    /** Nouveau lieu (l'autre a changé d'animal) : tout repart. Pas encore connu (la pièce se charge) : rien. */
    demenage(l) { if (!l || l === lieu) return; lieu = l; prochaine = null; choisie = false; installe(PREFERE[l]); },
    /** L'image vient de s'allumer : elle regarde ailleurs, puis le cherche. */
    cherche() {
      if (calm || !auCoin()) return;
      const p = placeDe(lieu, nom);
      angles = dansLimites(vers(p, { x: -p.x * .5, y: 2.6, z: -5 })); vl = vs = 0; suit = true;
    },
    /** Le doigt glisse de dx, dy pixels (h : hauteur du cadre) : le décor reste sous le doigt. */
    tourne(dx, dy, h, t) {
      if (!auCoin() || !angles) return;
      const parPx = rad(ouverture(aspect)) / (h || 1);
      angles = dansLimites({ lacet: angles.lacet - dx * parPx / Math.cos(angles.site), site: angles.site + dy * parPx });
      vl = vs = 0; suit = true; geste = t;
    },
    /**
     * Une image. Renvoie la caméra du coin ({ place, dir, fov }), ou null : vue de face.
     * cible : le point de l'animal à suivre ; ampleur : voir ouverture (négative : elle se resserre sur un petit) ; face : la vue de face est nécessaire ; occupe : on touche l'animal ou un jouet
     * (rien ne change ni ne tourne) ; voit(nom) : la part de lui (0 à 1) qu'on verrait de cette caméra.
     * @param {number} t @param {number} dt
     * @param {{ cible: {x: number, y: number, z: number} | null, format: number, ampleur?: number, face?: boolean, occupe?: boolean, voit: (nom: string) => number }} o
     */
    image(t, dt, { cible, format, ampleur = 0, face = false, occupe = false, voit }) {
      aspect = format; large = ampleur;
      if (cible && !choisie) { choisie = true; const n = meilleure(voit); if (n !== nom) installe(n); change = t; }
      if (prochaine && t >= noirA) { const n = prochaine; prochaine = null; installe(n); }
      if (cible && !prochaine) {
        if (face) { cacheDepuis = null; passe("face", t); }
        else if (!occupe && t - geste >= RETOUR && t >= regardeA) {
          regardeA = t + .4;
          // De face faute de mieux : on retourne au coin dès qu'on l'y voit. Au coin : on en part s'il est caché.
          const ailleurs = nom === "face" ? meilleure(voit) !== "face" : voit(nom) < VU && meilleure(voit) !== nom;
          cacheDepuis = ailleurs ? cacheDepuis ?? t : null;
          if (ailleurs && t - cacheDepuis >= PATIENCE && t - change >= REPOS) passe(meilleure(voit), t);
        }
      }
      if (!auCoin()) return null;
      const place = placeDe(lieu, nom);
      if (cible) {
        const droit = vers(place, cible), la = dansLimites({ lacet: droit.lacet + biais(aspect) * (1 - large), site: droit.site });
        if (!but) { if (!suit || !angles) angles = la; but = la; } // première image de lui (sauf si on le cherche) : droit sur lui
        const ecart = Math.hypot((la.lacet - (but ?? angles).lacet) * Math.cos(la.site), la.site - (but ?? angles).site);
        if (ecart > CENTRE * demiLargeur(aspect, large)) suit = true;
        if (t - geste >= RETOUR && !occupe) {
          if (suit) { but = la; if (Math.hypot(la.lacet - angles.lacet, la.site - angles.site) < rad(.6)) suit = false; }
          if (calm) angles = but;
          else { // ressort amorti, sans dépassement ; plus vite s'il est loin
            const K = 7, loin = Math.hypot(but.lacet - angles.lacet, but.site - angles.site), max = .35 + 1.6 * loin;
            vl = borne(vl + ((but.lacet - angles.lacet) * K - vl * 2 * Math.sqrt(K)) * dt, -max, max);
            vs = borne(vs + ((but.site - angles.site) * K - vs * 2 * Math.sqrt(K)) * dt, -max, max);
            angles = { lacet: angles.lacet + vl * dt, site: angles.site + vs * dt };
          }
        } else vl = vs = 0;
      }
      angles ??= dansLimites(vers(place, { x: 0, y: .7, z: 0 }));
      return { place, dir: direction(angles), fov: ouverture(aspect, large) };
    },
  };
}
