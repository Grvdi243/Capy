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
      ["Sanza", "Luna / Mes"], // corrigé : sánzá = lune (Wiktionary)

      // --- Phrases (sources : Lexilogos ; ⚠️ = usage courant, à confirmer par Glady)
      ["Losako", "¡Hola! (saludo)"],
      ["Sango nini ?", "¿Qué tal?"],
      ["Malamu", "Bien / Bueno"],
      ["Melesi mingi", "Muchas gracias"],
      ["Paladó", "Por favor"],
      ["Butu elamu", "Buenas noches"],
      ["Nayoki", "Entiendo"],
      ["Nayokite", "No entiendo"],
      ["Nalingi yo", "Te quiero"], // ⚠️
      ["Nazali malamu", "Estoy bien"], // ⚠️
      ["Kende malamu", "Adiós (al que se va)"], // ⚠️
      ["Tikala malamu", "Adiós (al que se queda)"], // ⚠️
      ["Nkombo na yo nani ?", "¿Cómo te llamas?"], // ⚠️
      ["Ozali wapi ?", "¿Dónde estás?"], // ⚠️
      ["Ozali kosala nini ?", "¿Qué haces?"], // ⚠️
      ["Nazali na nzala", "Tengo hambre"], // ⚠️
      ["Nalingi kolia", "Quiero comer"], // ⚠️
      ["Tokei", "¡Vámonos!"], // ⚠️
      ["Moninga na ngai", "Mi amigo / Mi amiga"], // ⚠️

      // --- Mots (sources : Wiktionary « Lingala Swadesh list », Lexilogos)
      ["Mama", "Mamá"],
      ["Tata", "Papá"],
      ["Mwasi", "Mujer"],
      ["Mobali", "Hombre"],
      ["Mwana", "Niño / Niña"],
      ["Libonza", "Regalo"],
      ["Moi", "Sol"],
      ["Mai", "Agua"],
      ["Mbula", "Lluvia"],
      ["Likolo", "Cielo"],
      ["Butu", "Noche"],
      ["Mokolo", "Día"],
      ["Mbisi", "Pescado"],
      ["Ndeke", "Pájaro"],
      ["Mbwa", "Perro"],
      ["Nyoka", "Serpiente"],
      ["Kipekapeka", "Mariposa"],
      ["Lombe", "Flor"],
      ["Mbuma", "Fruta"],
      ["Nzete", "Árbol"],
      ["Pilipili", "Guindilla / Picante"],
      ["Motema", "Corazón"],
      ["Liso", "Ojo"],
      ["Loboko", "Mano"],
      ["Moko", "Uno"],
      ["Mibale", "Dos"],
      ["Misato", "Tres"],
      ["Monene", "Grande"],
      ["Moke", "Pequeño"],
      ["Kolia", "Comer"],
      ["Komela", "Beber"],
      ["Kolala", "Dormir"],
      ["Koyemba", "Cantar"],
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
