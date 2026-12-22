// ============================================================
//  Edge Function `notify` : envoie les notifications Web Push de Capy.
//  { kind: "tick" } : appelé par pg_cron toutes les 15 min (supabase/cron/notify_tick.sql), avec l'en-tête
//  x-cron-secret = CRON_SECRET. Demande à la base qui prévenir (claim_pushes, migration 018) et envoie.
//  { kind: "prank", user_id } : une farce vient d'arriver (déclencheur sur pranks, migration 032), même en-tête.
//  { kind: "test" } : une notification à tous les appareils de l'appelant (dépannage seulement,
//  plus de bouton dans l'app : à appeler avec le jeton d'un utilisateur connecté, vérifié ici).
//  Secrets à définir (Edge Functions → Secrets) : VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET (dans .env).
//  SUPABASE_URL et les clés Supabase sont fournies d'office. Déployée SANS « Verify JWT » (--no-verify-jwt) :
//  le cron n'a pas de jeton d'utilisateur ; chaque sorte vérifie elle-même qui appelle.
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

type Sub = { endpoint: string; p256dh: string; auth: string; lang: string; user_id?: string };
type Due = { user_id: string; kind: string; pet: string | null; species: string; partner: string | null; event: string | null; illness: string | null };

const TTL_HOURS: Record<string, number> = { urgent: 1, prank: 12 };

// Comparaison en temps constant (le secret du cron)
function sameSecret(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Le passage du cron : la base choisit (au plus une par personne), on envoie à tous ses appareils
async function tick() {
  const { data, error } = await admin.rpc("claim_pushes");
  if (error) throw error;
  return deliver((data ?? []) as Due[]);
}

// Une farce vient d'arriver chez cette personne (déclencheur de la migration 032) : tout de suite, ou rien
// (nuit, app ouverte, déjà vue) et le passage du cron s'en charge
async function prank(userId: string) {
  const { data, error } = await admin.rpc("claim_prank", { p_user: userId });
  if (error) throw error;
  return deliver(data ? [data as Due] : []);
}

async function deliver(list: Due[]) {
  if (!list.length) return { due: 0, sent: 0 };
  const { data: subs, error: e2 } = await admin.from("push_subscriptions")
    .select("endpoint, p256dh, auth, lang, user_id").in("user_id", list.map(d => d.user_id));
  if (e2) throw e2;
  let sent = 0;
  for (const d of list) {
    const mine = (subs ?? []).filter(s => s.user_id === d.user_id);
    const vars = { pet: d.pet, species: d.species, partner: d.partner, event: d.event, illness: d.illness };
    // une urgence ne vaut plus rien après 1 h, une farce dure 48 h (téléphone éteint : elle attend 12 h), le reste 3 h
    sent += await sendAll(mine, s => messageFor(d.kind, s.lang, vars), (TTL_HOURS[d.kind] ?? 3) * 3600);
  }
  return { due: list.length, sent };
}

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
    const { kind, user_id } = await req.json().catch(() => ({}));

    if (kind === "tick" || kind === "prank") {
      if (!sameSecret(req.headers.get("x-cron-secret") ?? "", Deno.env.get("CRON_SECRET") ?? "")) {
        return json({ error: "refusé" }, 401);
      }
      return json(kind === "prank" ? await prank(String(user_id)) : await tick());
    }

    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const user = token ? (await admin.auth.getUser(token)).data.user : null;
    if (!user) return json({ error: "pas connecté" }, 401);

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
