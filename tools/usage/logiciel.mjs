// Capy tracking installé sur l'ordinateur (installer.mjs) : ce que lance son icône. Un petit serveur, sur cet ordinateur seulement,
// et une fenêtre à lui ; la fenêtre fermée, tout s'arrête. Rien ne tourne en arrière-plan.
import { spawn } from "node:child_process";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { donne } from "./lecture.mjs";

const ici = import.meta.dirname, PAGE = join(ici, "page"), PORT = 5191, ADRESSE = `127.0.0.1:${PORT}`; // 5190 : npm run usage
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff" };

const serveur = createServer((req, res) => {
  // Un site qui ferait pointer son nom vers cet ordinateur n'obtient rien
  if (req.headers.host !== ADRESSE) { res.statusCode = 403; return res.end(); }
  const { pathname } = new URL(req.url, `http://${ADRESSE}`);
  if (pathname === "/__usage") return donne(req, res, join(ici, "question.sql"));
  let fichier; try { fichier = normalize(join(PAGE, pathname === "/" ? "index.html" : decodeURIComponent(pathname))); } catch { /* adresse illisible */ }
  if (!fichier?.startsWith(PAGE + sep) || !existsSync(fichier) || !statSync(fichier).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader("content-type", TYPES[extname(fichier)] ?? "application/octet-stream"); res.setHeader("cache-control", "no-cache");
  createReadStream(fichier).pipe(res);
});

function fenetre() {
  const navigateur = ["Google\\Chrome\\Application\\chrome.exe", "Microsoft\\Edge\\Application\\msedge.exe"]
    .flatMap(f => [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA].map(d => d && join(d, f))).find(f => f && existsSync(f));
  if (!navigateur) throw new Error("Ni Chrome ni Edge sur cet ordinateur.");
  // Son propre profil : la fenêtre est à lui, et sa fermeture se voit
  return spawn(navigateur, [`--app=http://${ADRESSE}/`, `--user-data-dir=${join(ici, "profil")}`, "--window-size=1180,860", "--no-first-run", "--no-default-browser-check", "--disable-background-mode", "--disable-sync"], { stdio: "ignore" });
}

// Déjà ouvert : une fenêtre de plus chez celui qui tourne, rien d'autre
serveur.once("error", e => { if (e.code !== "EADDRINUSE") throw e; fenetre().once("exit", () => process.exit()); });
serveur.listen(PORT, "127.0.0.1", () => fenetre().once("exit", () => process.exit()));
