// ============================================================
//  LES MOTS DU JEU : c'est le fichier à modifier pour ajouter
//  des mots. Une ligne = ["mot", "traduction"]
// ============================================================

export const DECKS = {
  // Elle apprend le lingala : mots écrits par Glady, traduits en espagnol
  lingala: {
    title: { es: "Aprender lingala", fr: "Lingala (pour elle)" },
    flag: "🇨🇩",
    words: [
      ["Mboté", "Hola"],
      ["Oza bien ?", "¿Estás bien?"],
      ["Ozali kitoko", "Eres guapo / guapa"],
      ["Kitoko", "Guapo / Guapa"],
      ["Elengi", "Rico / Delicioso"],
      ["Lipa", "Pan"],
      ["Sanza", "Sol / Año"], // ⚠️ à vérifier par Glady (lune / mois ?)
    ],
  },

  // Il apprend l'espagnol : LISTE DE DÉPART, à remplacer/compléter par elle
  espagnol: {
    title: { es: "Español (para él)", fr: "Apprendre l'espagnol" },
    flag: "🇪🇸",
    words: [
      ["Hola", "Bonjour"],
      ["¿Cómo estás?", "Comment ça va ?"],
      ["Buenos días", "Bonjour (le matin)"],
      ["Buenas noches", "Bonne nuit"],
      ["Gracias", "Merci"],
      ["Por favor", "S'il te plaît"],
      ["Te quiero", "Je t'aime"],
      ["Eres guapa", "Tu es belle"],
      ["Tengo hambre", "J'ai faim"],
      ["Tengo sed", "J'ai soif"],
      ["Delicioso", "Délicieux"],
      ["El pan", "Le pain"],
      ["El agua", "L'eau"],
      ["El sol", "Le soleil"],
      ["La luna", "La lune"],
      ["Mañana", "Demain"],
      ["Hoy", "Aujourd'hui"],
      ["Mi amor", "Mon amour"],
      ["Te echo de menos", "Tu me manques"],
      ["¿Qué haces?", "Qu'est-ce que tu fais ?"],
    ],
  },
};
