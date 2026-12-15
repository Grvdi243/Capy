// ============================================================
//  Accès à Supabase : comptes + appels aux fonctions SQL (RPC).
//  Toute la logique du jeu (jauges, pièces, liaison) est côté serveur
//  dans supabase/schema.sql ; ici on ne fait qu'appeler.
// ============================================================
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../config.js";

export const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const PET_COOLDOWN_MS = 4000;
export const FEED_PER_WORD = 5;
export const COINS_PER_WORD = 2;

let client = null;

export async function init() {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

export async function signUp(email, password) {
  const { data, error } = await client.auth.signUp({ email, password });
  if (error) throw error;
  // Si la confirmation d'email est activée dans Supabase, il n'y a pas encore de session
  return Boolean(data.session);
}

export async function signIn(email, password) {
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  await client.auth.signOut();
}

async function rpc(fn, args) {
  const { data, error } = await client.rpc(fn, args);
  if (error) throw error;
  return data;
}

export const api = {
  state: () => rpc("get_state"),
  register: (name, learning) => rpc("register", { p_name: name, p_learning: learning }),
  createPair: () => rpc("create_pair"),
  joinPair: code => rpc("join_pair", { p_code: code }),
  choosePet: species => rpc("choose_pet", { p_species: species }),
  feed: correct => rpc("feed", { correct }),
  pet: () => rpc("pet"),
  progress: () => rpc("get_progress"),
  completeLesson: (lesson, good, total) => rpc("complete_lesson", { p_lesson: lesson, p_good: good, p_total: total }),
  createDuel: stake => rpc("create_duel", { p_stake: stake }),
  acceptDuel: id => rpc("accept_duel", { p_id: id }),
  declineDuel: id => rpc("decline_duel", { p_id: id }),
  duelPoint: id => rpc("duel_point", { p_id: id }),
  finishDuel: id => rpc("finish_duel", { p_id: id }),
};

// Canal temps réel PRIVÉ de la paire (policy sur realtime.messages, migration 003).
// Presence : savoir si l'autre a l'app ouverte. Broadcast : prévenir l'autre (invite, start, point…).
// Ce canal ne sert qu'à l'affichage : les pièces et le score officiel viennent des RPC.
export async function joinPairChannel(topic, { onOnline, onMessage }) {
  await client.realtime.setAuth(); // « Needed for Realtime Authorization » (doc Supabase Broadcast)
  const { data } = await client.auth.getSession();
  const me = data.session.user.id;
  const ch = client.channel(topic, { config: { private: true, presence: { key: me } } });
  ch.on("presence", { event: "sync" }, () => onOnline(Object.keys(ch.presenceState()).some(k => k !== me)))
    .on("broadcast", { event: "*" }, msg => onMessage(msg.event, msg.payload || {}))
    .subscribe(async (status, err) => {
      if (status === "SUBSCRIBED") await ch.track({ at: Date.now() });
      else if (err) console.warn("Realtime", status, err);
    });
  return {
    send: (event, payload = {}) => ch.send({ type: "broadcast", event, payload }),
    leave: () => client.removeChannel(ch),
  };
}
