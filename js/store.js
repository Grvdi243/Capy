// ============================================================
//  Stockage de l'état du capybara.
//  - LocalStore    : sur ce téléphone seulement (si config.js est vide)
//  - SupabaseStore : partagé entre vos deux téléphones
//  Les deux exposent la même interface : load(), feed(n), pet()
//  et renvoient { hunger, love, xp, events: [{ name, kind, created_at }] }
//
//  Les règles du jeu (vitesse de baisse, gains) sont les MÊMES
//  que dans supabase/schema.sql : si tu en changes une, change l'autre.
// ============================================================
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../config.js";

export const RULES = {
  hungerPerHour: 2,   // le ventre se vide en ~50 h
  lovePerHour: 3,     // l'amour se vide en ~33 h
  feedPerWord: 5,     // chaque bonne réponse au quiz = +5 ventre
  petGain: 4,         // une caresse = +4 amour…
  petGainHungry: 2,   // …mais seulement +2 s'il a faim (ventre < 30)
  petCooldownMs: 4000,
};

const clamp = v => Math.max(0, Math.min(100, v));
const decay = (value, at, perHour, now = Date.now()) =>
  clamp(value - (perHour * (now - at)) / 3_600_000);

// ---------------- Mode local ----------------
class LocalStore {
  mode = "local";
  needsLogin = false;

  async init() {}

  _read() {
    const now = Date.now();
    return JSON.parse(localStorage.getItem("capy_state") || "null") || {
      hunger: 70, hunger_at: now, love: 70, love_at: now, xp: 0, events: [], last_pet: 0,
    };
  }
  _write(s) { localStorage.setItem("capy_state", JSON.stringify(s)); }
  _view(s) {
    return {
      hunger: decay(s.hunger, s.hunger_at, RULES.hungerPerHour),
      love: decay(s.love, s.love_at, RULES.lovePerHour),
      xp: s.xp,
      events: s.events,
    };
  }
  _event(s, kind) {
    s.events = [{ name: localStorage.getItem("name") || "Moi", kind, created_at: new Date().toISOString() }, ...s.events].slice(0, 5);
  }

  async load() { return this._view(this._read()); }

  async feed(correct) {
    const s = this._read();
    const n = Math.max(0, Math.min(correct, 20));
    const now = Date.now();
    s.hunger = clamp(decay(s.hunger, s.hunger_at, RULES.hungerPerHour, now) + n * RULES.feedPerWord);
    s.hunger_at = now;
    s.xp += n;
    this._event(s, "feed");
    this._write(s);
    return this._view(s);
  }

  async pet() {
    const s = this._read();
    const now = Date.now();
    if (now - s.last_pet < RULES.petCooldownMs) return this._view(s);
    const hunger = decay(s.hunger, s.hunger_at, RULES.hungerPerHour, now);
    s.love = clamp(decay(s.love, s.love_at, RULES.lovePerHour, now) + (hunger < 30 ? RULES.petGainHungry : RULES.petGain));
    s.love_at = now;
    s.last_pet = now;
    this._event(s, "pet");
    this._write(s);
    return this._view(s);
  }
}

// ---------------- Mode partagé (Supabase) ----------------
class SupabaseStore {
  mode = "supabase";
  needsLogin = true;
  me = null;

  async init() {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    this.client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data } = await this.client.auth.getSession();
    if (data.session) await this._loadMe(data.session.user.id);
  }

  async _loadMe(userId) {
    const { data, error } = await this.client.from("members").select("name, deck").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Ce compte n'est pas encore membre (table members).");
    this.me = data;
    this.needsLogin = false;
  }

  async login(email, password) {
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await this._loadMe(data.user.id);
  }

  async logout() {
    await this.client.auth.signOut();
    this.me = null;
    this.needsLogin = true;
  }

  async _rpc(fn, args) {
    const { data, error } = await this.client.rpc(fn, args);
    if (error) throw error;
    return { ...data, events: data.events || [] };
  }

  load() { return this._rpc("get_capybara"); }
  feed(correct) { return this._rpc("feed", { correct }); }
  pet() { return this._rpc("pet"); }
}

export const store = SUPABASE_URL && SUPABASE_ANON_KEY ? new SupabaseStore() : new LocalStore();
