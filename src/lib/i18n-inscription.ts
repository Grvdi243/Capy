// Ce que dit l'animal pendant l'inscription (« la conversation », src/screens/Conversation.tsx), en français et en espagnol.
// Il s'intéresse vraiment : chaque réponse a sa réaction, il rebondit dessus, et il s'en souvient à la fin.
// f : c'est une femelle. Les clés des réponses sont celles de js/inscription.js (tests/inscription.test.mjs les compare).
import type { Animal, Learning } from './types'

const pattes = (a: Animal) => a !== 'canard' // le caneton n'en a que deux

const fr = {
  // Le choix
  wake: 'Qui vas-tu réveiller ?',
  trait: (a: Animal, f: boolean) => ({
    chat: `${f ? 'Câline' : 'Câlin'}, un peu diva.\n${f ? 'Elle' : 'Il'} vit dans un salon.`,
    renard: `${f ? 'Maligne et joueuse' : 'Malin et joueur'}.\n${f ? 'Elle' : 'Il'} vit dans la prairie.`,
    alpaga: `Zen, jamais ${f ? 'pressée' : 'pressé'}.\n${f ? 'Elle' : 'Il'} vit dans la prairie.`,
    lemur: `${f ? 'Curieuse' : 'Curieux'} de tout.\n${f ? 'Elle' : 'Il'} vit dans la prairie.`,
    canard: `${f ? 'Petite, mais bavarde' : 'Petit, mais bavard'}.\n${f ? 'Elle' : 'Il'} vit au bord de l'eau.`,
  })[a],
  chooseIt: (f: boolean): string => (f ? "C'est elle" : "C'est lui"),
  forever: 'Vous ne vous quitterez plus.',
  twin: 'Voir son double', double: 'Son double',
  asleep: 'endormi',
  // Le réveil
  hush: (f: boolean): string => (f ? 'Chut… elle dort.' : 'Chut… il dort.'),
  touch: (f: boolean): string => (f ? 'Touche-la tout doucement.' : 'Touche-le tout doucement.'),
  firstWords: 'Oh… bonjour, toi.',
  firstFace: (f: boolean) => `La première personne ${f ? "qu'elle" : "qu'il"} voit, c'est toi.`,
  meet: 'Faire connaissance',
  // Les questions
  langueQ: 'On apprend quelle langue, toi et moi ?',
  langues: { lingala: 'Lingala', espagnol: 'Espagnol', anglais: 'Anglais' } as Record<Learning, string>,
  langueR: {
    lingala: '« Mbote ! » C’est « bonjour », en lingala. Mon tout premier mot !',
    espagnol: '« ¡Hola! » C’est « salut », en espagnol. Mon tout premier mot !',
    anglais: '« Hi! » C’est « salut », en anglais. Mon tout premier mot !',
  } as Record<Learning, string>,
  nomQ: "Je n'ai pas encore de nom. Tu m'en donnes un ?", nomPh: 'Son nom', nomOk: (f: boolean): string => (f ? 'Je la baptise' : 'Je le baptise'),
  nomR: (n: string) => `${n} ! C'est moi, ça ! Je le garde pour toujours.`,
  prenomQ: "Et toi, c'est quoi ton prénom ?", prenomPh: 'Ton prénom', prenomOk: "C'est moi",
  prenomR: (p: string) => `${p}… J'aime bien. Je m'en souviendrai.`,
  pourquoiQ: (p: string, l: Learning) => `Raconte-moi, ${p}. Pourquoi ${({ lingala: 'le lingala', espagnol: "l'espagnol", anglais: "l'anglais" })[l]} ?`,
  pourquoi: { famille: 'Pour mes proches', voyage: 'Pour voyager', travail: 'Travail ou études', plaisir: 'Pour le plaisir' } as Record<string, string>,
  suiteQ: {
    famille: "Oh, c'est beau, ça. Qui veux-tu surprendre en premier ?",
    voyage: "Un voyage ! Tu m'emmènes ? C'est pour quand ?",
    travail: "Ça, c'est du courage. Tu en auras besoin pour quoi ?",
    plaisir: "La meilleure des raisons ! Qu'est-ce qui te donne envie ?",
  } as Record<string, string>,
  // [la réponse, ce qu'il en dit, la fin de « Tu apprends l'espagnol… »]
  suite: {
    famille: {
      amour: ['Mon amour', "J'imagine déjà sa tête quand tu lui parleras !", 'pour parler avec ton amour'],
      parents: ['Mes parents', 'Ils vont être fiers. Moi, je le suis déjà !', 'pour parler avec tes parents'],
      anciens: ['Mes grands-parents', "Ils doivent avoir plein d'histoires à te raconter.", 'pour parler avec tes grands-parents'],
      amis: ['Mes amis', 'Chut… On ne leur dit rien. Ce sera la surprise.', 'pour surprendre tes amis'],
    },
    voyage: {
      bientot: ['Bientôt', 'Alors on commence par ce qui te servira sur place.', 'pour ton voyage qui approche'],
      annee: ['Cette année', 'Parfait, on a le temps de bien faire.', 'pour ton voyage de cette année'],
      jour: ["Un jour, j'en rêve", 'Les plus beaux voyages commencent comme ça.', 'pour ce voyage dont tu rêves'],
    },
    travail: {
      collegues: ['Parler à des collègues', 'À la pause café, tu vas les étonner.', 'pour parler avec tes collègues'],
      examen: ['Passer un examen', "On va s'y préparer ensemble, sans stress.", 'pour ton examen'],
      emploi: ['Trouver un travail', (a: Animal) => `Je croise les pattes pour toi. ${pattes(a) ? 'Toutes les quatre.' : 'Les deux.'}`, 'pour ton futur travail'],
    },
    plaisir: {
      musique: ['La musique', 'Bientôt, tu chanteras les vraies paroles.', 'pour comprendre tes chansons'],
      cuisine: ['La cuisine', "Tu me parles de cuisine, et moi j'ai faim.", 'pour ta passion de la cuisine'],
      films: ['Les films', 'Un jour, tu couperas les sous-titres.', 'pour tes films sans sous-titres'],
      gens: ['Les gens', "Moi aussi, j'aime les rencontres. Regarde : toi !", 'pour tes futures rencontres'],
    },
  } as Record<string, Record<string, [string, string | ((a: Animal) => string), string]>>,
  ageQ: "Et tu as quel âge ? Moi, je viens d'arriver.",
  ageNote: 'Ta tranche me suffit. Capy se découvre à partir de 13 ans.',
  age: { enfant: 'Moins de 13 ans', ado: '13 à 17 ans', jeune: '18 à 29 ans', adulte: '30 à 49 ans', grand: '50 ans ou plus' } as Record<string, string>,
  ageR: { ado: 'Tu commences tôt. Bien vu !', jeune: 'Le bel âge pour les grandes conversations.', adulte: "Et toujours l'envie d'apprendre. J'adore ça.", grand: 'Tu dois en savoir, des choses. Tu me raconteras ?' } as Record<string, string>,
  tooYoung: "Je t'attends avec un parent ! C'est à un adulte de créer ton compte.", changeAge: 'Changer ma réponse',
  niveauQ: (l: Learning) => `Et dis-moi, tu parles déjà un peu ${({ lingala: 'lingala', espagnol: 'espagnol', anglais: 'anglais' })[l]} ?`,
  niveau: { debut: 'Pas un mot', mots: 'Quelques mots', debrouille: 'Je me débrouille' } as Record<string, string>,
  niveauR: (n: string, f: boolean) => ({ debut: 'Génial ! On part de zéro, ensemble. Je ne te lâche pas.', mots: "Quelques mots, c'est déjà une porte ouverte.", debrouille: `Ah oui ? Là, je suis ${f ? 'curieuse' : 'curieux'}.` } as Record<string, string>)[n],
  // Le compte : il ne veut pas nous oublier
  emailQ: (p: string) => `Je ne voudrais pas t'oublier, ${p}. Je t'écris où ?`, emailPh: 'Ton email', emailOk: 'Écris-moi là',
  emailR: "C'est noté. Comme ça, je te retrouverai toujours.",
  secretQ: "Il nous faut un mot de passe. Un secret, rien qu'à nous deux.", secretNom: 'Ton mot de passe', secretPh: '8 caractères au moins', secretOk: "C'est notre secret",
  secretR: "Chut… Je n'ai même pas regardé.",
  known: 'On se connaît déjà, je crois ! Cette adresse a un compte.', knownLogin: 'Me connecter', knownOther: 'Une autre adresse',
  badEmail: "Hmm, cette adresse n'a pas l'air de marcher. Tu vérifies ?",
  weak: 'Ce secret est trop facile à deviner. Trouves-en un autre ?',
  cut: "Oups, je n'ai plus de réseau. On réessaie ?", busy: 'Beaucoup de monde en ce moment. On réessaie dans une minute ?', again: 'Réessayer',
  resume: (p: string) => `Te revoilà, ${p} ! Je finis de préparer ta place.`,
}

const es: typeof fr = {
  wake: '¿A quién vas a despertar?',
  trait: (a, f) => ({
    chat: `${f ? 'Mimosa' : 'Mimoso'}, un poco diva.\nVive en una sala.`,
    renard: `${f ? 'Lista y juguetona' : 'Listo y juguetón'}.\nVive en la pradera.`,
    alpaga: 'Zen, sin prisa jamás.\nVive en la pradera.',
    lemur: `${f ? 'Curiosa' : 'Curioso'} por todo.\nVive en la pradera.`,
    canard: `${f ? 'Pequeña, pero habladora' : 'Pequeño, pero hablador'}.\nVive al borde del agua.`,
  })[a],
  chooseIt: f => (f ? 'Es ella' : 'Es él'),
  forever: 'Ya no se separarán.',
  twin: 'Ver a su doble', double: 'Su doble',
  asleep: 'durmiendo',
  hush: () => 'Shh… está durmiendo.',
  touch: f => (f ? 'Tócala muy suavecito.' : 'Tócalo muy suavecito.'),
  firstWords: 'Oh… hola, tú.',
  firstFace: () => 'La primera persona que ve eres tú.',
  meet: 'Conocernos',
  langueQ: '¿Qué idioma aprendemos, tú y yo?',
  langues: { lingala: 'Lingala', espagnol: 'Español', anglais: 'Inglés' },
  langueR: {
    lingala: '«¡Mbote!» Es «hola», en lingala. ¡Mi primera palabra!',
    espagnol: '«¡Hola!» Así se saluda en español. ¡Mi primera palabra!',
    anglais: '«Hi!» Es «hola», en inglés. ¡Mi primera palabra!',
  },
  nomQ: 'Todavía no tengo nombre. ¿Me das uno?', nomPh: 'Su nombre', nomOk: () => 'Se llamará así',
  nomR: n => `¡${n}! ¡Ese soy yo! Me lo quedo para siempre.`,
  prenomQ: '¿Y tú, cómo te llamas?', prenomPh: 'Tu nombre', prenomOk: 'Así me llamo',
  prenomR: p => `${p}… Me gusta. Me acordaré.`,
  pourquoiQ: (p, l) => `Cuéntame, ${p}. ¿Por qué el ${({ lingala: 'lingala', espagnol: 'español', anglais: 'inglés' })[l]}?`,
  pourquoi: { famille: 'Por mi gente', voyage: 'Para viajar', travail: 'Trabajo o estudios', plaisir: 'Por gusto' },
  suiteQ: {
    famille: 'Oh, qué lindo. ¿A quién quieres sorprender primero?',
    voyage: '¡Un viaje! ¿Me llevas? ¿Para cuándo?',
    travail: 'Eso es valentía. ¿Para qué lo necesitarás?',
    plaisir: '¡La mejor razón! ¿Qué te da ganas?',
  },
  suite: {
    famille: {
      amour: ['Mi amor', '¡Ya imagino su cara cuando le hables!', 'para hablar con tu amor'],
      parents: ['Mis padres', 'Van a estar orgullosos. ¡Yo ya lo estoy!', 'para hablar con tus padres'],
      anciens: ['Mis abuelos', 'Deben tener muchas historias que contarte.', 'para hablar con tus abuelos'],
      amis: ['Mis amigos', 'Shh… No les decimos nada. Será la sorpresa.', 'para sorprender a tus amigos'],
    },
    voyage: {
      bientot: ['Pronto', 'Entonces empezamos por lo que te servirá allá.', 'para tu viaje que se acerca'],
      annee: ['Este año', 'Perfecto, tenemos tiempo de hacerlo bien.', 'para tu viaje de este año'],
      jour: ['Un día, lo sueño', 'Los viajes más lindos empiezan así.', 'para ese viaje que sueñas'],
    },
    travail: {
      collegues: ['Hablar con colegas', 'En la pausa del café, los vas a sorprender.', 'para hablar con tus colegas'],
      examen: ['Dar un examen', 'Nos prepararemos juntos, sin estrés.', 'para tu examen'],
      emploi: ['Encontrar trabajo', a => `Cruzo las patas por ti. ${pattes(a) ? 'Las cuatro.' : 'Las dos.'}`, 'para tu futuro trabajo'],
    },
    plaisir: {
      musique: ['La música', 'Pronto cantarás la letra de verdad.', 'para entender tus canciones'],
      cuisine: ['La cocina', 'Me hablas de cocina, y yo tengo hambre.', 'por tu pasión por la cocina'],
      films: ['Las películas', 'Un día, quitarás los subtítulos.', 'para tus películas sin subtítulos'],
      gens: ['La gente', 'A mí también me gusta conocer gente. Mira: ¡tú!', 'para tus futuros encuentros'],
    },
  },
  ageQ: '¿Y qué edad tienes? Yo acabo de llegar.',
  ageNote: 'Me basta con el rango. Capy es a partir de 13 años.',
  age: { enfant: 'Menos de 13 años', ado: '13 a 17 años', jeune: '18 a 29 años', adulte: '30 a 49 años', grand: '50 años o más' },
  ageR: { ado: 'Empiezas temprano. ¡Bien visto!', jeune: 'Linda edad para las grandes conversaciones.', adulte: 'Y siempre con ganas de aprender. Me encanta.', grand: 'Debes saber tantas cosas. ¿Me contarás?' },
  tooYoung: '¡Te espero con tu papá o tu mamá! Un adulto debe crear tu cuenta.', changeAge: 'Cambiar mi respuesta',
  niveauQ: l => `Y dime, ¿ya hablas un poco de ${({ lingala: 'lingala', espagnol: 'español', anglais: 'inglés' })[l]}?`,
  niveau: { debut: 'Ni una palabra', mots: 'Algunas palabras', debrouille: 'Me defiendo' },
  niveauR: n => ({ debut: '¡Genial! Empezamos de cero, juntos. No te suelto.', mots: 'Algunas palabras ya son una puerta abierta.', debrouille: '¿Ah, sí? Ahora tengo curiosidad.' } as Record<string, string>)[n],
  emailQ: p => `No quisiera olvidarte, ${p}. ¿Dónde te escribo?`, emailPh: 'Tu email', emailOk: 'Escríbeme ahí',
  emailR: 'Anotado. Así siempre te encontraré.',
  secretQ: 'Necesitamos una contraseña. Un secreto, solo de los dos.', secretNom: 'Tu contraseña', secretPh: '8 caracteres como mínimo', secretOk: 'Es nuestro secreto',
  secretR: 'Shh… Ni siquiera miré.',
  known: '¡Creo que ya nos conocemos! Esta dirección tiene una cuenta.', knownLogin: 'Entrar', knownOther: 'Otra dirección',
  badEmail: 'Mmm, esta dirección no parece funcionar. ¿La revisas?',
  weak: 'Ese secreto es muy fácil de adivinar. ¿Buscas otro?',
  cut: 'Ups, me quedé sin conexión. ¿Probamos otra vez?', busy: 'Hay mucha gente ahora. ¿Probamos en un minuto?', again: 'Reintentar',
  resume: p => `¡Aquí estás de nuevo, ${p}! Termino de preparar tu lugar.`,
}
export const INSCRIPTION = { fr, es }
