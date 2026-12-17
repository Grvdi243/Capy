// ============================================================
//  Edge Function `notify` : envoie les notifications Web Push de Capy.
//  { kind: "test" } : une notification à tous les appareils de l'appelant (dépannage seulement,
//  plus de bouton dans l'app : à appeler avec le jeton d'un utilisateur connecté).
//  Secrets à définir (Edge Functions → Secrets) : VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (dans .env).
//  SUPABASE_URL et les clés Supabase sont fournies d'office. Garder « Verify JWT » activé.
// ============================================================
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import { messageFor } from "./messages.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  secretKeys.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);
webpush.setVapidDetails(
  "https://grvdi243.github.io/Capy/", // contact : l'adresse de l'app (pas d'email perso)
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

type Sub = { endpoint: string; p256dh: string; auth: string; lang: string };

// Envoie à une liste d'abonnements ; ceux que le service de push dit morts (404 / 410) sont effacés
async function sendAll(subs: Sub[], build: (s: Sub) => Record<string, string>, ttl = 3600) {
  let sent = 0;
  await Promise.all(subs.map(async s => {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(build(s)),
        { TTL: ttl, urgency: "normal" },
      );
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      else console.error("envoi raté", code, (e as Error).message);
    }
  }));
  return sent;
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: { user } } = await admin.auth.getUser(token);
    if (!user) return json({ error: "pas connecté" }, 401);
    const { kind } = await req.json().catch(() => ({}));

    if (kind === "test") {
      const { data: subs, error } = await admin.from("push_subscriptions")
        .select("endpoint, p256dh, auth, lang").eq("user_id", user.id);
      if (error) throw error;
      const sent = await sendAll(subs ?? [], s => messageFor("test", s.lang));
      return json({ sent });
    }
    return json({ error: "sorte inconnue" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});
