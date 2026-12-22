// Construit le site de relecture du lingala (design/relecture/build/) à partir de js/lessons.js :
//   node tools/build_relecture.mjs
// Le dossier est ensuite publié comme page privée (voir CLAUDE.md, « Site de relecture »).
// Un élément = un identifiant tiré de son texte : corrigé, il redevient « à relire » ; inchangé, il garde sa réponse.
import fs from "node:fs";
import { COURSES } from "../js/lessons.js";
import { canTile } from "../js/course.js";
import { VOICES, fnv1a, phraseUrl, wordUrl } from "../js/voice.js";
import { QUESTIONS, REFAITS } from "../design/relecture/questions.mjs";

const COURSE = "lingala", CHAPTER = 2, OUT = "design/relecture/build";
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/audio`, { recursive: true });

const { lessons, cast } = COURSES[COURSE];
const data = lessons.filter(l => l.chapter === CHAPTER).map((l, i) => {
  // Les voix de la leçon bout à bout dans un seul fichier ; chaque élément garde [voix, début, longueur]
  const parts = [];
  let at = 0;
  const clip = (voice, url) => {
    const b = fs.readFileSync(`public/${url}`);
    parts.push(b); at += b.length;
    return [voice, at - b.length, b.length];
  };
  const entry = (kind, fields) => {
    const redone = kind === "mot" || kind === "scene" ? REFAITS[fields.t] : undefined; // refait : un nouvel identifiant, donc à relire
    return { id: `${l.id}.${fnv1a([kind, ...Object.values(fields).flat(), ...(redone ? [redone] : [])].join("|"))}`, kind, ...fields, ...(redone ? { redone } : {}) };
  };
  const items = [
    ...(QUESTIONS[l.id] ?? []).map(q => (q.startsWith("? ") ? { ...entry("question", { t: q.slice(2) }), open: true } : entry("question", { t: q }))),
    entry("regle", { t: l.explain }),
    ...l.items.map(({ t, tr }) => ({ ...entry("mot", { t, tr }), audio: VOICES[COURSE].map(v => clip(v.name, canTile({ t }) ? phraseUrl(COURSE, t, v.id) : wordUrl(COURSE, t, v.id))) })),
    ...l.drills.map(d => entry("choix", { t: d.q, a: d.a, wrong: d.wrong })),
    ...l.scene.lines.map(s => ({ ...entry("scene", { t: s.t, tr: s.tr }), who: cast[s.who], audio: [clip(VOICES[COURSE].find(v => v.id === s.who).name, phraseUrl(COURSE, s.t, s.who))] })),
    { id: `${l.id}.libre`, kind: "libre", t: "Un mot à ajouter, une remarque sur toute la leçon ?" },
  ];
  if (new Set(items.map(x => x.id)).size !== items.length) throw new Error(`${l.id} : deux éléments identiques`);
  fs.writeFileSync(`${OUT}/audio/${l.id}.mp3`, Buffer.concat(parts));
  return { id: l.id, n: i + 1, title: l.title, where: l.scene.where, items };
});
fs.writeFileSync(`${OUT}/lecons.json`, `[\n${data.map(l => JSON.stringify(l)).join(",\n")}\n]\n`);
const logo = fs.readFileSync("design/logo/capy-logo.svg", "utf8").trim();
fs.writeFileSync(`${OUT}/index.html`, fs.readFileSync("design/relecture/index.html", "utf8").replace("<!--LOGO-->", () => logo));
console.log(`${data.length} leçons, ${data.flatMap(l => l.items).length} éléments → ${OUT}`);
