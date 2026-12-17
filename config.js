// ============================================================
//  Configuration Supabase (valeurs PUBLIQUES par conception)
//  Où les trouver : Supabase → Project Settings → API / API Keys
//  ⚠️ JAMAIS la clé "service_role" / "secret" ici : ce fichier est public.
// ============================================================

export const SUPABASE_URL = "https://mevnzobjecijiajkbjny.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_RKTENRgrKH1p4hsHyRqQ4w_NDQUvm7G";

// Clé publique VAPID des notifications (Web Push) : publique par conception.
// La clé privée va UNIQUEMENT dans les secrets de l'Edge Function `notify` (VAPID_PRIVATE_KEY), et dans .env.
export const VAPID_PUBLIC_KEY = "BPXYeWxJjrto4gp2mWaTPkTlZwfDyIIoMox-Q9BhXzJYXzYt9OuABHfkASGc6ZImyR2LOSoFqLfAv9UaccqgCRE";
