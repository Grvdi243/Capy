// Textes des notifications (fr / es selon la langue de l'interface du destinataire, jamais mélangées).
// Le titre ne répète jamais « Capy » : iOS ajoute déjà « from Capy » sous le titre (non modifiable).
// Module pur, partagé par l'Edge Function (Deno) et les tests (node --test tests/notify.test.mjs).
export const TEXTS = {
  test: {
    fr: { title: "C'est prêt !", body: "Les notifications marchent ! Je te préviendrai quand on aura besoin de toi." },
    es: { title: "¡Listo!", body: "¡Las notificaciones funcionan! Te avisaré cuando te necesitemos." },
  },
};

// Le message d'une sorte, dans la langue voulue (français par défaut)
export function messageFor(kind, lang) {
  const k = TEXTS[kind];
  if (!k) throw new Error(`sorte inconnue : ${kind}`);
  return { ...(k[lang] || k.fr), tag: kind };
}
