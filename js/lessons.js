// ============================================================
//  LES LEÇONS : une leçon = une structure de phrase.
//  Règles : une phrase n'apparaît que dans UNE leçon ; ne jamais renommer un id ;
//  lingala : verified: true seulement après relecture de Glady.
//  Après toute modification : node tools/check_lessons.mjs
// ============================================================
export const COURSES = {
  // Christina apprend le lingala : explications en espagnol
  lingala: {
    flag: "🇨🇩",
    lessons: [
      {
        id: "lin-saludos", verified: true,
        title: "Saludar",
        explain: "Mbote sirve a cualquier hora. Para pedir noticias se dice Sango nini? (¿qué hay de nuevo?). Na yo significa «a ti».",
        breakdown: [["Mbote", "hola"], ["na", "a"], ["yo", "ti"]],
        items: [
          { t: "Mbote", tr: "Hola" },
          { t: "Mbote na yo", tr: "Hola a ti" },
          { t: "Sango nini ?", tr: "¿Qué hay de nuevo?" },
          { t: "Sango te", tr: "Nada nuevo" },
          { t: "Ndenge nini ?", tr: "¿Qué tal?" },
          { t: "Malamu / bien", tr: "Bien" },
          { t: "Ngai malamu, bongo yo ?", tr: "Yo bien, ¿y tú?" },
          { t: "Olalaki malamu ?", tr: "¿Dormiste bien?" },
          { t: "Matondo mingi", tr: "Muchas gracias" },
          { t: "Limbisa ngai", tr: "Perdón" },
          { t: "Tikala malamu", tr: "Adiós (al que se queda)" },
          { t: "Kende malamu", tr: "Adiós (al que se va)" },
        ],
        drills: [
          { q: "Responde: Sango nini ?", a: "Sango te", wrong: ["Mbote na yo", "Kende malamu"] },
          { q: "Responde: Ndenge nini ?", a: "Malamu / bien", wrong: ["Limbisa ngai", "Tikala malamu"] },
        ],
      },
      {
        id: "lin-zala", verified: true,
        title: "Estar / ser: -zala",
        explain: "La persona va pegada al verbo: na- (yo), o- (tú), a- (él/ella), to- (nosotros), bo- (vosotros), ba- (ellos), e- (una cosa). Nazali = estoy / soy.",
        breakdown: [["Na", "yo"], ["zali", "estoy"], ["malamu", "bien"]],
        items: [
          { t: "Nazali malamu", tr: "Estoy bien", alt: ["Ngai nazali malamu"] },
          { t: "Ozali malamu ?", tr: "¿Estás bien?" },
          { t: "Azali malamu", tr: "Él / ella está bien" },
          { t: "Tozali malamu", tr: "Estamos bien" },
          { t: "Nazali awa", tr: "Estoy aquí" },
          { t: "Ozali wapi ?", tr: "¿Dónde estás?" },
          { t: "Bazali awa", tr: "Están aquí" },
          { t: "Azali na ndako", tr: "Está en casa" },
          { t: "Ozali kitoko", tr: "Eres guapo / guapa" },
          { t: "Ezali elengi", tr: "Está rico" },
        ],
        drills: [
          { q: "Para «tú»: Nazali awa", a: "Ozali awa", wrong: ["Azali awa", "Tozali awa"] },
          { q: "Para «nosotros»: Nazali malamu", a: "Tozali malamu", wrong: ["Bazali malamu", "Ozali malamu"] },
          { q: "Para «ellos»: Azali awa", a: "Bazali awa", wrong: ["Bozali awa", "Nazali awa"] },
        ],
      },
      {
        id: "lin-te", verified: true,
        title: "Decir que no: te",
        explain: "Para negar, se añade te al final de la frase. Nada más cambia: Nayebi (lo sé) → Nayebi te (no lo sé).",
        breakdown: [["Na", "yo"], ["yebi", "sé"], ["te", "no"]],
        items: [
          { t: "Nayebi", tr: "Lo sé" },
          { t: "Nayebi te", tr: "No lo sé" },
          { t: "Nayoki", tr: "Entiendo" },
          { t: "Nayoki te", tr: "No entiendo" },
          { t: "Nazali malamu te", tr: "No estoy bien" },
          { t: "Ezali malamu te", tr: "No está bien" },
          { t: "Azali awa te", tr: "No está aquí" },
          { t: "Oui", tr: "Sí" },
          { t: "Te", tr: "No" },
          { t: "Te, matondo", tr: "No, gracias" },
        ],
        drills: [
          { q: "En negativo: Nayoki", a: "Nayoki te", wrong: ["Te nayoki", "Nayoki mingi"] },
          { q: "En negativo: Ozali awa", a: "Ozali awa te", wrong: ["Te ozali awa", "Ozali te awa"] },
        ],
      },
    ],
  },

  // Glady apprend l'espagnol : explications en français
  espagnol: {
    flag: "🇪🇸",
    lessons: [
      {
        id: "es-saludos", verified: true,
        title: "Saluer",
        explain: "La salutation dépend du moment : buenos días (matin), buenas tardes (après-midi), buenas noches (soir). ¿Qué tal? est la façon la plus courante de demander si ça va.",
        breakdown: [["Buenos", "bons"], ["días", "jours"]],
        items: [
          { t: "Hola", tr: "Salut" },
          { t: "Buenos días", tr: "Bonjour (le matin)" },
          { t: "Buenas tardes", tr: "Bonjour (l'après-midi)" },
          { t: "Buenas noches", tr: "Bonsoir / Bonne nuit" },
          { t: "¿Qué tal?", tr: "Ça va ?" },
          { t: "Muy bien, ¿y tú?", tr: "Très bien, et toi ?" },
          { t: "Gracias", tr: "Merci" },
          { t: "De nada", tr: "De rien" },
          { t: "Perdón", tr: "Pardon" },
          { t: "Hasta luego", tr: "À plus tard" },
          { t: "Hasta mañana", tr: "À demain" },
        ],
        drills: [
          { q: "Réponds : ¿Qué tal?", a: "Muy bien, ¿y tú?", wrong: ["De nada", "Hasta luego"] },
          { q: "Réponds : Gracias", a: "De nada", wrong: ["Perdón", "Buenas tardes"] },
        ],
      },
      {
        id: "es-estar", verified: true,
        title: "Être (état, lieu) : estar",
        explain: "Estar sert pour un état qui peut changer (fatigué, content, malade) et pour dire où l'on est. Estoy, estás, está, estamos, estáis, están. Le « je » (yo) est souvent omis : la terminaison suffit.",
        breakdown: [["Estoy", "je suis"], ["cansado", "fatigué"]],
        items: [
          { t: "Estoy bien", tr: "Je vais bien", alt: ["Yo estoy bien"] },
          { t: "Estoy cansado", tr: "Je suis fatigué", alt: ["Yo estoy cansado"] },
          { t: "¿Cómo estás?", tr: "Comment vas-tu ?" },
          { t: "Estoy en casa", tr: "Je suis à la maison", alt: ["Yo estoy en casa"] },
          { t: "¿Dónde estás?", tr: "Où es-tu ?" },
          { t: "Está aquí", tr: "Il / elle est ici" },
          { t: "Estamos juntos", tr: "Nous sommes ensemble" },
          { t: "Estoy contento", tr: "Je suis content", alt: ["Yo estoy contento"] },
          { t: "Estoy un poco enfermo", tr: "Je suis un peu malade" },
          { t: "La comida está rica", tr: "Le repas est délicieux" },
        ],
        drills: [
          { q: "Avec « tú » : Estoy bien", a: "Estás bien", wrong: ["Está bien", "Estamos bien"] },
          { q: "Avec « nosotros » : Estoy en casa", a: "Estamos en casa", wrong: ["Están en casa", "Estás en casa"] },
        ],
      },
      {
        id: "es-ser", verified: true,
        title: "Être (identité) : ser",
        explain: "Ser sert pour ce qui te définit : nom, origine, caractère, l'heure. Soy, eres, es, somos, sois, son. Astuce : ce qui peut changer d'ici demain → estar ; ce qui te définit → ser.",
        breakdown: [["Eres", "tu es"], ["muy", "très"], ["guapa", "belle"]],
        items: [
          { t: "Soy Glady", tr: "Je suis Glady", alt: ["Yo soy Glady"] },
          { t: "Eres muy guapa", tr: "Tu es très belle" },
          { t: "Eres muy amable", tr: "Tu es très gentille" },
          { t: "Es mi novia", tr: "C'est ma copine" },
          { t: "¿De dónde eres?", tr: "D'où viens-tu ?" },
          { t: "Somos una pareja", tr: "Nous sommes un couple" },
          { t: "Es muy fácil", tr: "C'est très facile" },
          { t: "Es difícil", tr: "C'est difficile" },
          { t: "Es tarde", tr: "Il est tard" },
          { t: "¿Quién es?", tr: "Qui est-ce ?" },
        ],
        drills: [
          { q: "Je suis fatigué :", a: "Estoy cansado", wrong: ["Soy cansado", "Es cansado"] },
          { q: "Tu es très belle :", a: "Eres muy guapa", wrong: ["Es muy guapa", "Soy muy guapa"] },
          { q: "Je suis à la maison :", a: "Estoy en casa", wrong: ["Soy en casa", "Somos en casa"] },
        ],
      },
    ],
  },
};
