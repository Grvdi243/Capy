// Remplace @supabase/supabase-js dans la partie de test (vite.config.mjs) : même forme, mais tout va à la
// base de l'ordinateur (base.mjs). Toujours connecté ; l'autre joueur n'est jamais en ligne.
export class FunctionsHttpError extends Error { constructor(context) { super("fonction absente"); this.context = context; } }
export const isAuthRetryableFetchError = () => false;

const DEHORS = "triche_deconnecte";
const session = () => (localStorage.getItem(DEHORS) ? null : { user: { id: "00000001-1111-1111-1111-111111111111" } });
const entrer = async () => { localStorage.removeItem(DEHORS); return { data: { session: session() }, error: null }; };
const rien = async () => ({ data: null, error: null });
const canal = { on: () => canal, subscribe: () => canal, track: rien, send: rien, presenceState: () => ({}) };

export const createClient = () => ({
  auth: {
    getSession: async () => ({ data: { session: session() }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signUp: entrer, signInWithPassword: entrer, verifyOtp: entrer, resetPasswordForEmail: rien, updateUser: rien, getUser: rien,
    signOut: async () => { localStorage.setItem(DEHORS, "1"); return { error: null }; },
  },
  async rpc(nom, args = {}) {
    const r = await fetch(`/__triche/rpc/${nom}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(args) });
    const corps = await r.json();
    if (!r.ok) return { data: null, error: new Error(corps.message) };
    if (nom !== "get_state" && nom !== "set_tz") window.dispatchEvent(new Event("triche:maj"));
    return { data: corps, error: null };
  },
  // Pas de note de prononciation ici : comme un quota atteint, les cartes se sautent d'elles-mêmes
  functions: { invoke: async nom => (nom === "lieu" ? { data: { lieu: { pays: "BE", ville: "Liège", rayon: 20 } }, error: null } : { data: null, error: new FunctionsHttpError(new Response('{"reason":"all"}', { status: 429 })) }) }, // `lieu` : toujours Liège
  storage: { from: () => ({ download: async () => ({ data: null, error: new Error("pas de stockage ici") }) }) },
  realtime: { setAuth: rien },
  channel: () => canal,
  removeChannel: rien,
});
