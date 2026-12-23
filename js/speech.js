// ============================================================
//  Prononciation notée (carte « À toi de dire ») : ce que ElevenLabs Scribe a entendu face à la
//  phrase attendue. Logique pure, testée (tests/speech.test.mjs). La note est à part : elle ne
//  touche ni la réussite de la leçon ni les pièces.
//  Une règle par langue (spec docs/superpowers/specs/2026-12-20-prononciation-design.md) :
//  - espagnol : Scribe est exact, donc mot pour mot (accents ignorés, pas le ñ : « ano » ≠ « año ») ;
//  - anglais : exact aussi ; une contraction est un seul mot (« I'm »), les chiffres de Scribe (« $20 »)
//    sont remis en lettres (js/anglais.js) ; la forme longue (« I am ») vient des variantes de la phrase ;
//  - lingala : Scribe ne connaît pas la langue et transcrit à l'oreille (« Uzali » pour « Ozali »,
//    « mponayo » pour « mpo na yo ») : on compare les lettres, après une normalisation phonétique.
// ============================================================
import { numbersInWords } from "./anglais.js";

// Les langues qui ont la carte (retirer « lingala » ici si sa note se révèle trop approximative)
export const SPEECH_COURSES = ["espagnol", "lingala", "anglais"];
// Lingala : un mot est compris si ses lettres (après normalisation phonétique) sont toutes retrouvées
// à leur place, sans lettre collée en trop ; une lettre de travers est tolérée à partir de LONG_WORD
// lettres, sauf au début du mot. Les préfixes (na-, o-, a-, e-) restent stricts : « Ozali » n'est pas « Nazali », c'est ce
// que la leçon enseigne. Calibré le 20/12/2026 sur les 91 phrases lingala lues par les voix de l'app.
const LONG_WORD = 6;
const VOWEL = /[aeo]/;
// Les HEAD premières lettres d'un mot portent la grammaire (na-, o-, to-, ba-…) : jamais de tolérance
const HEAD = 2; // après normalisation, i et u sont devenus e et o

// Ce qui sépare deux mots ; en anglais l'apostrophe est dans le mot (rule.whole : « I'm », « o'clock »)
const breaks = rule => (rule.whole ? /[-–—/]/g : /['’\-–—/]/g);
const words = (s, rule) => (rule.read ? rule.read(s) : s).normalize("NFC").toLowerCase()
  .replace(breaks(rule), " ")
  .replace(/[^\p{L}\p{N}\s]/gu, "")
  .split(/\s+/).filter(Boolean);

// Les mots tels qu'affichés (écriture d'origine, sans ponctuation collée)
const shown = (s, rule) => s.normalize("NFC").replace(breaks(rule), " ")
  .split(/\s+/).map(w => w.replace(rule.whole ? /[^\p{L}\p{N}'’]/gu : /[^\p{L}\p{N}]/gu, "")).filter(Boolean);

// Accents retirés, sauf le tilde du ñ
const unaccentEs = w => w.replace(/ñ/g, "\u0001").normalize("NFD").replace(/\p{M}/gu, "").replace(/\u0001/g, "ñ");

// Lingala : ce qui se confond à l'oreille de Scribe se ramène à une même écriture
// (Uzali / Ozali, Ndenge / Ndege, ngai / ngay, mayi / may, Okoya / Ukoja, h muet, lettres doublées)
export function phonetic(s) {
  return s.normalize("NFC").toLowerCase()
    .replace(/ɛ/g, "e").replace(/ɔ/g, "o")
    .normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[^a-z]/g, "")
    .replace(/h/g, "").replace(/j/g, "y")
    .replace(/yi/g, "i").replace(/y(?![aeiou])/g, "i")
    .replace(/u/g, "o").replace(/i/g, "e")
    .replace(/n(?=[gdkt])/g, "").replace(/m(?=[bp])/g, "")
    .replace(/(.)\1+/g, "$1");
}

// Une suite de mots → lettres phonétiques séparées par « _ » (début et fin compris), une lettre
// identique à la précédente étant retirée même d'un mot à l'autre en lingala (« Yaka awa » se dit
// « Yakawa ») ; jamais en espagnol (« perro » n'est pas « pero »).
// Chaque lettre garde le numéro de son mot (k).
function spell(list, rule) {
  const out = [{ c: "_", k: -1 }];
  let last = "";
  list.forEach((w, k) => {
    for (const c of rule.norm(w)) if (c !== last || !rule.elide) { out.push({ c, k }); last = c; }
    if (out[out.length - 1].c !== "_") out.push({ c: "_", k: -1 });
  });
  return out;
}

// Mots attendus face à ce qui a été entendu → compris (true) ou non, par mot attendu.
// Alignement des lettres au moindre coût (distance d'édition) : une limite de mot « _ » coûte peu
// (Scribe colle ou coupe les mots à sa façon), une lettre beaucoup. Ce qui est entendu avant ou après,
// en mots séparés (« Matondo, »), est gratuit ; une lettre collée à un mot attendu (« Nazali » pour
// « Azali ») lui compte comme une faute. Une voyelle avalée entre deux voyelles (« Bazali awa » dit
// « Bazaliwa ») est tolérée : c'est l'élision du lingala parlé.
// rule : { norm, long, elide } : l'écriture comparée, la longueur de mot à partir de laquelle une
// lettre de travers est tolérée (Infinity : jamais), l'élision des voyelles permise ou non.
// doubt : pour chaque mot entendu, Scribe n'en était pas sûr (voir SURE_LOGPROB) ; un mot attendu qui
// s'aligne sur une lettre d'un mot douteux n'est pas compris.
function wordsOk(expected, heard, rule, doubt = []) {
  const a = spell(expected, rule), b = spell(heard, rule);
  const n = a.length, m = b.length;
  const del = x => (x.c === "_" ? 0.3 : 1);
  const ins = y => (y.c === "_" ? 0.3 : 1);
  const sub = (x, y) => (x.c === y.c ? 0 : x.c === "_" || y.c === "_" ? 1.3 : 1);
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity));
  // Début libre, mais seulement au début d'un mot entendu (après un « _ »)
  for (let j = 0; j <= m; j++) dp[0][j] = j === 0 || b[j - 1].c === "_" ? 0 : dp[0][j - 1] + ins(b[j - 1]);
  for (let i = 1; i <= n; i++) {
    dp[i][0] = dp[i - 1][0] + del(a[i - 1]);
    for (let j = 1; j <= m; j++)
      dp[i][j] = Math.min(dp[i - 1][j - 1] + sub(a[i - 1], b[j - 1]), dp[i - 1][j] + del(a[i - 1]), dp[i][j - 1] + ins(b[j - 1]));
  }
  // Fin libre, elle aussi à une limite de mot entendu
  let end = m;
  for (let j = 0; j < m; j++) if (j > 0 && b[j - 1].c === "_" && dp[n][j] < dp[n][end]) end = j;
  const found = new Array(n).fill(false), deleted = new Array(n).fill(false);
  const alignedTo = new Array(m).fill(-1), inserted = [];
  for (let i = n, j = end; i > 0 || j > 0;) {
    if (i === 0) { if (dp[0][j] === 0) break; inserted.push(j - 1); j--; continue; }
    if (j > 0 && dp[i][j] === dp[i - 1][j - 1] + sub(a[i - 1], b[j - 1])) {
      found[i - 1] = a[i - 1].c === b[j - 1].c; alignedTo[j - 1] = a[i - 1].k; i--; j--;
    } else if (dp[i][j] === dp[i - 1][j] + del(a[i - 1])) { deleted[i - 1] = true; i--; }
    else { inserted.push(j - 1); j--; }
  }
  const misses = new Array(expected.length).fill(0), size = new Array(expected.length).fill(0);
  const headMiss = new Array(expected.length).fill(false), pos = a.map(() => 0);
  a.forEach((x, i) => {
    if (x.k < 0) return;
    pos[i] = size[x.k]++;
    if (found[i]) return;
    // Élision : voyelle de bord de mot avalée entre deux voyelles
    const prev = a.slice(0, i).reverse().find(y => y.k >= 0), next = a.slice(i + 1).find(y => y.k >= 0);
    const first = !prev || prev.k !== x.k, last = !next || next.k !== x.k;
    const elided = rule.elide && deleted[i] && VOWEL.test(x.c)
      && ((first && prev && VOWEL.test(prev.c)) || (last && next && VOWEL.test(next.c)));
    if (elided) return;
    misses[x.k]++;
    if (pos[i] < HEAD) headMiss[x.k] = true;
  });
  // Une lettre entendue en trop compte pour le mot attendu auquel elle est collée (même mot entendu)
  for (const j of inserted) {
    if (b[j].c === "_") continue;
    let l = j, r = j, k = -1;
    while (k < 0 && (l >= 0 || r < m)) {
      if (l >= 0) { if (b[l].c === "_") l = -1; else if (alignedTo[l] >= 0) k = alignedTo[l]; else l--; }
      if (k < 0 && r < m) { if (b[r].c === "_") r = m; else if (alignedTo[r] >= 0) k = alignedTo[r]; else r++; }
    }
    if (k >= 0) { misses[k]++; headMiss[k] = true; } // collée : au début ou à la fin, jamais tolérée
  }
  const unsure = new Array(expected.length).fill(false);
  b.forEach((y, j) => { if (y.k >= 0 && doubt[y.k] && alignedTo[j] >= 0) unsure[alignedTo[j]] = true; });
  return size.map((len, k) => !unsure[k] && (misses[k] === 0 || (len >= rule.long && misses[k] === 1 && !headMiss[k])));
}

// Espagnol : Scribe est exact, aucune lettre de travers n'est tolérée (« pero » n'est pas « perro ») ;
// les limites de mots restent souples (« Adónde » entendu « A dónde »). Mais Scribe corrige d'office
// un mot mal prononcé vers le bon mot : il l'écrit juste, avec moins d'assurance. Un mot entendu
// sous SURE_LOGPROB n'est donc pas compris. Calibré le 21/12/2026 sur 22 phrases : voix natives de
// l'app entre 0 et −0,09 ; les mêmes lues à la française, −0,36 à −1,09 sur les mots hésitants.
// Lingala : pas de seuil (sure: false), Scribe ne connaît pas la langue et doute de tout.
const SURE_LOGPROB = -0.3;
const RULES = {
  espagnol: { norm: w => unaccentEs(w).replace(/[^\p{L}]/gu, ""), long: Infinity, elide: false, sure: true },
  anglais: { norm: w => w.replace(/[^\p{L}]/gu, ""), long: Infinity, elide: false, sure: true, whole: true, read: numbersInWords },
  lingala: { norm: phonetic, long: LONG_WORD, elide: true, sure: false },
};

// Les mots entendus, chacun marqué douteux ou non (conf : les mots de Scribe et leur logprob)
function heardWords(heard, conf, rule) {
  if (!rule.sure || !conf?.length) return { list: words(heard, rule), doubt: [] };
  const list = [], doubt = [];
  for (const { w, p } of conf) for (const x of words(w, rule)) { list.push(x); doubt.push(p < SURE_LOGPROB); }
  return { list, doubt };
}

function scoreOne(course, heard, expected, conf) {
  const rule = RULES[course] ?? RULES.espagnol;
  const show = shown(expected, rule);
  const h = heardWords(heard, conf, rule);
  const ok = wordsOk(words(expected, rule), h.list, rule, h.doubt);
  const good = ok.filter(Boolean).length;
  return {
    score: ok.length ? Math.round((10 * good) / ok.length) : 0,
    words: show.map((w, i) => ({ w, ok: Boolean(ok[i]) })),
  };
}

// heard : le texte de Scribe ; expected : la phrase de l'exercice ; alts : ses variantes acceptées ;
// conf : les mots de Scribe avec leur confiance, [{ w, p }] (p = logprob), facultatif
/** @param {{ w: string, p: number }[] | null | undefined} [conf] */
export function scoreSpeech(course, heard, expected, alts = [], conf = null) {
  return [expected, ...alts].map(e => scoreOne(course, heard ?? "", e, conf))
    .reduce((best, r) => (r.score > best.score ? r : best));
}
