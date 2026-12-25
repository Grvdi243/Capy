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
export const MORCEAUX = {"attend":[0,7.3333],"parle":[7.3333,9.1333],"fete":[9.1333,13.6333],"doute":[13.6333,15.5333]}
export const RENCONTRE = {"dort":[0,4,true],"reveil":[4,8.6,false],"attend":[8.6,12.2667,true],"parle":[12.2667,14.2667,false],"doute":[14.2667,16.1667,false],"joie":[16.1667,19.2667,false],"gamelle":[19.2667,23.2667,false],"faim":[23.2667,27.2667,true],"ditfaim":[27.2667,29.6667,false],"non":[29.6667,32.2667,false],"mange":[32.2667,39.8667,false],"vacalin":[39.8667,41.0667,false],"calin":[41.0667,43.4667,true],"fincalin":[43.4667,45.1667,false],"danse":[45.1667,49.5667,false],"tendre":[49.5667,54.1667,false]}
export const TETES = {"renard-roux":{"dort":[0.6,0.345],"attend":[0.56,0.365],"faim":[0.52,0.365]},"chat-gris":{"dort":[0.642,0.327],"attend":[0.556,0.381],"faim":[0.523,0.38]},"alpaga-noir":{"dort":[0.599,0.321],"attend":[0.51,0.355],"faim":[0.57,0.36]},"lemur-roux":{"dort":[0.622,0.302],"attend":[0.51,0.355],"faim":[0.573,0.355]},"caneton":{"dort":[0.605,0.289],"attend":[0.51,0.361],"faim":[0.6,0.353]}}
