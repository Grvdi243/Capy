// ============================================================
//  Edge Function `speech` : transcrit un essai de prononciation (carte « À toi de dire »).
//  POST multipart/form-data : audio (fichier, ≤ 250 Ko), course (lingala | espagnol | anglais).
//  1. claim_speech() est appelé AVEC LE JETON DE L'UTILISATEUR (en-tête Authorization) : non connecté → 401,
//     quota personnel ou global atteint → 429 (migration 022). Scribe n'est appelé qu'ensuite.
//  2. ElevenLabs Scribe (scribe_v3) → { text, words, left } : le texte entendu, ses mots avec la confiance
//     de Scribe (words : [{ w, p }], p = logprob), les essais restants du jour.
//  La note est calculée dans l'app (js/speech.js) : elle n'influe sur rien côté serveur.
//  Rien n'est gardé ni journalisé (ni audio, ni texte).
//  Secret : ELEVENLABS_STT_KEY (Edge Functions → Secrets ; jamais dans le front).
//  Déploiement : npx supabase functions deploy speech --no-verify-jwt --project-ref mevnzobjecijiajkbjny
//  (--no-verify-jwt : la vérification intégrée laisse passer les clés publishable, elle n'authentifie rien ;
//  c'est claim_speech qui refuse quiconque n'est pas connecté).
// ============================================================
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MAX_BYTES = 250 * 1024;
// La langue envoyée à Scribe. Le lingala n'existe pas chez Scribe : sans indication (ou avec « lin »)
// il écrit parfois en hindi ou en japonais ; le swahili (bantou, alphabet latin) donne la meilleure
// transcription à l'oreille (calibré le 20/12/2026 : 85 phrases sur 91 bien notées, js/speech.js).
const LANGS: Record<string, string> = { espagnol: "es", lingala: "sw", anglais: "en" };

const publishable = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default ?? Deno.env.get("SUPABASE_ANON_KEY")!;

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let audio: File | null = null, course = "";
  try {
    const form = await req.formData();
    const a = form.get("audio");
    audio = a instanceof File ? a : null;
    course = String(form.get("course") ?? "");
  } catch { return json({ error: "form" }, 400); }
  if (!audio || !audio.size || audio.size > MAX_BYTES || !/^(audio|video)\//.test(audio.type) || !(course in LANGS)) {
    return json({ error: "bad_request" }, 400);
  }

  // Le décompte, en tant que l'utilisateur (auth.uid() vient de son jeton)
  const user = createClient(Deno.env.get("SUPABASE_URL")!, publishable, {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: claim, error } = await user.rpc("claim_speech");
  if (error) return json({ error: "auth" }, 401);
  if (!claim?.ok) return json({ error: "quota", reason: claim?.reason ?? "mine", left: 0 }, 429);

  const body = new FormData();
  body.append("file", audio, "essai");
  body.append("model_id", "scribe_v3");
  body.append("tag_audio_events", "false");
  body.append("language_code", LANGS[course]);
  try {
    const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
      method: "POST",
      headers: { "xi-api-key": Deno.env.get("ELEVENLABS_STT_KEY")! },
      body,
    });
    if (!r.ok) {
      console.error("scribe", r.status); // jamais le contenu
      return json({ error: "scribe" }, 502);
    }
    const out = await r.json();
    // La confiance par mot : Scribe écrit juste un mot mal prononcé, mais avec moins d'assurance (js/speech.js)
    const words = (Array.isArray(out.words) ? out.words : [])
      .filter((x: { type?: string }) => x?.type === "word")
      .map((x: { text?: unknown; logprob?: unknown }) => ({ w: String(x.text ?? ""), p: Number(x.logprob ?? 0) }));
    return json({ text: String(out.text ?? ""), words, left: claim.left });
  } catch (e) {
    console.error("scribe", (e as Error).message);
    return json({ error: "scribe" }, 502);
  }
});
