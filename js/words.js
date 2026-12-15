// ============================================================
//  LES MOTS DU JEU : c'est le fichier à modifier pour ajouter
//  des mots. Une ligne = ["mot", "traduction"]
// ============================================================

export const DECKS = {
  // Elle apprend le lingala : mots écrits par Glady, traduits en espagnol
  lingala: {
    title: { es: "Aprender lingala", fr: "Lingala (pour elle)" },
    flag: "🇨🇩",
    // Principe 80/20 : un petit noyau de mots très fréquents (-zala être,
    // -linga vouloir/aimer, -kende aller, -yeba savoir, -yoka comprendre,
    // wapi/nini/boni, te = négation) qui revient dans des phrases du quotidien.
    // Sources : Lexilogos, Evaneos, Bright Hub, Wiktionary.
    // ⚠️ = phrase d'usage courant absente de ces sources : à valider par Glady.
    words: [
      // --- Saluer, prendre des nouvelles
      ["Mboté", "Hola"],
      ["Sango nini ?", "¿Qué hay de nuevo?"],
      ["Sango te", "Nada nuevo"],
      ["Ndenge nini ?", "¿Qué tal va?"],
      ["Oza bien ?", "¿Estás bien?"],
      ["Ozali malamu ?", "¿Estás bien? (formal)"],
      ["Ee, nazali malamu", "Sí, estoy bien"],
      ["Ngai malamu, bongo yo ?", "Yo bien, ¿y tú?"],
      ["Olalaki malamu ?", "¿Dormiste bien?"],
      ["Butu elamu", "Buenas noches"],
      ["Tikala malamu", "Hasta luego (al que se queda)"],
      ["Kende malamu", "Ve con cuidado (al que se va)"],
      ["Tokomonana", "Nos vemos"],

      // --- Politesse, se comprendre
      ["Matondi mingi", "Muchas gracias"],
      ["Limbisa ngai", "Perdón / Disculpa"],
      ["Nayoki", "Entiendo"],
      ["Nayoki te", "No entiendo"],
      ["Nayebi te", "No sé"],
      ["Okoki koloba malembe ?", "¿Puedes hablar más despacio?"],
      ["Kombo na yo nani ?", "¿Cómo te llamas?"],
      ["Kombo na ngai Glady", "Me llamo Glady"],

      // --- Comment je me sens
      ["Nazali na nzala", "Tengo hambre"],
      ["Nazali na posa ya komela", "Tengo sed"],
      ["Nalembi", "Estoy cansado / No me encuentro bien"],
      ["Nasepeli mingi", "Estoy muy contento / contenta"], // ⚠️
      ["Ezali elengi", "Está muy rico"],

      // --- Amour (l'essentiel pour vous deux)
      ["Nalingi yo", "Te quiero"], // ⚠️
      ["Nalingi yo mingi", "Te quiero mucho"], // ⚠️
      ["Bolingo na ngai", "Mi amor"], // ⚠️
      ["Ozali kitoko", "Eres guapo / guapa"],
      ["Nazali kokanisa yo", "Estoy pensando en ti"], // ⚠️

      // --- Vouloir, aller, venir
      ["Nalingi mai", "Quiero agua"],
      ["Nalingi kolia", "Quiero comer"],
      ["Nalingi kokende na ndako", "Quiero ir a casa"], // ⚠️ (ndako)
      ["Okei wapi ?", "¿Adónde vas?"], // ⚠️
      ["Nakei mosala", "Voy al trabajo"], // ⚠️
      ["Nazali koya", "Ya voy / Estoy llegando"], // ⚠️
      ["Yaka awa", "Ven aquí"], // ⚠️
      ["Zela moke", "Espera un poco"], // ⚠️
      ["Tokende", "¡Vámonos!"], // ⚠️

      // --- Questions du quotidien
      ["Ozali wapi ?", "¿Dónde estás?"],
      ["Ozali kosala nini ?", "¿Qué estás haciendo?"], // ⚠️
      ["Olie ?", "¿Has comido?"], // ⚠️
      ["Talo boni ?", "¿Cuánto cuesta?"],
      ["Ezali ntalo mingi !", "¡Es muy caro!"],
      ["Benga ngai", "Llámame"], // ⚠️
      ["Salisa ngai", "¡Ayúdame!"],

      // --- Les petits mots qui reviennent partout
      ["Ee", "Sí"],
      ["Te", "No"],
      ["Lelo", "Hoy"],
      ["Lobi", "Mañana / Ayer"],
      ["Sikoyo", "Ahora"], // ⚠️
      ["Mingi", "Mucho"],
      ["Moke", "Un poco"],
      ["Malamu", "Bien"],
      ["Mabe", "Mal"],
      ["Malembe", "Despacio"],
      ["Wapi ?", "¿Dónde?"],
      ["Nini ?", "¿Qué?"],
      ["Nani ?", "¿Quién?"],
      ["Boni ?", "¿Cómo? / ¿Cuánto?"],
      ["Ntango nini ?", "¿Cuándo?"],
      ["Moninga", "Amigo / Amiga"],
      ["Ndako", "Casa"], // ⚠️
      ["Mosala", "Trabajo"],
      ["Mbongo", "Dinero"],
      ["Mai", "Agua"],
      ["Kitoko", "Guapo / Bonito"],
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
