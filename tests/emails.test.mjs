// Les modèles d'emails collés dans Supabase (tools/emails.py) : images présentes, bon lien, rien d'oublié
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
const at = p => new URL(`../${p}`, import.meta.url);
const LIENS = { "reset-password": "{{ .RedirectTo }}?reset={{ .TokenHash }}", "confirm-signup": "{{ .ConfirmationURL }}", "password-changed": "https://grvdi243.github.io/Capy/" };

for (const [nom, lien] of Object.entries(LIENS)) test(`email ${nom}`, () => {
  const t = readFileSync(at(`supabase/emails/${nom}.html`), "utf8");
  assert.deepEqual([...t.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [lien]);
  for (const [, image] of t.matchAll(/https:\/\/grvdi243\.github\.io\/Capy\/(email\/[\w.-]+)/g)) assert.ok(existsSync(at(`public/${image}`)), image);
  assert.doesNotMatch(t, /\{\{[A-Z]+\}\}|clique/i);
  assert.doesNotMatch(t, /#fbf3e6|#17694f|#ffefc8/, "couleurs de l'ancien Capy");
});
test("email « nouvelle version » : ses images sont là", () => {
  const t = readFileSync(at("design/emails/nouvelle-version/email.html"), "utf8");
  for (const [, image] of t.matchAll(/src="(images\/[\w.-]+)"/g)) assert.ok(existsSync(at(`design/emails/nouvelle-version/${image}`)), image);
});
