// Textes des notifications (fr / es selon la langue de l'interface du destinataire, jamais mélangées).
// Le titre ne répète jamais « Capy » : iOS ajoute déjà « from Capy » sous le titre (non modifiable).
// L'animal parle à la 1re personne ; le titre est son nom (ou « Ton chat » s'il n'en a pas).
// Plusieurs phrases par sorte, tirées au hasard, pour ne pas lire la même chaque jour.
// {pet} = nom de l'animal, {partner} = prénom de l'autre.
// Module pur, partagé par l'Edge Function (Deno) et les tests (node --test tests/notify.test.mjs).
export const TEXTS = {
  test: {
    fr: { title: "C'est prêt !", body: ["Les notifications marchent ! Je te préviendrai quand on aura besoin de toi."] },
    es: { title: "¡Listo!", body: ["¡Las notificaciones funcionan! Te avisaré cuando te necesitemos."] },
  },
  hungry: {
    fr: { title: "{pet}", body: ["J'ai le ventre qui gargouille… tu me donnes à manger ?", "Ma gamelle est vide. Tu viens ?",
                                 "J'ai faim ! Une petite leçon et on mange ?"] },
    es: { title: "{pet}", body: ["Me suena la barriga… ¿me das de comer?", "Mi plato está vacío. ¿Vienes?",
                                 "¡Tengo hambre! ¿Una lección rapidita y comemos?"] },
  },
  lonely: {
    fr: { title: "{pet}", body: ["Tu m'as oublié ? Viens me faire un câlin.", "Je m'ennuie tout seul ici…",
                                 "Une caresse, juste une ?"] },
    es: { title: "{pet}", body: ["¿Te olvidaste de mí? Ven a darme un abrazo.", "Me aburro solito aquí…",
                                 "¿Una caricia, solo una?"] },
  },
  sick: {
    fr: { title: "{pet}", body: ["Je ne me sens pas bien du tout… viens vite.", "Je suis malade. J'ai besoin de toi."] },
    es: { title: "{pet}", body: ["No me siento nada bien… ven rápido.", "Estoy enfermo. Te necesito."] },
  },
  sick_fever: {
    fr: { title: "{pet}", body: ["J'ai de la fièvre… j'ai trop chaud et je n'ai plus faim. Tu viens me soigner ?",
                                 "Je suis tout chaud et tout mou. Je crois que j'ai de la fièvre.",
                                 "J'ai de la fièvre. Je reste couché en t'attendant."] },
    es: { title: "{pet}", body: ["Tengo fiebre… tengo mucho calor y ya no tengo hambre. ¿Vienes a curarme?",
                                 "Estoy calientito y sin fuerzas. Creo que tengo fiebre.",
                                 "Tengo fiebre. Me quedo acostado esperándote."] },
  },
  urgent: {
    fr: { title: "{pet}", body: ["Au secours, viens vite !"] },
    es: { title: "{pet}", body: ["¡Socorro, ven rápido!"] },
  },
  urgent_rain: {
    fr: { title: "{pet}", body: ["Il pleut et je suis trempé ! Viens m'abriter !"] },
    es: { title: "{pet}", body: ["¡Llueve y estoy empapado! ¡Ven a cubrirme!"] },
  },
  urgent_curtain: {
    fr: { title: "{pet}", body: ["Je suis coincé en haut du rideau ! Au secours !"] },
    es: { title: "{pet}", body: ["¡Me quedé atrapado arriba de la cortina! ¡Socorro!"] },
  },
  urgent_wasps: {
    fr: { title: "{pet}", body: ["Des guêpes me tournent autour ! Aide-moi !"] },
    es: { title: "{pet}", body: ["¡Unas avispas me rodean! ¡Ayúdame!"] },
  },
  note: {
    fr: { title: "{partner} t'a écrit", body: ["Un avion en papier s'est posé chez moi. C'est pour toi !", "Une lettre est tombée du ciel. Viens vite l'ouvrir !"] },
    es: { title: "{partner} te escribió", body: ["Un avión de papel aterrizó en mi casa. ¡Es para ti!", "Cayó una carta del cielo. ¡Ven a abrirla!"] },
  },
  // Farce : ironique, une ou deux lignes (60 caractères au plus, sinon le cadre de la notification est trop plein)
  prank: {
    fr: { title: "{pet}", body: ["Tout va bien. {partner} n'a rien fait. Rien du tout.",
                                 "{partner} a refait la déco. Personne n'avait demandé.",
                                 "{partner} a de l'imagination. Hélas, c'est chez moi.",
                                 "Cette fois, ce n'est pas moi. J'ai un nom : {partner}.",
                                 "{partner} a payé pour me faire ça. Touchant, non ?",
                                 "{partner} pense à toi. Tu vas adorer. Enfin, non.",
                                 "On cherche quelqu'un de mature. Pas {partner}, donc."] },
    es: { title: "{pet}", body: ["Todo está bien. {partner} no hizo nada. Nada de nada.",
                                 "{partner} cambió la decoración. Nadie lo pidió.",
                                 "{partner} tiene imaginación. Lástima que sea en mi casa.",
                                 "Esta vez no fui yo. Tengo un nombre: {partner}.",
                                 "{partner} pagó por hacerme esto. Qué ternura, ¿no?",
                                 "{partner} piensa en ti. Te va a encantar. Bueno, no.",
                                 "Se busca alguien con madurez. O sea, no {partner}."] },
  },
  gift: {
    fr: { title: "{pet}", body: ["{partner} m'a apporté à manger. Miam !"] },
    es: { title: "{pet}", body: ["{partner} me trajo comida. ¡Ñam!"] },
  },
  partner_lesson: {
    fr: { title: "{partner} avance", body: ["{partner} vient de réussir une leçon. Et toi ?",
                                            "{partner} a fini une leçon. Tu te laisses distancer ?"] },
    es: { title: "{partner} avanza", body: ["{partner} acaba de aprobar una lección. ¿Y tú?",
                                            "{partner} terminó una lección. ¿Te vas a quedar atrás?"] },
  },
  lesson: {
    fr: { title: "{pet}", body: ["On fait une leçon ce soir ? Je compte sur toi.", "Pas encore de leçon aujourd'hui… on s'y met ?"] },
    es: { title: "{pet}", body: ["¿Hacemos una lección esta noche? Cuento contigo.", "Todavía no hay lección hoy… ¿empezamos?"] },
  },
};

// Le nom par défaut d'un animal sans nom
const YOUR_PET = {
  fr: { chat: "Ton chat", renard: "Ton renard", alpaga: "Ton alpaga", lemur: "Ton lémur",
        canard: "Ton canard" },
  es: { chat: "Tu gato", renard: "Tu zorro", alpaga: "Tu alpaca", lemur: "Tu lémur",
        canard: "Tu pato" },
};
// Une apparence (js/compagnons.js) commence par son animal ; seuls les canards font exception
const animalOf = v => (["cygne", "caneton"].includes(v.look) ? "canard" : v.look?.split("-")[0]) || { chat: "chat", chien: "renard", capybara: "canard" }[v.species];

// La « famille » de la notification : une nouvelle remplace l'ancienne de la même famille
const TAGS = { hungry: "pet", lonely: "pet", sick: "pet", urgent: "urgent", note: "note", prank: "prank", gift: "social",
               partner_lesson: "lesson", lesson: "lesson" };

// Le message d'une sorte, dans la langue voulue (français par défaut).
// vars : { pet, species, look, partner, event, illness } ; rnd : tirage (pour les tests)
// Urgence et maladie : la phrase de leur sorte (urgent_rain, sick_fever…) si elle existe, la générale sinon.
export function messageFor(kind, lang, vars = {}, rnd = Math.random) {
  const k = (kind === "urgent" && TEXTS[`urgent_${vars.event}`])
         || (kind === "sick" && TEXTS[`sick_${vars.illness}`])
         || TEXTS[kind];
  if (!k) throw new Error(`sorte inconnue : ${kind}`);
  const l = k[lang] ? lang : "fr";
  const m = k[l];
  const pet = vars.pet || YOUR_PET[l][animalOf(vars)] || (l === "es" ? "Tu mascota" : "Ton animal");
  const partner = vars.partner || (l === "es" ? "Tu pareja" : "Ton binôme");
  const fill = s => s.replaceAll("{pet}", pet).replaceAll("{partner}", partner);
  const body = m.body[Math.min(m.body.length - 1, Math.floor(rnd() * m.body.length))];
  return { title: fill(m.title), body: fill(body), tag: TAGS[kind] ?? kind };
}
