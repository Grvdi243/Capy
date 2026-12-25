// Installe Capy tracking sur cet ordinateur (Windows) : npm run usage:installer. À relancer pour le mettre à jour, fenêtre fermée.
// Le logiciel ne dépend plus de ce dossier : tout est copié dans %LOCALAPPDATA%\Programs\Capy tracking, avec une icône sur le Bureau
// et une dans le menu Démarrer. Pour l'enlever : supprimer ce dossier et ces deux raccourcis.
import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import react from "@vitejs/plugin-react";
import { build } from "vite";

const ici = import.meta.dirname, racine = join(ici, "../.."), cible = join(process.env.LOCALAPPDATA, "Programs", "Capy tracking");
const commun = { configFile: false, root: ici, publicDir: false, logLevel: "warn" };

// Ses réglages (comptes masqués) sont dans « profil », qu'on ne touche pas
mkdirSync(cible, { recursive: true });
rmSync(join(cible, "page"), { recursive: true, force: true });
await build({ ...commun, base: "/", plugins: [react()], build: { outDir: join(cible, "page"), emptyOutDir: true, chunkSizeWarningLimit: 2000 } });
cpSync(join(racine, "public/compagnons"), join(cible, "page/compagnons"), { recursive: true });
await build({ ...commun, build: { ssr: "logiciel.mjs", outDir: cible, emptyOutDir: false, rolldownOptions: { output: { entryFileNames: "logiciel.mjs" } } } });
copyFileSync(join(ici, "question.sql"), join(cible, "question.sql"));
copyFileSync(join(racine, "design/logo/tracking/capy-tracking.ico"), join(cible, "capy-tracking.ico"));

// conhost --headless : node tourne sans fenêtre noire
execFileSync("powershell", ["-NoProfile", "-Command", `
$ErrorActionPreference = 'Stop'
$sh = New-Object -ComObject WScript.Shell
foreach ($d in [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs')) {
  $l = $sh.CreateShortcut((Join-Path $d 'Capy tracking.lnk'))
  $l.TargetPath = "$env:SystemRoot\\System32\\conhost.exe"
  $l.Arguments = '--headless "' + $env:CT_NODE + '" "' + $env:CT_DOSSIER + '\\logiciel.mjs"'
  $l.WorkingDirectory = $env:CT_DOSSIER
  $l.IconLocation = $env:CT_DOSSIER + '\\capy-tracking.ico,0'
  $l.Description = 'Capy tracking'
  $l.Save()
}`], { stdio: "inherit", env: { ...process.env, CT_NODE: process.execPath, CT_DOSSIER: cible } });
console.log(`✓ Capy tracking installé : ${cible}`);
