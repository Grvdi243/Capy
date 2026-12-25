// Des visites inventées, pour voir le tableau de bord sans la base (?demo=1). Toujours les mêmes ; la page le dit.
import { visibleLessons } from "../../js/course.js";
import { COURSES } from "../../js/lessons.js";

const JOUR = 86_400_000;
export function exemple(maintenant) {
  let g = 20261225;
  const h = () => { g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const entre = (a, b) => Math.round(a + h() * (b - a)), tire = l => l[Math.floor(h() * l.length)];
  const personnes = [
    { id: "demo-a", nom: "Aline", langue: "espagnol", look: "renard-roux", espece: "chien", tz: "Europe/Brussels", gout: { lui: .75, lecon: .45, revue: .15, autre: .5 }, venues: .9, heures: [7, 8, 12, 20, 21, 22], sur: [{ telephone: "iPhone", ecran: "393x852@3" }], ou: [{ pays: "BE", ville: "Liège", rayon: 20 }, { pays: "BE", ville: "Liège", rayon: 20 }, { pays: "BE", ville: "Bruxelles", rayon: 10 }, { pays: "FR", ville: "Lille", rayon: 20 }] },
    { id: "demo-b", nom: "Bastien", langue: "lingala", look: "chat-gris", espece: "chat", tz: "Europe/Brussels", gout: { lui: .35, lecon: .85, revue: .6, autre: 0 }, venues: .7, parti: 4, heures: [12, 18, 19, 21], sur: [{ telephone: "Android", modele: "SM-S921B" }, { telephone: "ordinateur" }], ou: [{ pays: "BE" }, { pays: "BE", ville: "Namur", rayon: 20 }] },
    { id: "demo-c", nom: "Chloé", langue: "anglais", look: "caneton", espece: "capybara", tz: "America/Guayaquil", gout: { lui: .6, lecon: .2, revue: .05, autre: .85 }, venues: .5, heures: [16, 17, 22, 23], sur: [{ telephone: "iPhone", ecran: "390x844@3" }], ou: [{ pays: "EC", ville: "Quito", rayon: 20 }] },
  ];
  const visites = []; let n = 0;
  for (const p of personnes) {
    const lecons = visibleLessons(COURSES[p.langue]).map(l => l.id); let ou = 0;
    for (let d = 45; d >= (p.parti ?? 0); d--) for (let k = 0; k < (h() < p.venues ? entre(1, 3) : 0); k++) {
      const etapes = []; let t = 0;
      const pas = (e, a, plus = {}) => { etapes.push({ e, t, a, p: plus.p ?? 0, ...plus }); t += a + (plus.p ?? 0); };
      const chez = () => { const a = entre(15, 90), m = h() < p.gout.lui ? Math.round(a * (.5 + h() * .5)) : 0; pas("home", a, { m, ...(m && { g: { caresse: entre(1, 6), ...(h() < .5 && { nourrir: 1 }) } }) }); };
      const seance = (e, l) => {
        const taille = e === "quiz" ? entre(22, 26) : 13, dur = e === "quiz" && ou % 4 === 3, fin = dur ? h() < .3 : h() < .88, faits = fin ? taille : dur ? entre(8, 10) : entre(3, taille - 3);
        const x = Array.from({ length: faits }, (_, i) => { const s = e === "review" ? tire(["qcm", "tiles", "tiles", "pairs"]) : i < 5 ? "new" : i < 10 ? tire(["qcm", "qcm", "pairs"]) : i === 11 ? "scene" : tire(["tiles", "tiles", "drill", "qcm"]);
          return { i, k: s, s: { new: entre(3, 8), qcm: entre(4, 10), pairs: entre(12, 24), scene: entre(20, 45), drill: entre(8, 18), tiles: entre(10, 26) }[s], ...(h() < { new: 0, qcm: .14, pairs: .2, scene: 0, drill: .56, tiles: .32 }[s] && { r: 1 }) }; });
        pas(e, x.reduce((s, o) => s + o.s, 0), { l, n: taille, fini: fin, x });
        if (fin) { pas("end", entre(6, 18)); if (e === "quiz" && ou < lecons.length - 1) ou++; }
      };
      chez();
      if (h() < p.gout.lecon) { pas("lesson", entre(8, 40)); seance("quiz", lecons[ou]); chez(); }
      if (h() < p.gout.revue) { pas("savoir", entre(8, 30)); seance("review", null); chez(); } else if (h() < .22) { pas("savoir", entre(1, 3)); chez(); }
      if (h() < .4) { pas("shop", entre(15, 100)); if (h() < .4) pas("amenager", entre(20, 80)); chez(); }
      if (h() < p.gout.autre) { pas("spy", entre(20, 120), { p: entre(0, 40) }); chez(); }
      if (h() < p.gout.autre * .5) { pas("games", entre(8, 25)); if (h() < .7) { pas("duel", entre(70, 110)); pas("games", entre(3, 9)); } chez(); }
      const jour = new Date(maintenant - d * JOUR); jour.setHours(tire(p.heures), entre(0, 59), 0, 0);
      if (jour.getTime() < maintenant - 600_000) visites.push({ user_id: p.id, id: `d${++n}`, at: jour.getTime(), info: { ...p.sur[n % p.sur.length], lieu: p.ou[n % p.ou.length], ouverture: h() < .14 ? entre(6200, 9800) : entre(2300, 4600), etapes } });
    }
  }
  const sansAccord = { id: "demo-d", nom: "David", langue: "espagnol", look: "lemur-cendre", espece: "chien", tz: "Europe/Brussels", accord: false };
  return { personnes: [...personnes.map(({ gout, venues, heures, parti, sur, ou, ...p }) => p), sansAccord], visites, demo: true }; // eslint-disable-line no-unused-vars
}
