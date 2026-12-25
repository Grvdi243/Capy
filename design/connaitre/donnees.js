// Écrit par donnees.mjs : ne pas modifier à la main
export const LANGUES = {
 "espagnol": {
  "lecons": [
   {
    "id": "es-saludos",
    "titre": "Saluer",
    "chapitre": 1
   },
   {
    "id": "es-estar",
    "titre": "Être (état, lieu) : estar",
    "chapitre": 1
   },
   {
    "id": "es-ser",
    "titre": "Être (identité) : ser",
    "chapitre": 1
   },
   {
    "id": "es-no",
    "titre": "Dire non : no",
    "chapitre": 1
   },
   {
    "id": "es-preguntas",
    "titre": "Poser une question",
    "chapitre": 1
   },
   {
    "id": "es-quiero",
    "titre": "Vouloir : quiero + infinitif",
    "chapitre": 1
   },
   {
    "id": "es-tengo",
    "titre": "Avoir : tengo",
    "chapitre": 1
   },
   {
    "id": "es-voy-a",
    "titre": "Futur proche : voy a + infinitif",
    "chapitre": 1
   },
   {
    "id": "es-gustar",
    "titre": "Aimer : me gusta",
    "chapitre": 1
   },
   {
    "id": "es-mi-tu",
    "titre": "Mon, ton : mi, tu",
    "chapitre": 1
   },
   {
    "id": "es-imperativo",
    "titre": "Demander : l'impératif",
    "chapitre": 1
   },
   {
    "id": "es-numeros",
    "titre": "Compter de 1 à 10",
    "chapitre": 2
   },
   {
    "id": "es-letras",
    "titre": "Les lettres et les sons",
    "chapitre": 2
   },
   {
    "id": "es-articulos",
    "titre": "Le, la, les, un, une",
    "chapitre": 2
   },
   {
    "id": "es-colores",
    "titre": "Les couleurs",
    "chapitre": 2
   },
   {
    "id": "es-precios",
    "titre": "Grands nombres et prix",
    "chapitre": 2
   },
   {
    "id": "es-comida",
    "titre": "Les aliments",
    "chapitre": 2
   },
   {
    "id": "es-presente",
    "titre": "Les verbes au présent : -ar, -er, -ir",
    "chapitre": 2
   },
   {
    "id": "es-frutas",
    "titre": "Fruits et légumes",
    "chapitre": 2
   },
   {
    "id": "es-mesa",
    "titre": "Cuisiner et manger",
    "chapitre": 2
   },
   {
    "id": "es-puedo",
    "titre": "Pouvoir et devoir",
    "chapitre": 2
   },
   {
    "id": "es-mercado",
    "titre": "Au marché",
    "chapitre": 2
   },
   {
    "id": "es-familia",
    "titre": "La famille",
    "chapitre": 2
   },
   {
    "id": "es-porque",
    "titre": "Et, mais, parce que",
    "chapitre": 2
   },
   {
    "id": "es-dias",
    "titre": "Les jours et l'heure",
    "chapitre": 2
   }
  ],
  "echelle": [
   {
    "sorte": "c",
    "t": "¿Qué tal?",
    "tr": "Ça va ?",
    "lecon": 1,
    "voix": "espagnol-0",
    "choix": [
     "Ça va ?",
     "Pardon",
     "De rien"
    ],
    "bon": "Ça va ?"
   },
   {
    "sorte": "c",
    "t": "Estoy en casa",
    "tr": "Je suis à la maison",
    "lecon": 2,
    "voix": "espagnol-1",
    "choix": [
     "Je suis à la maison",
     "Il / elle est ici",
     "Nous sommes ensemble"
    ],
    "bon": "Je suis à la maison"
   },
   {
    "sorte": "c",
    "t": "¿Cómo te llamas?",
    "tr": "Comment t'appelles-tu ?",
    "lecon": 5,
    "voix": "espagnol-2",
    "choix": [
     "Qu'est-ce que tu fais ?",
     "Qu'est-ce qui se passe ?",
     "Comment t'appelles-tu ?"
    ],
    "bon": "Comment t'appelles-tu ?"
   },
   {
    "sorte": "d",
    "t": "Quiero comer",
    "tr": "Je veux manger",
    "lecon": 6,
    "voix": "espagnol-3",
    "choix": [
     "Quiero verte",
     "Quiero comer",
     "No quiero ir"
    ],
    "bon": "Quiero comer",
    "voixDe": {
     "Quiero verte": "espagnol-4",
     "Quiero comer": "espagnol-3",
     "No quiero ir": "espagnol-5"
    }
   },
   {
    "sorte": "b",
    "t": "¿Te gusta la comida?",
    "tr": "Tu aimes le repas ?",
    "lecon": 9,
    "voix": "espagnol-6",
    "mots": [
     "Te",
     "gusta",
     "la",
     "comida"
    ],
    "alt": [],
    "tuiles": [
     "comida",
     "la",
     "gusta",
     "tu",
     "Te",
     "gustan"
    ]
   },
   {
    "sorte": "c",
    "t": "Cuesta veinte dólares",
    "tr": "Ça coûte vingt dollars",
    "lecon": 16,
    "voix": "espagnol-7",
    "choix": [
     "Ça coûte vingt dollars",
     "Ça coûte un dollar cinquante",
     "Trente-cinq"
    ],
    "bon": "Ça coûte vingt dollars"
   },
   {
    "sorte": "b",
    "t": "Mi hermana trabaja aquí",
    "tr": "Ma sœur travaille ici",
    "lecon": 18,
    "voix": "espagnol-8",
    "mots": [
     "Mi",
     "hermana",
     "trabaja",
     "aquí"
    ],
    "alt": [],
    "tuiles": [
     "Ellos",
     "trabaja",
     "hermana",
     "mucho",
     "aquí",
     "Mi"
    ]
   },
   {
    "sorte": "d",
    "t": "¿Puedes ayudarme?",
    "tr": "Tu peux m'aider ?",
    "lecon": 21,
    "voix": "espagnol-9",
    "choix": [
     "Tienes que comer",
     "¿Puedes ayudarme?",
     "Puedo venir mañana"
    ],
    "bon": "¿Puedes ayudarme?",
    "voixDe": {
     "Tienes que comer": "espagnol-10",
     "¿Puedes ayudarme?": "espagnol-9",
     "Puedo venir mañana": "espagnol-11"
    }
   },
   {
    "sorte": "b",
    "t": "No voy porque llueve",
    "tr": "Je n'y vais pas parce qu'il pleut",
    "lecon": 24,
    "voix": "espagnol-12",
    "mots": [
     "No",
     "voy",
     "porque",
     "llueve"
    ],
    "alt": [],
    "tuiles": [
     "No",
     "puedo",
     "voy",
     "porque",
     "llueve",
     "Es"
    ]
   }
  ],
  "jour": [
   {
    "sorte": "d",
    "t": "Buenos días",
    "tr": "Bonjour",
    "lecon": 1,
    "voix": "espagnol-13",
    "h": 8,
    "quoi": "Tu arrives. Tu salues tout le monde.",
    "choix": [
     "Hasta mañana",
     "Hasta luego",
     "Buenos días"
    ],
    "bon": "Buenos días",
    "voixDe": {
     "Hasta mañana": "espagnol-14",
     "Hasta luego": "espagnol-15",
     "Buenos días": "espagnol-13"
    }
   },
   {
    "sorte": "d",
    "t": "¿Cómo te llamas?",
    "tr": "Comment t'appelles-tu ?",
    "lecon": 5,
    "voix": "espagnol-2",
    "h": 10,
    "quoi": "Tu rencontres quelqu’un. Tu demandes son prénom.",
    "choix": [
     "¿Cuándo vienes?",
     "¿Cómo te llamas?",
     "¿Cuánto cuesta?"
    ],
    "bon": "¿Cómo te llamas?",
    "voixDe": {
     "¿Cuándo vienes?": "espagnol-16",
     "¿Cómo te llamas?": "espagnol-2",
     "¿Cuánto cuesta?": "espagnol-17"
    }
   },
   {
    "sorte": "d",
    "t": "Quiero comer",
    "tr": "Je veux manger",
    "lecon": 6,
    "voix": "espagnol-3",
    "h": 12,
    "quoi": "Il est midi, tu as faim. Tu le dis.",
    "choix": [
     "No quiero ir",
     "Quiero comer",
     "Quiero verte"
    ],
    "bon": "Quiero comer",
    "voixDe": {
     "No quiero ir": "espagnol-5",
     "Quiero comer": "espagnol-3",
     "Quiero verte": "espagnol-4"
    }
   },
   {
    "sorte": "d",
    "t": "Voy a llamarte",
    "tr": "Je vais t'appeler",
    "lecon": 8,
    "voix": "espagnol-18",
    "h": 15,
    "quoi": "Tu dois filer. Tu promets d’appeler.",
    "choix": [
     "Voy a llamarte",
     "Vamos a comer",
     "¿Vas a venir?"
    ],
    "bon": "Voy a llamarte",
    "voixDe": {
     "Voy a llamarte": "espagnol-18",
     "Vamos a comer": "espagnol-19",
     "¿Vas a venir?": "espagnol-20"
    }
   },
   {
    "sorte": "d",
    "t": "Pásame la sal, por favor",
    "tr": "Passe-moi le sel, s'il te plaît",
    "lecon": 20,
    "voix": "espagnol-21",
    "h": 19,
    "quoi": "On dîne. Il te manque le sel.",
    "choix": [
     "Pásame la sal, por favor",
     "La cena está lista",
     "Quiero un café con leche"
    ],
    "bon": "Pásame la sal, por favor",
    "voixDe": {
     "Pásame la sal, por favor": "espagnol-21",
     "La cena está lista": "espagnol-22",
     "Quiero un café con leche": "espagnol-23"
    }
   },
   {
    "sorte": "d",
    "t": "¿Puedes ayudarme?",
    "tr": "Tu peux m'aider ?",
    "lecon": 21,
    "voix": "espagnol-9",
    "h": 20,
    "quoi": "Il faut tout ranger. Tu demandes un coup de main.",
    "choix": [
     "Puedo venir mañana",
     "Tienes que comer",
     "¿Puedes ayudarme?"
    ],
    "bon": "¿Puedes ayudarme?",
    "voixDe": {
     "Puedo venir mañana": "espagnol-11",
     "Tienes que comer": "espagnol-10",
     "¿Puedes ayudarme?": "espagnol-9"
    }
   },
   {
    "sorte": "d",
    "t": "No voy porque llueve",
    "tr": "Je n'y vais pas parce qu'il pleut",
    "lecon": 24,
    "voix": "espagnol-12",
    "h": 22,
    "quoi": "On t’invite à sortir, mais il pleut. Tu expliques.",
    "choix": [
     "Estudio para viajar",
     "No voy porque llueve",
     "Quiero, pero no puedo"
    ],
    "bon": "No voy porque llueve",
    "voixDe": {
     "Estudio para viajar": "espagnol-24",
     "No voy porque llueve": "espagnol-12",
     "Quiero, pero no puedo": "espagnol-25"
    }
   }
  ],
  "marches": [
   {
    "nom": "Dire bonjour",
    "t": "Buenos días",
    "tr": "Bonjour",
    "voix": "espagnol-13",
    "depart": 0
   },
   {
    "nom": "Dire ce que je veux",
    "t": "Quiero comer",
    "tr": "Je veux manger",
    "voix": "espagnol-3",
    "depart": 3
   },
   {
    "nom": "Parler de mes goûts",
    "t": "Me gusta bailar",
    "tr": "J'aime danser",
    "voix": "espagnol-26",
    "depart": 4
   },
   {
    "nom": "Acheter, payer",
    "t": "Cuesta veinte dólares",
    "tr": "Ça coûte vingt dollars",
    "voix": "espagnol-7",
    "depart": 5
   },
   {
    "nom": "Expliquer pourquoi",
    "t": "Estudio para viajar",
    "tr": "J'étudie pour voyager",
    "voix": "espagnol-24",
    "depart": 7
   }
  ],
  "themes": {
   "famille": [
    23,
    10
   ],
   "voyage": [
    16,
    22,
    21
   ],
   "travail": [
    25,
    18
   ],
   "plaisir": [
    17,
    20,
    24
   ]
  },
  "mots": {
   "salut": {
    "t": "Hola",
    "tr": "Salut",
    "lecon": 1
   },
   "faim": {
    "t": "Tengo hambre",
    "tr": "J'ai faim",
    "lecon": 7
   },
   "bien": {
    "t": "Estoy contento",
    "tr": "Je suis content",
    "lecon": 2
   },
   "secret": {
    "t": "Te quiero",
    "tr": "Je t'aime",
    "lecon": 6
   }
  }
 },
 "anglais": {
  "lecons": [
   {
    "id": "en-greetings",
    "titre": "Saluer",
    "chapitre": 1
   },
   {
    "id": "en-be",
    "titre": "Être : I'm, you're, he's",
    "chapitre": 1
   },
   {
    "id": "en-be-questions",
    "titre": "Questions et négation avec être",
    "chapitre": 1
   },
   {
    "id": "en-present",
    "titre": "Le présent : I work, she works",
    "chapitre": 1
   },
   {
    "id": "en-dont",
    "titre": "Dire non : don't, doesn't",
    "chapitre": 1
   },
   {
    "id": "en-questions",
    "titre": "Poser une question : do, does",
    "chapitre": 1
   },
   {
    "id": "en-want",
    "titre": "Vouloir : I want to, I'd like",
    "chapitre": 1
   },
   {
    "id": "en-have",
    "titre": "Avoir : I have, she has",
    "chapitre": 1
   },
   {
    "id": "en-going-to",
    "titre": "Le futur : I'm going to, I'll",
    "chapitre": 1
   },
   {
    "id": "en-like",
    "titre": "Aimer : I like, I love",
    "chapitre": 1
   },
   {
    "id": "en-my-your",
    "titre": "Mon, ton, son : my, your, his, her",
    "chapitre": 1
   },
   {
    "id": "en-numbers",
    "titre": "Compter de 1 à 10",
    "chapitre": 2
   },
   {
    "id": "en-letters",
    "titre": "Les lettres et les sons",
    "chapitre": 2
   },
   {
    "id": "en-plural",
    "titre": "Un, le, les : a, an, the",
    "chapitre": 2
   },
   {
    "id": "en-colors",
    "titre": "Les couleurs",
    "chapitre": 2
   },
   {
    "id": "en-prices",
    "titre": "Grands nombres et prix",
    "chapitre": 2
   },
   {
    "id": "en-food",
    "titre": "Les aliments",
    "chapitre": 2
   },
   {
    "id": "en-past",
    "titre": "Le passé : worked, went, did",
    "chapitre": 2
   },
   {
    "id": "en-fruits",
    "titre": "Fruits et légumes",
    "chapitre": 2
   },
   {
    "id": "en-table",
    "titre": "Cuisiner et manger",
    "chapitre": 2
   },
   {
    "id": "en-can",
    "titre": "Pouvoir et devoir : can, have to",
    "chapitre": 2
   },
   {
    "id": "en-shopping",
    "titre": "Faire les courses",
    "chapitre": 2
   },
   {
    "id": "en-family",
    "titre": "La famille",
    "chapitre": 2
   },
   {
    "id": "en-because",
    "titre": "Et, mais, parce que",
    "chapitre": 2
   },
   {
    "id": "en-days",
    "titre": "Les jours et l'heure",
    "chapitre": 2
   }
  ],
  "echelle": [
   {
    "sorte": "c",
    "t": "How are you?",
    "tr": "Comment vas-tu ?",
    "lecon": 1,
    "voix": "anglais-0",
    "choix": [
     "Bonjour",
     "Ça va bien, et toi ?",
     "Comment vas-tu ?"
    ],
    "bon": "Comment vas-tu ?"
   },
   {
    "sorte": "c",
    "t": "I'm at home",
    "tr": "Je suis à la maison",
    "lecon": 2,
    "voix": "anglais-1",
    "choix": [
     "Je suis à la maison",
     "Je viens de Paris",
     "Nous sommes ensemble"
    ],
    "bon": "Je suis à la maison"
   },
   {
    "sorte": "c",
    "t": "What's your name?",
    "tr": "Comment t'appelles-tu ?",
    "lecon": 6,
    "voix": "anglais-2",
    "choix": [
     "Comment t'appelles-tu ?",
     "Quel est ton métier ?",
     "Tu parles anglais ?"
    ],
    "bon": "Comment t'appelles-tu ?"
   },
   {
    "sorte": "d",
    "t": "I want to eat",
    "tr": "Je veux manger",
    "lecon": 7,
    "voix": "anglais-3",
    "choix": [
     "I want to sleep",
     "I want to eat",
     "I want some water"
    ],
    "bon": "I want to eat",
    "voixDe": {
     "I want to sleep": "anglais-4",
     "I want to eat": "anglais-3",
     "I want some water": "anglais-5"
    }
   },
   {
    "sorte": "b",
    "t": "Do you like dogs?",
    "tr": "Tu aimes les chiens ?",
    "lecon": 10,
    "voix": "anglais-6",
    "mots": [
     "Do",
     "you",
     "like",
     "dogs"
    ],
    "alt": [],
    "tuiles": [
     "like",
     "song",
     "Do",
     "spiders",
     "dogs",
     "you"
    ]
   },
   {
    "sorte": "c",
    "t": "It's twenty dollars",
    "tr": "Ça coûte vingt dollars",
    "lecon": 16,
    "voix": "anglais-7",
    "choix": [
     "C'est trop cher",
     "Ça coûte vingt dollars",
     "Trente-cinq"
    ],
    "bon": "Ça coûte vingt dollars"
   },
   {
    "sorte": "b",
    "t": "I saw your brother",
    "tr": "J'ai vu ton frère",
    "lecon": 18,
    "voix": "anglais-8",
    "mots": [
     "I",
     "saw",
     "your",
     "brother"
    ],
    "alt": [],
    "tuiles": [
     "was",
     "your",
     "brother",
     "yesterday",
     "I",
     "saw"
    ]
   },
   {
    "sorte": "d",
    "t": "Can you help me?",
    "tr": "Tu peux m'aider ?",
    "lecon": 21,
    "voix": "anglais-9",
    "choix": [
     "We have to wait",
     "She has to work",
     "Can you help me?"
    ],
    "bon": "Can you help me?",
    "voixDe": {
     "We have to wait": "anglais-10",
     "She has to work": "anglais-11",
     "Can you help me?": "anglais-9"
    }
   },
   {
    "sorte": "b",
    "t": "It's late, so I'm leaving",
    "tr": "Il est tard, donc je m'en vais",
    "lecon": 24,
    "voix": "anglais-12",
    "mots": [
     "It's",
     "late",
     "so",
     "I'm",
     "leaving"
    ],
    "alt": [
     "It's late, so I am leaving",
     "It is late, so I'm leaving",
     "It is late, so I am leaving"
    ],
    "tuiles": [
     "can't",
     "late",
     "leaving",
     "I'm",
     "so",
     "It's",
     "coffee"
    ]
   }
  ],
  "jour": [
   {
    "sorte": "d",
    "t": "Good morning",
    "tr": "Bonjour",
    "lecon": 1,
    "voix": "anglais-13",
    "h": 8,
    "quoi": "Tu arrives. Tu salues tout le monde.",
    "choix": [
     "Good morning",
     "Good evening",
     "How are you?"
    ],
    "bon": "Good morning",
    "voixDe": {
     "Good morning": "anglais-13",
     "Good evening": "anglais-14",
     "How are you?": "anglais-0"
    }
   },
   {
    "sorte": "d",
    "t": "What's your name?",
    "tr": "Comment t'appelles-tu ?",
    "lecon": 6,
    "voix": "anglais-2",
    "h": 10,
    "quoi": "Tu rencontres quelqu’un. Tu demandes son prénom.",
    "choix": [
     "Where do you live?",
     "What does it mean?",
     "What's your name?"
    ],
    "bon": "What's your name?",
    "voixDe": {
     "Where do you live?": "anglais-15",
     "What does it mean?": "anglais-16",
     "What's your name?": "anglais-2"
    }
   },
   {
    "sorte": "d",
    "t": "I want to eat",
    "tr": "Je veux manger",
    "lecon": 7,
    "voix": "anglais-3",
    "h": 12,
    "quoi": "Il est midi, tu as faim. Tu le dis.",
    "choix": [
     "I want some water",
     "I want to sleep",
     "I want to eat"
    ],
    "bon": "I want to eat",
    "voixDe": {
     "I want some water": "anglais-5",
     "I want to sleep": "anglais-4",
     "I want to eat": "anglais-3"
    }
   },
   {
    "sorte": "d",
    "t": "I'm going to call you",
    "tr": "Je vais t'appeler",
    "lecon": 9,
    "voix": "anglais-17",
    "h": 15,
    "quoi": "Tu dois filer. Tu promets d’appeler.",
    "choix": [
     "She's going to be late",
     "Are you going to come?",
     "I'm going to call you"
    ],
    "bon": "I'm going to call you",
    "voixDe": {
     "She's going to be late": "anglais-18",
     "Are you going to come?": "anglais-19",
     "I'm going to call you": "anglais-17"
    }
   },
   {
    "sorte": "d",
    "t": "Pass me the salt, please",
    "tr": "Passe-moi le sel, s'il te plaît",
    "lecon": 20,
    "voix": "anglais-20",
    "h": 19,
    "quoi": "On dîne. Il te manque le sel.",
    "choix": [
     "Pass me the salt, please",
     "What are you doing?",
     "Don't touch it!"
    ],
    "bon": "Pass me the salt, please",
    "voixDe": {
     "Pass me the salt, please": "anglais-20",
     "What are you doing?": "anglais-21",
     "Don't touch it!": "anglais-22"
    }
   },
   {
    "sorte": "d",
    "t": "Can you help me?",
    "tr": "Tu peux m'aider ?",
    "lecon": 21,
    "voix": "anglais-9",
    "h": 20,
    "quoi": "Il faut tout ranger. Tu demandes un coup de main.",
    "choix": [
     "Can you help me?",
     "We have to wait",
     "She has to work"
    ],
    "bon": "Can you help me?",
    "voixDe": {
     "Can you help me?": "anglais-9",
     "We have to wait": "anglais-10",
     "She has to work": "anglais-11"
    }
   },
   {
    "sorte": "d",
    "t": "I'm staying because it's raining",
    "tr": "Je reste parce qu'il pleut",
    "lecon": 24,
    "voix": "anglais-23",
    "h": 22,
    "quoi": "On t’invite à sortir, mais il pleut. Tu expliques.",
    "choix": [
     "I'm staying because it's raining",
     "I want to, but I can't",
     "It's late, so I'm leaving"
    ],
    "bon": "I'm staying because it's raining",
    "voixDe": {
     "I'm staying because it's raining": "anglais-23",
     "I want to, but I can't": "anglais-24",
     "It's late, so I'm leaving": "anglais-12"
    }
   }
  ],
  "marches": [
   {
    "nom": "Dire bonjour",
    "t": "Good morning",
    "tr": "Bonjour",
    "voix": "anglais-13",
    "depart": 0
   },
   {
    "nom": "Dire ce que je veux",
    "t": "I want to eat",
    "tr": "Je veux manger",
    "voix": "anglais-3",
    "depart": 3
   },
   {
    "nom": "Parler de mes goûts",
    "t": "I like music",
    "tr": "J'aime la musique",
    "voix": "anglais-25",
    "depart": 4
   },
   {
    "nom": "Acheter, payer",
    "t": "It's twenty dollars",
    "tr": "Ça coûte vingt dollars",
    "voix": "anglais-7",
    "depart": 5
   },
   {
    "nom": "Expliquer pourquoi",
    "t": "I'm tired, but happy",
    "tr": "Je suis fatigué, mais heureux",
    "voix": "anglais-26",
    "depart": 7
   }
  ],
  "themes": {
   "famille": [
    23,
    11
   ],
   "voyage": [
    16,
    22,
    21
   ],
   "travail": [
    25,
    21
   ],
   "plaisir": [
    17,
    20,
    24
   ]
  },
  "mots": {
   "salut": {
    "t": "Hi",
    "tr": "Salut",
    "lecon": 1
   },
   "faim": {
    "t": "I want to eat",
    "tr": "Je veux manger",
    "lecon": 7
   },
   "bien": {
    "t": "I'm full",
    "tr": "Je n'ai plus faim",
    "lecon": 20
   },
   "secret": {
    "t": "I like your smile",
    "tr": "J'aime ton sourire",
    "lecon": 10
   }
  }
 },
 "lingala": {
  "lecons": [
   {
    "id": "lin-saludos",
    "titre": "Saluer",
    "chapitre": 1
   },
   {
    "id": "lin-zala",
    "titre": "Être : -zala",
    "chapitre": 1
   },
   {
    "id": "lin-te",
    "titre": "Dire non : te",
    "chapitre": 1
   },
   {
    "id": "lin-preguntas",
    "titre": "Poser une question : wapi, nini, nani, boni",
    "chapitre": 1
   },
   {
    "id": "lin-linga",
    "titre": "Vouloir : -linga + ko-verbe",
    "chapitre": 1
   },
   {
    "id": "lin-zala-na",
    "titre": "Avoir : -zala na",
    "chapitre": 1
   },
   {
    "id": "lin-ko",
    "titre": "Être en train de : -zali ko-",
    "chapitre": 1
   },
   {
    "id": "lin-na-ngai",
    "titre": "Mon, ton : na ngai, na yo",
    "chapitre": 1
   },
   {
    "id": "lin-imperativo",
    "titre": "Demander : l'impératif",
    "chapitre": 1
   },
   {
    "id": "lin-futuro",
    "titre": "Le futur : nako-",
    "chapitre": 1
   },
   {
    "id": "lin-nombres",
    "titre": "Compter de 1 à 10",
    "chapitre": 2
   },
   {
    "id": "lin-lettres",
    "titre": "Les lettres et les sons",
    "chapitre": 2
   },
   {
    "id": "lin-pluriel",
    "titre": "Un, plusieurs",
    "chapitre": 2
   },
   {
    "id": "lin-couleurs",
    "titre": "Les couleurs",
    "chapitre": 2
   },
   {
    "id": "lin-prix",
    "titre": "Grands nombres et prix",
    "chapitre": 2
   },
   {
    "id": "lin-bilei",
    "titre": "Les aliments",
    "chapitre": 2
   },
   {
    "id": "lin-passe",
    "titre": "Le passé : -i, -aki",
    "chapitre": 2
   },
   {
    "id": "lin-mbuma",
    "titre": "Fruits et légumes",
    "chapitre": 2
   },
   {
    "id": "lin-mesa",
    "titre": "Cuisiner et manger",
    "chapitre": 2
   },
   {
    "id": "lin-koki",
    "titre": "Pouvoir et devoir",
    "chapitre": 2
   }
  ],
  "echelle": [
   {
    "sorte": "c",
    "t": "Ndenge nini ?",
    "tr": "Comment ça va ?",
    "lecon": 1,
    "voix": "lingala-0",
    "choix": [
     "Comment ça va ?",
     "Quoi de neuf ?",
     "Merci beaucoup"
    ],
    "bon": "Comment ça va ?"
   },
   {
    "sorte": "c",
    "t": "Ozali wapi ?",
    "tr": "Où es-tu ?",
    "lecon": 2,
    "voix": "lingala-1",
    "choix": [
     "Je vais bien",
     "Où es-tu ?",
     "Je suis ici"
    ],
    "bon": "Où es-tu ?"
   },
   {
    "sorte": "c",
    "t": "Kombo na yo nani ?",
    "tr": "Comment tu t'appelles ?",
    "lecon": 4,
    "voix": "lingala-2",
    "choix": [
     "Comment tu t'appelles ?",
     "Où est-il / elle ?",
     "Qu'est-ce que c'est ?"
    ],
    "bon": "Comment tu t'appelles ?"
   },
   {
    "sorte": "d",
    "t": "Nalingi kolia",
    "tr": "Je veux manger",
    "lecon": 5,
    "voix": "lingala-3",
    "choix": [
     "Nalingi kolala",
     "Olingi nini ?",
     "Nalingi kolia"
    ],
    "bon": "Nalingi kolia",
    "voixDe": {
     "Nalingi kolala": "lingala-4",
     "Olingi nini ?": "lingala-5",
     "Nalingi kolia": "lingala-3"
    }
   },
   {
    "sorte": "b",
    "t": "Ozali kosala nini ?",
    "tr": "Qu'est-ce que tu fais ?",
    "lecon": 7,
    "voix": "lingala-6",
    "mots": [
     "Ozali",
     "kosala",
     "nini"
    ],
    "alt": [],
    "tuiles": [
     "Azali",
     "Ozali",
     "nini",
     "kosala",
     "koya"
    ]
   },
   {
    "sorte": "c",
    "t": "Tokomonana lobi",
    "tr": "On se voit demain",
    "lecon": 10,
    "voix": "lingala-7",
    "choix": [
     "Nous irons ensemble",
     "On se voit demain",
     "Je t'appellerai"
    ],
    "bon": "On se voit demain"
   },
   {
    "sorte": "d",
    "t": "Nalingi kolia mbisi",
    "tr": "Je veux manger du poisson",
    "lecon": 16,
    "voix": "lingala-8",
    "choix": [
     "Loso na madesu",
     "Nalingi musuni te",
     "Nalingi kolia mbisi"
    ],
    "bon": "Nalingi kolia mbisi",
    "voixDe": {
     "Loso na madesu": "lingala-9",
     "Nalingi musuni te": "lingala-10",
     "Nalingi kolia mbisi": "lingala-8"
    }
   },
   {
    "sorte": "b",
    "t": "Nazalaki na ndako",
    "tr": "J'étais à la maison",
    "lecon": 17,
    "voix": "lingala-11",
    "mots": [
     "Nazalaki",
     "na",
     "ndako"
    ],
    "alt": [],
    "tuiles": [
     "nini",
     "na",
     "malamu",
     "ndako",
     "Nazalaki"
    ]
   },
   {
    "sorte": "d",
    "t": "Okoki kosalisa ngai ?",
    "tr": "Tu peux m'aider ?",
    "lecon": 20,
    "voix": "lingala-12",
    "choix": [
     "Okoki koloba lisusu ?",
     "Nakoki koloba mokie",
     "Okoki kosalisa ngai ?"
    ],
    "bon": "Okoki kosalisa ngai ?",
    "voixDe": {
     "Okoki koloba lisusu ?": "lingala-13",
     "Nakoki koloba mokie": "lingala-14",
     "Okoki kosalisa ngai ?": "lingala-12"
    }
   }
  ],
  "jour": [
   {
    "sorte": "d",
    "t": "Mbote",
    "tr": "Bonjour",
    "lecon": 1,
    "voix": "lingala-15",
    "h": 8,
    "quoi": "Tu arrives. Tu salues tout le monde.",
    "non": [
     "Matondo mingi",
     "Tikala malamu"
    ],
    "choix": [
     "Matondo mingi",
     "Tikala malamu",
     "Mbote"
    ],
    "bon": "Mbote",
    "voixDe": {
     "Matondo mingi": "lingala-16",
     "Tikala malamu": "lingala-17",
     "Mbote": "lingala-15"
    }
   },
   {
    "sorte": "d",
    "t": "Kombo na yo nani ?",
    "tr": "Comment tu t'appelles ?",
    "lecon": 4,
    "voix": "lingala-2",
    "h": 10,
    "quoi": "Tu rencontres quelqu’un. Tu demandes son prénom.",
    "choix": [
     "Oyo ezali nini ?",
     "Ntango nini ?",
     "Kombo na yo nani ?"
    ],
    "bon": "Kombo na yo nani ?",
    "voixDe": {
     "Oyo ezali nini ?": "lingala-18",
     "Ntango nini ?": "lingala-19",
     "Kombo na yo nani ?": "lingala-2"
    }
   },
   {
    "sorte": "d",
    "t": "Nalingi kolia",
    "tr": "Je veux manger",
    "lecon": 5,
    "voix": "lingala-3",
    "h": 12,
    "quoi": "Il est midi, tu as faim. Tu le dis.",
    "choix": [
     "Nalingi kolala",
     "Olingi nini ?",
     "Nalingi kolia"
    ],
    "bon": "Nalingi kolia",
    "voixDe": {
     "Nalingi kolala": "lingala-4",
     "Olingi nini ?": "lingala-5",
     "Nalingi kolia": "lingala-3"
    }
   },
   {
    "sorte": "d",
    "t": "Nakobenga yo",
    "tr": "Je t'appellerai",
    "lecon": 10,
    "voix": "lingala-20",
    "h": 15,
    "quoi": "Tu dois filer. Tu promets d’appeler.",
    "choix": [
     "Nakobenga yo",
     "Okoya lelo ?",
     "Nakozela yo"
    ],
    "bon": "Nakobenga yo",
    "voixDe": {
     "Nakobenga yo": "lingala-20",
     "Okoya lelo ?": "lingala-21",
     "Nakozela yo": "lingala-22"
    }
   },
   {
    "sorte": "d",
    "t": "Nazalaki na ndako",
    "tr": "J'étais à la maison",
    "lecon": 17,
    "voix": "lingala-11",
    "h": 17,
    "quoi": "On te demande où tu étais hier.",
    "choix": [
     "Nazalaki na ndako",
     "Bakendaki na zando",
     "Tozalaki elongo"
    ],
    "bon": "Nazalaki na ndako",
    "voixDe": {
     "Nazalaki na ndako": "lingala-11",
     "Bakendaki na zando": "lingala-23",
     "Tozalaki elongo": "lingala-24"
    }
   },
   {
    "sorte": "d",
    "t": "Pesa ngai mungwa",
    "tr": "Passe-moi le sel",
    "lecon": 19,
    "voix": "lingala-25",
    "h": 19,
    "quoi": "On dîne. Il te manque le sel.",
    "choix": [
     "Pesa ngai mungwa",
     "Nazali kolamba",
     "Nalingi komela café"
    ],
    "bon": "Pesa ngai mungwa",
    "voixDe": {
     "Pesa ngai mungwa": "lingala-25",
     "Nazali kolamba": "lingala-26",
     "Nalingi komela café": "lingala-27"
    }
   },
   {
    "sorte": "d",
    "t": "Okoki kosalisa ngai ?",
    "tr": "Tu peux m'aider ?",
    "lecon": 20,
    "voix": "lingala-12",
    "h": 20,
    "quoi": "Il faut tout ranger. Tu demandes un coup de main.",
    "choix": [
     "Okoki koloba lisusu ?",
     "Okoki kosalisa ngai ?",
     "Nakoki koloba mokie"
    ],
    "bon": "Okoki kosalisa ngai ?",
    "voixDe": {
     "Okoki koloba lisusu ?": "lingala-13",
     "Okoki kosalisa ngai ?": "lingala-12",
     "Nakoki koloba mokie": "lingala-14"
    }
   }
  ],
  "marches": [
   {
    "nom": "Dire bonjour",
    "t": "Mbote",
    "tr": "Bonjour",
    "voix": "lingala-15",
    "depart": 0
   },
   {
    "nom": "Dire ce que je veux",
    "t": "Nalingi kolia",
    "tr": "Je veux manger",
    "voix": "lingala-3",
    "depart": 3
   },
   {
    "nom": "Dire ce que je fais",
    "t": "Nazali kosala",
    "tr": "Je suis en train de travailler",
    "voix": "lingala-28",
    "depart": 4
   },
   {
    "nom": "Parler de demain",
    "t": "Tokomonana lobi",
    "tr": "On se voit demain",
    "voix": "lingala-7",
    "depart": 5
   },
   {
    "nom": "Raconter hier",
    "t": "Nalalaki malamu",
    "tr": "J'ai bien dormi",
    "voix": "lingala-29",
    "depart": 7
   }
  ],
  "themes": {
   "famille": [
    8,
    19
   ],
   "voyage": [
    15,
    20
   ],
   "travail": [
    11,
    20
   ],
   "plaisir": [
    16,
    19
   ]
  },
  "mots": {
   "salut": {
    "t": "Mbote",
    "tr": "Bonjour",
    "lecon": 1
   },
   "faim": {
    "t": "Nazali na nzala",
    "tr": "J'ai faim",
    "lecon": 6
   },
   "bien": {
    "t": "Nazali malamu",
    "tr": "Je vais bien",
    "lecon": 2
   },
   "secret": {
    "t": "Nalingi yo",
    "tr": "Je t'aime",
    "lecon": 5
   }
  }
 }
}
export const DRAPEAUX = {"lingala":"<path d=\"M0 0h32v32H0z\" fill=\"#4d9fdc\" /> <path d=\"M-2 35.5 35.5-2\" stroke=\"#fbc84b\" stroke-width=\"10.5\" /> <path d=\"M-2 35.5 35.5-2\" stroke=\"#d2434f\" stroke-width=\"6.4\" /> <path d=\"M9.3 5.6L10.5 8.04L13.2 8.43L11.25 10.33L11.71 13.02L9.3 11.75L6.89 13.02L7.35 10.33L5.4 8.43L8.1 8.04Z\" fill=\"#fbc84b\" stroke=\"#fbc84b\" stroke-width=\"1.1\" stroke-linejoin=\"round\" />","espagnol":"<path d=\"M0 0h32v32H0z\" fill=\"#d2434f\" /> <path d=\"M0 8.5h32v15H0z\" fill=\"#fbc84b\" />","anglais":"<path d=\"M0 0h32v32H0z\" fill=\"#fffdf8\" /> <path d=\"M0 2.3h32M0 11.44h32M0 20.58h32M0 29.7h32\" stroke=\"#d2434f\" stroke-width=\"4.57\" /> <path d=\"M0 0h17.5v18.29H0z\" fill=\"#244c78\" /> <path d=\"M8 4.3L8.56 5.43L9.81 5.61L8.9 6.49L9.12 7.74L8 7.15L6.88 7.74L7.1 6.49L6.19 5.61L7.44 5.43ZM13.8 4.3L14.36 5.43L15.61 5.61L14.7 6.49L14.92 7.74L13.8 7.15L12.68 7.74L12.9 6.49L11.99 5.61L13.24 5.43ZM5.3 8.7L5.86 9.83L7.11 10.01L6.2 10.89L6.42 12.14L5.3 11.55L4.18 12.14L4.4 10.89L3.49 10.01L4.74 9.83ZM10.9 8.7L11.46 9.83L12.71 10.01L11.8 10.89L12.02 12.14L10.9 11.55L9.78 12.14L10 10.89L9.09 10.01L10.34 9.83ZM8 13.1L8.56 14.23L9.81 14.41L8.9 15.29L9.12 16.54L8 15.95L6.88 16.54L7.1 15.29L6.19 14.41L7.44 14.23ZM13.8 13.1L14.36 14.23L15.61 14.41L14.7 15.29L14.92 16.54L13.8 15.95L12.68 16.54L12.9 15.29L11.99 14.41L13.24 14.23Z\" fill=\"#fffdf8\" stroke=\"#fffdf8\" stroke-width=\".5\" stroke-linejoin=\"round\" />","français":"<path d=\"M0 0h32v32H0z\" fill=\"#fffdf8\" /> <path d=\"M0 0h11v32H0z\" fill=\"#244c78\" /> <path d=\"M21 0h11v32H21z\" fill=\"#d2434f\" />","portugais":"<path d=\"M0 0h32v32H0z\" fill=\"#d2434f\" /> <path d=\"M0 0h13v32H0z\" fill=\"#2f8a62\" /> <circle cx=\"13\" cy=\"16\" r=\"6.6\" fill=\"#fbc84b\" /> <path d=\"M9.9 12.4h6.2v4.1a3.1 3.1 0 0 1-6.2 0z\" fill=\"#fffdf8\" stroke=\"#d2434f\" stroke-width=\"1.5\" stroke-linejoin=\"round\" />"}
export const LOGO = 'M 632.113 459.4 C 690.737 452.374 769.287 485.538 776.981 552.069 C 781.447 590.68 745.21 637.432 703.672 616.758 C 677.109 603.538 681.759 556.401 659.732 537.892 C 640.967 522.125 614.275 523.326 598.211 542.804 C 571.399 575.94 577.867 631.723 610.673 658.459 C 651.759 691.943 696.571 672.104 733.475 644.654 C 739.513 640.163 744.452 637.053 752.116 636.439 L 753.325 636.348 C 763.799 640.957 767.673 650.523 768.621 661.465 C 774.083 733.794 713.667 782.575 647.143 791.034 C 557.314 802.455 482.084 737.859 472.724 648.458 C 467.716 603.849 480.667 559.08 508.717 524.034 C 539.545 486.27 583.922 464.252 632.113 459.4 z M 1107.2 545.352 C 1111.85 544.8 1119.81 544.446 1124.35 545.379 C 1145.09 549.648 1138.04 573.274 1142.72 580.33 L 1144.82 580.567 C 1149.18 578.055 1158.05 567.165 1163.54 562.572 C 1178.29 550.142 1197.43 544.209 1216.62 546.126 C 1239.29 548.326 1260.19 562.252 1274.05 579.828 C 1317.19 634.572 1315.28 728.625 1259.66 774.567 C 1235.44 794.575 1199.24 802.504 1171.75 784.798 C 1165.15 780.547 1155.73 769.679 1148.53 768.871 C 1142.14 771.405 1146.02 780.755 1147.44 785.955 C 1151.98 796.794 1163.9 810.24 1165.48 820.728 C 1175.39 886.605 1014.39 893.896 1025.33 821.961 C 1027.13 810.074 1035.33 802.048 1039.78 791.543 C 1059.75 744.452 1068.81 684.501 1046.55 636.596 C 1041.41 626.154 1026.75 610.967 1025.55 599.381 C 1022.05 565.509 1082.38 548.605 1107.2 545.352 z M 1514.05 545.413 C 1522.81 545.026 1529.68 545.744 1537.96 546.87 C 1560.56 549.94 1583.35 566.034 1577.2 591.471 C 1573.86 605.274 1560.65 617.109 1552.76 628.672 C 1540.69 646.353 1531.48 664.573 1523.44 684.331 C 1490.27 755.004 1471.03 872.211 1372.47 873.844 C 1331.51 874.523 1273.2 844.979 1287.74 795.668 C 1293.85 774.908 1318.22 756.196 1340.27 763.774 C 1371.98 774.28 1380.88 821.102 1420.17 799.133 C 1428.95 792.983 1432.98 786.585 1438.33 777.698 C 1435.65 777.965 1432.97 778.215 1430.29 778.45 C 1327.5 787.37 1364.29 703.131 1326.17 641.836 C 1322.7 636.248 1319.69 628.791 1315.83 623.661 C 1309.09 614.731 1297.4 608.269 1296.76 595.856 C 1295.77 559.436 1345.43 547.176 1372.72 546.048 C 1428.39 543.746 1451.99 562.689 1433.6 617.956 C 1428.02 634.732 1427.09 666.368 1441.49 678.766 C 1452.01 687.833 1466.1 689.128 1475.55 676.97 C 1486.06 662.813 1484.98 641.858 1477.38 626.58 C 1470.47 612.52 1457.74 601.329 1456.07 585.132 C 1455.26 577.837 1457.51 570.534 1462.28 564.958 C 1473.74 551.31 1497.13 546.815 1514.05 545.413 z M 892.557 545.401 C 919.941 541.277 962.113 550.339 982.116 569.983 C 1016.49 603.742 996.939 651.892 1009.25 693.004 C 1014.33 709.961 1035.55 719.48 1034.03 739.85 C 1033.66 750.664 1029.44 757.222 1021.91 764.805 C 1005.58 781.251 978.802 792.303 955.821 792.071 C 943.915 791.951 928.09 789.218 921.639 778.581 C 919.729 775.431 914.922 769.789 912.54 766.795 C 911.572 765.578 908.685 763.685 907.731 764.088 C 900.955 766.951 891.267 777.575 885.607 780.635 C 872.39 787.782 856.456 792.081 841.737 791.903 C 817.782 791.613 801.618 785.008 785.078 768.331 C 767.78 747.677 769.989 724.809 780.669 701.414 C 807.35 642.658 878.701 665.612 918.437 628.809 C 924.622 623.08 927.237 606.036 918.777 600.628 C 894.757 584.683 874.21 618.14 857.699 632.898 C 836.23 652.088 790.716 651.765 788.548 616.16 C 785.667 568.845 854.772 548.725 892.557 545.401 z M 1173.44 617.176 C 1213.41 614.009 1219.96 706.074 1175.87 720.649 C 1132.36 724.038 1139.96 663.364 1151.09 638.002 C 1155.83 627.199 1162.49 621.018 1173.44 617.176 z M 894.64 682.195 C 915.776 681.735 917.046 696.552 908.607 713.38 C 904.404 721.761 893.879 726.239 884.675 727.847 C 880.965 727.371 877.732 727.055 874.423 725.209 C 870.526 723.065 867.691 719.404 866.589 715.095 C 862.355 697.872 880.269 685.897 894.64 682.195 z'
export const MORCEAUX = {"attend":[0,7.3333],"parle":[7.3333,9.1333],"fete":[9.1333,13.6333],"doute":[13.6333,15.5333]}
export const RENCONTRE = {"dort":[0,4,true],"reveil":[4,8.6,false],"attend":[8.6,12.2667,true],"parle":[12.2667,14.2667,false],"doute":[14.2667,16.1667,false],"joie":[16.1667,19.2667,false],"gamelle":[19.2667,23.2667,false],"faim":[23.2667,27.2667,true],"ditfaim":[27.2667,29.6667,false],"non":[29.6667,32.2667,false],"mange":[32.2667,39.8667,false],"vacalin":[39.8667,41.0667,false],"calin":[41.0667,43.4667,true],"fincalin":[43.4667,45.1667,false],"danse":[45.1667,49.5667,false],"tendre":[49.5667,54.1667,false]}
