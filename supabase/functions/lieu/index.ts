// ============================================================
//  Edge Function `lieu` : d'où vient cette visite (pays, ville estimée), pour qui l'a accepté (migration 051).
//  POST sans corps. claim_lieu() est appelé AVEC LE JETON DE L'UTILISATEUR : pas connecté → 401 ; pas d'accord, ou une
//  recherche il y a moins de 2 minutes → { lieu: null }. L'adresse IP va à GeoJS (données MaxMind GeoLite), seule, sans
//  rien qui dise qui c'est ; elle n'est ni gardée ni journalisée. En cas de doute ou de panne : { lieu: null }.
//  Changer de service = changer cette fonction, pas l'app.
//  Déploiement : npx supabase functions deploy lieu --no-verify-jwt --project-ref mevnzobjecijiajkbjny
//  (--no-verify-jwt : comme `speech`, c'est claim_lieu qui refuse quiconque n'est pas connecté).
// ============================================================
import { createClient } from "npm:@supabase/supabase-js@2";
import { adresse, lieuDe } from "./lieu.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const publishable = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default ?? Deno.env.get("SUPABASE_ANON_KEY")!;

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const user = createClient(Deno.env.get("SUPABASE_URL")!, publishable, {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: permis, error } = await user.rpc("claim_lieu");
  if (error) return json({ error: "auth" }, 401);
  const ip = adresse(req.headers.get("x-forwarded-for"));
  if (!permis || !ip) { if (permis) console.error("lieu: pas d'adresse"); return json({ lieu: null }); }
  try {
    const r = await fetch(`https://get.geojs.io/v1/ip/geo/${encodeURIComponent(ip)}.json`, { signal: AbortSignal.timeout(3000) });
    if (!r.ok) { console.error("lieu", r.status); return json({ lieu: null }); }
    return json({ lieu: lieuDe(await r.json()) });
  } catch (e) {
    console.error("lieu", (e as Error).name); // jamais le message : il peut citer l'adresse
    return json({ lieu: null });
  }
});
