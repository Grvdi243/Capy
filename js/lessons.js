// ============================================================
//  LES LEÇONS : une leçon = une structure de phrase.
//  Règles : une phrase n'apparaît que dans UNE leçon ; ne jamais renommer un id ;
//  lingala : verified: true seulement après relecture de Glady.
//  Après toute modification : node tools/check_lessons.mjs
// ============================================================
export const COURSES = {
  // Qui apprend le lingala lit les sens et les explications en français (tous deux parlent français)
  lingala: {
    cast: { mbayo: "Junior", abi: "Merveille" }, // personnages des scènes (voix → prénom)
    flag: "🇨🇩",
    lessons: [
      {
        id: "lin-saludos", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Le matin, Junior passe chez Merveille avant d'aller au travail.",
          lines: [
            { who: "mbayo", t: "Mbote, Merveille !", tr: "Bonjour, Merveille !" },
            { who: "abi", t: "Mbote na yo, Junior. Olalaki malamu ?", tr: "Bonjour à toi, Junior. Tu as bien dormi ?" },
            { who: "mbayo", t: "Oui, nalalaki malamu. Bongo yo ?", tr: "Oui, j'ai bien dormi. Et toi ?" },
            { who: "abi", t: "Ngai malamu. Sango nini ?", tr: "Moi, ça va. Quoi de neuf ?" },
            { who: "mbayo", t: "Sango te.", tr: "Rien de neuf." },
          ],
        },
        title: "Saluer",
        explain: "Mbote se dit à toute heure. Pour demander des nouvelles, on dit Sango nini ? (quoi de neuf ?). Na yo veut dire « à toi ».",
        breakdown: [["Mbote", "bonjour"], ["na", "à"], ["yo", "toi"]],
        items: [
          { t: "Mbote", tr: "Bonjour" },
          { t: "Mbote na yo", tr: "Bonjour à toi" },
          { t: "Sango nini ?", tr: "Quoi de neuf ?" },
          { t: "Sango te", tr: "Rien de neuf" },
          { t: "Ndenge nini ?", tr: "Comment ça va ?" },
          { t: "Malamu / bien", tr: "Bien" },
          { t: "Ngai malamu, bongo yo ?", tr: "Moi, ça va, et toi ?" },
          { t: "Olalaki malamu ?", tr: "Tu as bien dormi ?" },
          { t: "Matondo mingi", tr: "Merci beaucoup" },
          { t: "Limbisa ngai", tr: "Pardon" },
          { t: "Tikala malamu", tr: "Au revoir (à celui qui reste)" },
          { t: "Kende malamu", tr: "Au revoir (à celui qui part)" },
        ],
        drills: [
          { q: "Réponds : Sango nini ?", a: "Sango te", wrong: ["Mbote na yo", "Kende malamu"] },
          { q: "Réponds : Ndenge nini ?", a: "Malamu / bien", wrong: ["Limbisa ngai", "Tikala malamu"] },
        ],
      },
      {
        id: "lin-zala", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Junior attend Merveille au marché ; il l'appelle, elle n'est pas là.",
          lines: [
            { who: "mbayo", t: "Allo, Merveille ? Ozali wapi ?", tr: "Allô, Merveille ? Où es-tu ?" },
            { who: "abi", t: "Nazali na ndako. Ozali wapi ?", tr: "Je suis à la maison. Où es-tu ?" },
            { who: "mbayo", t: "Nazali awa, na zando.", tr: "Je suis ici, au marché." },
            { who: "abi", t: "Limbisa ngai !", tr: "Pardon !" },
          ],
        },
        title: "Être : -zala",
        explain: "La personne se colle au verbe : na- (je), o- (tu), a- (il/elle), to- (nous), bo- (vous), ba- (ils/elles), e- (une chose). Nazali = je suis.",
        breakdown: [["Na", "je"], ["zali", "suis"], ["malamu", "bien"]],
        items: [
          { t: "Nazali malamu", tr: "Je vais bien", alt: ["Ngai nazali malamu"] },
          { t: "Ozali malamu ?", tr: "Tu vas bien ?" },
          { t: "Azali malamu", tr: "Il / elle va bien" },
          { t: "Tozali malamu", tr: "Nous allons bien" },
          { t: "Nazali awa", tr: "Je suis ici" },
          { t: "Ozali wapi ?", tr: "Où es-tu ?" },
          { t: "Bazali awa", tr: "Ils sont ici" },
          { t: "Azali na ndako", tr: "Il / elle est à la maison" },
          { t: "Ozali kitoko", tr: "Tu es beau / belle" },
          { t: "Ezali elengi", tr: "C'est délicieux" },
        ],
        drills: [
          { q: "Pour « tu » : Nazali awa", a: "Ozali awa", wrong: ["Azali awa", "Tozali awa"] },
          { q: "Pour « nous » : Nazali malamu", a: "Tozali malamu", wrong: ["Bazali malamu", "Ozali malamu"] },
          { q: "Pour « ils » : Azali awa", a: "Bazali awa", wrong: ["Bozali awa", "Nazali awa"] },
        ],
      },
      {
        id: "lin-te", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Junior cherche son ami Yannick chez Merveille.",
          lines: [
            { who: "mbayo", t: "Mbote, Merveille. Yannick azali awa ?", tr: "Bonjour, Merveille. Yannick est ici ?" },
            { who: "abi", t: "Te, azali awa te.", tr: "Non, il n'est pas ici." },
            { who: "mbayo", t: "Azali wapi ?", tr: "Où est-il ?" },
            { who: "abi", t: "Nayebi te.", tr: "Je ne sais pas." },
            { who: "mbayo", t: "Malamu, matondo.", tr: "D'accord, merci." },
          ],
        },
        title: "Dire non : te",
        explain: "Pour dire non, on ajoute te à la fin de la phrase. Rien d'autre ne change : Nayebi (je sais) → Nayebi te (je ne sais pas).",
        breakdown: [["Na", "je"], ["yebi", "sais"], ["te", "pas"]],
        items: [
          { t: "Nayebi", tr: "Je sais" },
          { t: "Nayebi te", tr: "Je ne sais pas" },
          { t: "Nayoki", tr: "J'ai compris" },
          { t: "Nayoki te", tr: "Je n'ai pas compris" },
          { t: "Nazali malamu te", tr: "Je ne vais pas bien" },
          { t: "Ezali malamu te", tr: "Ce n'est pas bien" },
          { t: "Azali awa te", tr: "Il / elle n'est pas ici" },
          { t: "Oui", tr: "Oui" },
          { t: "Te", tr: "Non" },
          { t: "Te, matondo", tr: "Non, merci" },
        ],
        drills: [
          { q: "Au négatif : Nayoki", a: "Nayoki te", wrong: ["Te nayoki", "Nayoki mingi"] },
          { q: "Au négatif : Ozali awa", a: "Ozali awa te", wrong: ["Te ozali awa", "Ozali te awa"] },
        ],
      },
      {
        id: "lin-preguntas", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Au marché, Merveille achète des bananes plantains à Junior.",
          lines: [
            { who: "abi", t: "Mbote, tata. Oyo ezali nini ?", tr: "Bonjour, monsieur. Qu'est-ce que c'est ?" },
            { who: "mbayo", t: "Ezali makemba.", tr: "Ce sont des bananes plantains." },
            { who: "abi", t: "Talo boni ?", tr: "Combien ça coûte ?" },
            { who: "mbayo", t: "Nkoto moko.", tr: "Mille (francs)." },
            { who: "abi", t: "Malamu. Matondo !", tr: "D'accord. Merci !" },
          ],
        },
        title: "Poser une question : wapi, nini, nani, boni",
        explain: "Le mot de la question se met à la fin de la phrase : wapi (où), nini (quoi), nani (qui), boni (comment / combien), ntango nini (quand).",
        breakdown: [["O", "tu"], ["kei", "vas"], ["wapi", "où"]],
        items: [
          { t: "Okei wapi ?", tr: "Où vas-tu ?" },
          { t: "Owuti wapi ?", tr: "D'où viens-tu ?" },
          { t: "Azali wapi ?", tr: "Où est-il / elle ?" },
          { t: "Oyo ezali nini ?", tr: "Qu'est-ce que c'est ?" },
          { t: "Nini ?", tr: "Quoi ?" },
          { t: "Ye nani ?", tr: "Qui est-ce ?" },
          { t: "Kombo na yo nani ?", tr: "Comment tu t'appelles ?" },
          { t: "Talo boni ?", tr: "Combien ça coûte ?" },
          { t: "Ntango nini ?", tr: "Quand ?" },
          { t: "Boni ?", tr: "Comment ?" },
        ],
        drills: [
          { q: "Demande : où est-elle ?", a: "Azali wapi ?", wrong: ["Azali nani ?", "Azali boni ?"] },
          { q: "Demande : d'où viens-tu ?", a: "Owuti wapi ?", wrong: ["Okei wapi ?", "Olingi nini ?"] },
        ],
      },
      {
        id: "lin-linga", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Le soir, Merveille demande à Junior ce qu'il veut manger.",
          lines: [
            { who: "abi", t: "Olingi kolia nini ?", tr: "Qu'est-ce que tu veux manger ?" },
            { who: "mbayo", t: "Nalingi kolia pondu.", tr: "Je veux manger du pondu." },
            { who: "abi", t: "Pondu ezali te. Olingi loso ?", tr: "Il n'y a pas de pondu. Tu veux du riz ?" },
            { who: "mbayo", t: "Oui, nalingi loso.", tr: "Oui, je veux du riz." },
          ],
        },
        title: "Vouloir : -linga + ko-verbe",
        explain: "Nalingi = je veux / j'aime. Pour « je veux faire quelque chose », le verbe se met à l'infinitif avec ko- : kolia (manger), komela (boire), kokende (partir), kolala (dormir).",
        breakdown: [["Na", "je"], ["lingi", "veux"], ["ko-lia", "manger"]],
        items: [
          { t: "Nalingi kolia", tr: "Je veux manger" },
          { t: "Nalingi komela mayi", tr: "Je veux boire de l'eau" },
          { t: "Nalingi kolala", tr: "Je veux dormir" },
          { t: "Nalingi kokende", tr: "Je veux partir" },
          { t: "Nalingi yo", tr: "Je t'aime" },
          { t: "Nalingi yo mingi", tr: "Je t'aime beaucoup" },
          { t: "Olingi nini ?", tr: "Qu'est-ce que tu veux ?" },
          { t: "Olingi kolia ?", tr: "Tu veux manger ?" },
          { t: "Nalingi te", tr: "Je ne veux pas" },
          { t: "Tolingi kokende", tr: "Nous voulons partir" },
        ],
        drills: [
          { q: "Pour « tu » : Nalingi kolia", a: "Olingi kolia", wrong: ["Alingi kolia", "Nalingi kolia te"] },
          { q: "Au négatif : Nalingi kolala", a: "Nalingi kolala te", wrong: ["Te nalingi kolala", "Nalingi kolala mingi"] },
        ],
      },
      {
        id: "lin-zala-na", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Junior rentre du travail ; Merveille l'accueille.",
          lines: [
            { who: "abi", t: "Ozali na nzala ?", tr: "Tu as faim ?" },
            { who: "mbayo", t: "Te, nazali na posa ya komela.", tr: "Non, j'ai soif." },
            { who: "abi", t: "Mayi ezali awa.", tr: "Il y a de l'eau ici." },
            { who: "mbayo", t: "Matondo. Nazali na libonza mpo na yo.", tr: "Merci. J'ai un cadeau pour toi." },
            { who: "abi", t: "Mpo na ngai ? Matondo mingi !", tr: "Pour moi ? Merci beaucoup !" },
          ],
        },
        title: "Avoir : -zala na",
        explain: "Pour « avoir », on dit « être avec » : Nazali na nzala = j'ai faim (mot à mot : je suis avec la faim).",
        breakdown: [["Na", "je"], ["zali", "suis"], ["na", "avec"], ["nzala", "faim"]],
        items: [
          { t: "Nazali na nzala", tr: "J'ai faim" },
          { t: "Nazali na posa ya komela", tr: "J'ai soif" },
          { t: "Ozali na nzala ?", tr: "Tu as faim ?" },
          { t: "Nazali na mbongo te", tr: "Je n'ai pas d'argent" },
          { t: "Nazali na mosala", tr: "J'ai du travail / Je suis au travail" },
          { t: "Nazali na libonza mpo na yo", tr: "J'ai un cadeau pour toi" },
          { t: "Ozali na ntango ?", tr: "Tu as le temps ?" },
          { t: "Tozali na ntango", tr: "Nous avons le temps" },
          { t: "Nazali na mpasi", tr: "J'ai mal / Je souffre" },
          { t: "Azali na mwana", tr: "Il / elle a un enfant" },
        ],
        drills: [
          { q: "Au négatif : Nazali na nzala", a: "Nazali na nzala te", wrong: ["Te nazali na nzala", "Nazali nzala te"] },
          { q: "Demande à « tu » : Nazali na ntango", a: "Ozali na ntango ?", wrong: ["Azali na ntango ?", "Nazali na ntango ?"] },
        ],
      },
      {
        id: "lin-ko", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Merveille attend Junior depuis longtemps ; elle l'appelle.",
          lines: [
            { who: "abi", t: "Ozali kosala nini ?", tr: "Qu'est-ce que tu fais ?" },
            { who: "mbayo", t: "Nazali kolia.", tr: "Je suis en train de manger." },
            { who: "abi", t: "Nazali kozela yo !", tr: "Je t'attends !" },
            { who: "mbayo", t: "Limbisa ngai. Nazali koya.", tr: "Pardon. J'arrive." },
          ],
        },
        title: "Être en train de : -zali ko-",
        explain: "Pour dire ce que tu fais maintenant : -zali + ko-verbe. Nazali kolia = je suis en train de manger.",
        breakdown: [["Na", "je"], ["zali", "suis"], ["ko-lia", "en train de manger"]],
        items: [
          { t: "Nazali kolia", tr: "Je suis en train de manger" },
          { t: "Ozali kosala nini ?", tr: "Qu'est-ce que tu fais ?" },
          { t: "Nazali kosala", tr: "Je suis en train de travailler" },
          { t: "Nazali koya", tr: "J'arrive" },
          { t: "Nazali kokanisa yo", tr: "Je pense à toi" },
          { t: "Nazali koyekola lingala", tr: "J'apprends le lingala" },
          { t: "Azali kolala", tr: "Il / elle dort" },
          { t: "Tozali kotambola", tr: "Nous nous promenons" },
          { t: "Ozali koseka", tr: "Tu ris" },
          { t: "Nazali kozela yo", tr: "Je t'attends" },
        ],
        drills: [
          { q: "Pour « il / elle » : Nazali kolia", a: "Azali kolia", wrong: ["Ozali kolia", "Nalingi kolia"] },
          { q: "Dis « je suis en train d'attendre »", a: "Nazali kozela", wrong: ["Nalingi kozela", "Nazali zela"] },
        ],
      },
      {
        id: "lin-na-ngai", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Merveille montre une photo de sa famille à Junior.",
          lines: [
            { who: "abi", t: "Tala, oyo libota na ngai.", tr: "Regarde, c'est ma famille." },
            { who: "mbayo", t: "Ye nani ?", tr: "Qui est-ce ?" },
            { who: "abi", t: "Ye mama na ngai.", tr: "C'est ma mère." },
            { who: "mbayo", t: "Mama na yo azali kitoko !", tr: "Ta mère est belle !" },
            { who: "abi", t: "Matondo !", tr: "Merci !" },
          ],
        },
        title: "Mon, ton : na ngai, na yo",
        explain: "Le possessif se met après la chose : ndako na ngai = ma maison (la maison de moi). na ngai (mon), na yo (ton), na ye (son), na biso (notre).",
        breakdown: [["Ndako", "maison"], ["na", "de"], ["ngai", "moi"]],
        items: [
          { t: "Ndako na ngai", tr: "Ma maison" },
          { t: "Bolingo na ngai", tr: "Mon amour" },
          { t: "Motema na ngai", tr: "Mon cœur" },
          { t: "Moninga na ngai", tr: "Mon ami / mon amie" },
          { t: "Mama na yo", tr: "Ta mère" },
          { t: "Kombo na ngai Christina", tr: "Je m'appelle Christina" },
          { t: "Ndako na yo ezali wapi ?", tr: "Où est ta maison ?" },
          { t: "Mwana na biso", tr: "Notre enfant" },
          { t: "Mosala na ngai", tr: "Mon travail" },
          { t: "Libota na ngai", tr: "Ma famille" },
        ],
        drills: [
          { q: "Dis « ton amour »", a: "Bolingo na yo", wrong: ["Na yo bolingo", "Bolingo na ngai"] },
          { q: "Dis « notre maison »", a: "Ndako na biso", wrong: ["Ndako na ngai", "Biso na ndako"] },
        ],
      },
      {
        id: "lin-imperativo", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Junior arrive chez Merveille après une longue marche.",
          lines: [
            { who: "abi", t: "Yaka awa, vanda.", tr: "Viens ici, assieds-toi." },
            { who: "mbayo", t: "Matondo. Pesa ngai mayi.", tr: "Merci. Donne-moi de l'eau." },
            { who: "abi", t: "Zela moke… Tala.", tr: "Attends un peu… Tiens." },
            { who: "mbayo", t: "Matondo mingi !", tr: "Merci beaucoup !" },
          ],
        },
        title: "Demander : l'impératif",
        explain: "Pour demander quelque chose à quelqu'un, on utilise le verbe seul, sans personne : Yaka ! (viens !), Zela ! (attends !). Avec to- devant, c'est « allons… » : Tokende ! (allons-y !).",
        breakdown: [["Benga", "appelle"], ["ngai", "moi"]],
        items: [
          { t: "Yaka awa", tr: "Viens ici" },
          { t: "Zela moke", tr: "Attends un peu" },
          { t: "Benga ngai", tr: "Appelle-moi" },
          { t: "Salisa ngai", tr: "Aide-moi !" },
          { t: "Pesa ngai mayi", tr: "Donne-moi de l'eau" },
          { t: "Vanda awa", tr: "Assieds-toi ici" },
          { t: "Tala oyo", tr: "Regarde ça" },
          { t: "Yoka ngai", tr: "Écoute-moi" },
          { t: "Tokende", tr: "Allons-y !" },
          { t: "Okoki koloba malembe ?", tr: "Tu peux parler plus lentement ?" },
        ],
        drills: [
          { q: "Demande : écoute-moi !", a: "Yoka ngai", wrong: ["Nayokaki", "Ngai yoka"] },
          { q: "Demande : viens ici !", a: "Yaka awa", wrong: ["Nayei awa", "Awa yaka"] },
        ],
      },
      {
        id: "lin-futuro", verified: true,
        // Scène Junior ↔ Merveille (voix Mbayo, Abi) : visible seulement une fois relue par Glady (verified: true)
        scene: {
          verified: true, // relue par Glady le 18/12/2026
          where: "Le soir, Junior s'en va ; ils prévoient de se revoir.",
          lines: [
            { who: "mbayo", t: "Nakokende sikoyo.", tr: "Je vais partir maintenant." },
            { who: "abi", t: "Okoya lobi ?", tr: "Tu viendras demain ?" },
            { who: "mbayo", t: "Oui, nakoya lobi. Nakobenga yo.", tr: "Oui, je viendrai demain. Je t'appellerai." },
            { who: "abi", t: "Malamu, nakozela yo. Kende malamu !", tr: "D'accord, je t'attendrai. Au revoir !" },
            { who: "mbayo", t: "Tikala malamu.", tr: "Au revoir." },
          ],
        },
        title: "Le futur : nako-",
        explain: "Pour le futur, on met ko entre la personne et le verbe : Nakobenga yo = je t'appellerai. nako- (je), oko- (tu), ako- (il/elle), toko- (nous).",
        breakdown: [["Na", "je"], ["ko", "(futur)"], ["benga", "appellerai"], ["yo", "te"]],
        items: [
          { t: "Nakobenga yo", tr: "Je t'appellerai" },
          { t: "Nakobenga yo lobi", tr: "Je t'appellerai demain" },
          { t: "Tokomonana", tr: "On se reverra" },
          { t: "Tokomonana lobi", tr: "On se voit demain" },
          { t: "Nakoya", tr: "Je viendrai" },
          { t: "Okoya lelo ?", tr: "Tu viendras aujourd'hui ?" },
          { t: "Nakozela yo", tr: "Je t'attendrai" },
          { t: "Nakolinga yo ntango nyonso", tr: "Je t'aimerai toujours" },
          { t: "Tokokende elongo", tr: "Nous irons ensemble" },
          { t: "Nakoyekola mingi", tr: "J'apprendrai beaucoup" },
        ],
        drills: [
          { q: "Pour « nous » : Nakokende", a: "Tokokende", wrong: ["Nakokende", "Okokende"] },
          { q: "Dis « je t'attendrai »", a: "Nakozela yo", wrong: ["Nazali kozela yo", "Nakobenga yo"] },
        ],
      },
    ],
  },

  // Glady apprend l'espagnol : explications en français
  espagnol: {
    cast: { esau: "Andrés", matilda: "Gabriela" }, // personnages des scènes (voix → prénom)
    flag: "🇪🇨", // Christina est équatorienne
    lessons: [
      {
        id: "es-saludos", verified: true,
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Le matin, Andrés croise Gabriela, qui part au travail en courant.",
          lines: [
            { who: "esau", t: "¡Buenos días, Gabriela!", tr: "Bonjour, Gabriela !" },
            { who: "matilda", t: "Hola, Andrés. ¿Qué tal?", tr: "Salut, Andrés. Ça va ?" },
            { who: "esau", t: "Muy bien, ¿y tú?", tr: "Très bien, et toi ?" },
            { who: "matilda", t: "Bien, gracias. ¡Hasta luego!", tr: "Bien, merci. À plus tard !" },
            { who: "esau", t: "¡Hasta luego!", tr: "À plus tard !" },
          ],
        },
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
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Gabriela n'est pas venue ; Andrés l'appelle pour avoir des nouvelles.",
          lines: [
            { who: "esau", t: "Hola, ¿dónde estás?", tr: "Salut, où es-tu ?" },
            { who: "matilda", t: "Estoy en casa. Estoy un poco enferma.", tr: "Je suis à la maison. Je suis un peu malade." },
            { who: "esau", t: "¿Cómo estás ahora?", tr: "Comment tu vas maintenant ?" },
            { who: "matilda", t: "Estoy cansada, pero estoy bien.", tr: "Je suis fatiguée, mais ça va." },
            { who: "esau", t: "Descansa, Gabriela.", tr: "Repose-toi, Gabriela." },
          ],
        },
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
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "À une fête, Andrés et Gabriela se rencontrent pour la première fois.",
          lines: [
            { who: "esau", t: "Hola, soy Andrés. ¿Y tú?", tr: "Salut, je suis Andrés. Et toi ?" },
            { who: "matilda", t: "Soy Gabriela. ¿De dónde eres?", tr: "Je suis Gabriela. D'où viens-tu ?" },
            { who: "esau", t: "Soy de Tulcán. ¿Y tú?", tr: "Je suis de Tulcán. Et toi ?" },
            { who: "matilda", t: "Soy de Quito.", tr: "Je suis de Quito." },
            { who: "esau", t: "¡Somos casi vecinos!", tr: "On est presque voisins !" },
          ],
        },
        title: "Être (identité) : ser",
        explain: "Ser sert pour ce qui te définit : nom, origine, caractère, l'heure. Soy, eres, es, somos, sois, son. Astuce : ce qui peut changer d'ici demain → estar ; ce qui te définit → ser.",
        breakdown: [["Eres", "tu es"], ["muy", "très"], ["guapa", "belle"]],
        items: [
          { t: "Soy estudiante", tr: "Je suis étudiant", alt: ["Yo soy estudiante"] },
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
      {
        id: "es-no", verified: true,
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Andrés propose à Gabriela d'aller au cinéma.",
          lines: [
            { who: "esau", t: "¿Vamos al cine hoy?", tr: "On va au cinéma aujourd'hui ?" },
            { who: "matilda", t: "Hoy no puedo. No tengo tiempo.", tr: "Aujourd'hui, je ne peux pas. Je n'ai pas le temps." },
            { who: "esau", t: "¿Y mañana?", tr: "Et demain ?" },
            { who: "matilda", t: "Todavía no sé.", tr: "Je ne sais pas encore." },
            { who: "esau", t: "No pasa nada.", tr: "Ce n'est pas grave." },
          ],
        },
        title: "Dire non : no",
        explain: "Pour mettre une phrase au négatif, on place simplement no devant le verbe : entiendo → no entiendo. Il n'y a pas de « pas » à ajouter.",
        breakdown: [["No", "ne… pas"], ["entiendo", "je comprends"]],
        items: [
          { t: "No entiendo", tr: "Je ne comprends pas", alt: ["Yo no entiendo"] },
          { t: "No sé", tr: "Je ne sais pas", alt: ["Yo no sé"] },
          { t: "No estoy cansado", tr: "Je ne suis pas fatigué" },
          { t: "No es difícil", tr: "Ce n'est pas difficile" },
          { t: "No pasa nada", tr: "Ce n'est pas grave" },
          { t: "No tengo tiempo", tr: "Je n'ai pas le temps" },
          { t: "Hoy no puedo", tr: "Aujourd'hui, je ne peux pas" },
          { t: "No, gracias", tr: "Non, merci" },
          { t: "Todavía no", tr: "Pas encore" },
          { t: "Nada", tr: "Rien" },
        ],
        drills: [
          { q: "Au négatif : Estoy bien", a: "No estoy bien", wrong: ["Estoy no bien", "Estoy bien no"] },
          { q: "Au négatif : Es tarde", a: "No es tarde", wrong: ["Es no tarde", "Es tarde no"] },
        ],
      },
      {
        id: "es-preguntas", verified: true,
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Au marché, Gabriela achète des mangues à Andrés.",
          lines: [
            { who: "matilda", t: "Buenas tardes. ¿Cuánto cuesta el mango?", tr: "Bonjour. Combien coûte la mangue ?" },
            { who: "esau", t: "Un dólar.", tr: "Un dollar." },
            { who: "matilda", t: "¿Por qué tan caro?", tr: "Pourquoi si cher ?" },
            { who: "esau", t: "¡Porque está muy rico!", tr: "Parce qu'elle est délicieuse !" },
            { who: "matilda", t: "Bueno, deme dos.", tr: "Bon, donnez-m'en deux." },
          ],
        },
        title: "Poser une question",
        explain: "Les mots interrogatifs portent un accent : qué (quoi), dónde (où), cuándo (quand), quién (qui), cómo (comment), cuánto (combien), por qué (pourquoi). Le point d'interrogation s'ouvre aussi au début : ¿…?",
        breakdown: [["¿Qué", "que"], ["haces?", "fais-tu"]],
        items: [
          { t: "¿Qué haces?", tr: "Qu'est-ce que tu fais ?" },
          { t: "¿Cómo te llamas?", tr: "Comment t'appelles-tu ?" },
          { t: "¿Cuándo vienes?", tr: "Quand viens-tu ?" },
          { t: "¿Por qué?", tr: "Pourquoi ?" },
          { t: "¿Cuánto cuesta?", tr: "Combien ça coûte ?" },
          { t: "¿Qué hora es?", tr: "Quelle heure est-il ?" },
          { t: "¿Adónde vas?", tr: "Où vas-tu ?" },
          { t: "¿Con quién estás?", tr: "Avec qui es-tu ?" },
          { t: "¿Qué pasa?", tr: "Qu'est-ce qui se passe ?" },
          { t: "¿Me entiendes?", tr: "Tu me comprends ?" },
        ],
        drills: [
          { q: "Où vas-tu ?", a: "¿Adónde vas?", wrong: ["¿Cuándo vas?", "¿Qué vas?"] },
          { q: "Quand viens-tu ?", a: "¿Cuándo vienes?", wrong: ["¿Dónde vienes?", "¿Cómo vienes?"] },
        ],
      },
      {
        id: "es-quiero", verified: true,
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Le soir, Andrés et Gabriela se demandent quoi faire.",
          lines: [
            { who: "esau", t: "¿Qué quieres hacer?", tr: "Qu'est-ce que tu veux faire ?" },
            { who: "matilda", t: "Quiero comer algo.", tr: "Je veux manger quelque chose." },
            { who: "esau", t: "¿Qué quieres comer?", tr: "Qu'est-ce que tu veux manger ?" },
            { who: "matilda", t: "Quiero comer un encebollado.", tr: "Je veux manger un encebollado (soupe de poisson)." },
            { who: "esau", t: "Yo también quiero.", tr: "Moi aussi, j'en veux." },
          ],
        },
        title: "Vouloir : quiero + infinitif",
        explain: "Quiero = je veux, suivi d'un verbe à l'infinitif (-ar, -er, -ir) : quiero comer. Quiero, quieres, quiere, queremos, queréis, quieren. Te quiero = je t'aime.",
        breakdown: [["Quiero", "je veux"], ["comer", "manger"]],
        items: [
          { t: "Quiero comer", tr: "Je veux manger", alt: ["Yo quiero comer"] },
          { t: "Quiero dormir", tr: "Je veux dormir", alt: ["Yo quiero dormir"] },
          { t: "¿Quieres salir?", tr: "Tu veux sortir ?" },
          { t: "Te quiero", tr: "Je t'aime" },
          { t: "Te quiero mucho", tr: "Je t'aime beaucoup" },
          { t: "¿Qué quieres comer?", tr: "Qu'est-ce que tu veux manger ?" },
          { t: "Quiero verte", tr: "Je veux te voir" },
          { t: "Quiero aprender lingala", tr: "Je veux apprendre le lingala" },
          { t: "Queremos viajar", tr: "Nous voulons voyager" },
          { t: "No quiero ir", tr: "Je ne veux pas y aller" },
        ],
        drills: [
          { q: "Avec « tú » : Quiero comer", a: "Quieres comer", wrong: ["Quiere comer", "Queremos comer"] },
          { q: "Je veux dormir :", a: "Quiero dormir", wrong: ["Quiero duermo", "Quiero a dormir"] },
        ],
      },
      {
        id: "es-tengo", verified: true,
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Andrés rentre du travail ; Gabriela l'accueille.",
          lines: [
            { who: "matilda", t: "¿Tienes hambre?", tr: "Tu as faim ?" },
            { who: "esau", t: "No, pero tengo sed.", tr: "Non, mais j'ai soif." },
            { who: "matilda", t: "Hay agua en la cocina.", tr: "Il y a de l'eau dans la cuisine." },
            { who: "esau", t: "Gracias. Tengo que trabajar un poco más.", tr: "Merci. Je dois encore travailler un peu." },
            { who: "matilda", t: "¿Todavía? Tienes que descansar.", tr: "Encore ? Tu dois te reposer." },
          ],
        },
        title: "Avoir : tengo",
        explain: "Tener = avoir : tengo, tienes, tiene, tenemos, tenéis, tienen. La faim, la soif, le froid, la peur et l'âge se disent avec tener : tengo hambre (j'ai faim). Tengo que + infinitif = je dois.",
        breakdown: [["Tengo", "j'ai"], ["hambre", "faim"]],
        items: [
          { t: "Tengo hambre", tr: "J'ai faim", alt: ["Yo tengo hambre"] },
          { t: "Tengo sed", tr: "J'ai soif", alt: ["Yo tengo sed"] },
          { t: "Tengo frío", tr: "J'ai froid" },
          { t: "Tengo sueño", tr: "J'ai sommeil" },
          { t: "¿Tienes tiempo?", tr: "Tu as le temps ?" },
          { t: "¿Cuántos años tienes?", tr: "Quel âge as-tu ?" },
          { t: "Tengo que trabajar", tr: "Je dois travailler" },
          { t: "Tengo una pregunta", tr: "J'ai une question" },
          { t: "Tenemos un gato", tr: "Nous avons un chat" },
          { t: "Tengo miedo", tr: "J'ai peur" },
        ],
        drills: [
          { q: "J'ai faim :", a: "Tengo hambre", wrong: ["Estoy hambre", "Soy hambre"] },
          { q: "Je dois travailler :", a: "Tengo que trabajar", wrong: ["Tengo trabajar", "Tengo de trabajar"] },
        ],
      },
      {
        id: "es-voy-a", verified: true,
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Il est tard : Andrés rentre chez lui, ils parlent de demain.",
          lines: [
            { who: "esau", t: "Es tarde. Voy a casa.", tr: "Il est tard. Je rentre à la maison." },
            { who: "matilda", t: "¿Qué vas a hacer mañana?", tr: "Qu'est-ce que tu vas faire demain ?" },
            { who: "esau", t: "Voy a estudiar. ¿Y tú?", tr: "Je vais étudier. Et toi ?" },
            { who: "matilda", t: "Voy a visitar a mi madre.", tr: "Je vais rendre visite à ma mère." },
            { who: "esau", t: "Bueno, voy a llamarte. ¡Hasta mañana!", tr: "Bon, je vais t'appeler. À demain !" },
          ],
        },
        title: "Futur proche : voy a + infinitif",
        explain: "Ir = aller : voy, vas, va, vamos, vais, van. Voy a + infinitif = je vais (faire) : voy a comer. C'est le futur le plus utilisé à l'oral. ¡Vamos! = allons-y.",
        breakdown: [["Voy", "je vais"], ["a", "(à)"], ["llamarte", "t'appeler"]],
        items: [
          { t: "Voy a llamarte", tr: "Je vais t'appeler" },
          { t: "Voy a dormir", tr: "Je vais dormir" },
          { t: "Voy a casa", tr: "Je rentre à la maison" },
          { t: "¿Vas a venir?", tr: "Tu vas venir ?" },
          { t: "Vamos a comer", tr: "On va manger" },
          { t: "¡Vamos!", tr: "Allons-y !" },
          { t: "Voy a estudiar español", tr: "Je vais étudier l'espagnol" },
          { t: "Va a llover", tr: "Il va pleuvoir" },
          { t: "Vamos a vernos mañana", tr: "On va se voir demain" },
          { t: "¿Qué vas a hacer?", tr: "Qu'est-ce que tu vas faire ?" },
        ],
        drills: [
          { q: "Avec « nosotros » : Voy a comer", a: "Vamos a comer", wrong: ["Van a comer", "Vas a comer"] },
          { q: "Je vais dormir :", a: "Voy a dormir", wrong: ["Voy dormir", "Voy a duermo"] },
        ],
      },
      {
        id: "es-gustar", verified: true,
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Gabriela a cuisiné pour Andrés.",
          lines: [
            { who: "matilda", t: "¿Te gusta la comida?", tr: "Tu aimes le repas ?" },
            { who: "esau", t: "¡Me encanta! ¿Qué es?", tr: "J'adore ! Qu'est-ce que c'est ?" },
            { who: "matilda", t: "Es locro de papa.", tr: "C'est un locro (soupe de pommes de terre)." },
            { who: "esau", t: "Me gusta mucho. ¿Te gusta cocinar?", tr: "Ça me plaît beaucoup. Tu aimes cuisiner ?" },
            { who: "matilda", t: "Sí, me gusta cocinar para ti.", tr: "Oui, j'aime cuisiner pour toi." },
          ],
        },
        title: "Aimer : me gusta",
        explain: "Gustar fonctionne à l'envers : la chose « plaît » à quelqu'un. Me gusta = ça me plaît. Avec un pluriel : me gustan. Me (à moi), te (à toi), le (à lui / elle), nos (à nous).",
        breakdown: [["Me", "à moi"], ["gusta", "plaît"], ["bailar", "danser"]],
        items: [
          { t: "Me gusta bailar", tr: "J'aime danser" },
          { t: "Me gusta mucho", tr: "Ça me plaît beaucoup" },
          { t: "¿Te gusta?", tr: "Ça te plaît ?" },
          { t: "No me gusta", tr: "Je n'aime pas ça" },
          { t: "Me gustas", tr: "Tu me plais" },
          { t: "Me gustan los perros", tr: "J'aime les chiens" },
          { t: "¿Te gusta la comida?", tr: "Tu aimes le repas ?" },
          { t: "Nos gusta viajar", tr: "Nous aimons voyager" },
          { t: "Me encanta", tr: "J'adore" },
          { t: "Me encanta tu sonrisa", tr: "J'adore ton sourire" },
        ],
        drills: [
          { q: "J'aime les chiens :", a: "Me gustan los perros", wrong: ["Me gusta los perros", "Yo gusto los perros"] },
          { q: "Ça te plaît ?", a: "¿Te gusta?", wrong: ["¿Me gusta?", "¿Tú gustas?"] },
        ],
      },
      {
        id: "es-mi-tu", verified: true,
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Gabriela cherche son téléphone avant de partir.",
          lines: [
            { who: "matilda", t: "¿Dónde está mi teléfono?", tr: "Où est mon téléphone ?" },
            { who: "esau", t: "¿Tu teléfono? No sé.", tr: "Ton téléphone ? Je ne sais pas." },
            { who: "matilda", t: "Tengo que llamar a mi madre.", tr: "Je dois appeler ma mère." },
            { who: "esau", t: "¡Mira! Está en tu bolso.", tr: "Regarde ! Il est dans ton sac." },
            { who: "matilda", t: "¡Gracias, mi amor!", tr: "Merci, mon amour !" },
          ],
        },
        title: "Mon, ton : mi, tu",
        explain: "Le possessif se met devant : mi casa (ma maison), tu casa (ta maison), su casa (sa maison), nuestra casa (notre maison). Au pluriel : mis, tus, sus.",
        breakdown: [["Mi", "mon"], ["amor", "amour"]],
        items: [
          { t: "Mi amor", tr: "Mon amour" },
          { t: "Mi familia", tr: "Ma famille" },
          { t: "Tu casa", tr: "Ta maison" },
          { t: "Mis amigos", tr: "Mes amis" },
          { t: "Su nombre", tr: "Son nom" },
          { t: "Nuestra casa", tr: "Notre maison" },
          { t: "¿Dónde está mi teléfono?", tr: "Où est mon téléphone ?" },
          { t: "Mi madre", tr: "Ma mère" },
          { t: "Tus ojos son bonitos", tr: "Tes yeux sont beaux" },
          { t: "Tu hermano", tr: "Ton frère" },
        ],
        drills: [
          { q: "Mes amis :", a: "Mis amigos", wrong: ["Mi amigos", "Mío amigos"] },
          { q: "Notre maison :", a: "Nuestra casa", wrong: ["Nuestro casa", "Nos casa"] },
        ],
      },
      {
        id: "es-imperativo", verified: true,
        // Scène Gabriela ↔ Andrés (voix Matilda, Esaú ; espagnol d'Équateur, vérifié par Claude)
        scene: {
          verified: true,
          where: "Gabriela rentre des courses avec un sac très lourd.",
          lines: [
            { who: "matilda", t: "Andrés, ¡ayúdame, por favor!", tr: "Andrés, aide-moi, s'il te plaît !" },
            { who: "esau", t: "Espera un momento… ¡Ya voy!", tr: "Attends un moment… J'arrive !" },
            { who: "matilda", t: "Ten cuidado, es pesado.", tr: "Fais attention, c'est lourd." },
            { who: "esau", t: "¡Uf! ¿Qué hay aquí?", tr: "Ouf ! Qu'est-ce qu'il y a là-dedans ?" },
            { who: "matilda", t: "¡Papas para el locro!", tr: "Des pommes de terre pour le locro !" },
          ],
        },
        title: "Demander : l'impératif",
        explain: "Pour demander à quelqu'un (tú) : verbes en -ar → -a (¡habla!), en -er / -ir → -e (¡come!). Irréguliers fréquents : ven (viens), di (dis), ten (aie). Les pronoms se collent à la fin : llámame (appelle-moi).",
        breakdown: [["Ven", "viens"], ["aquí", "ici"]],
        items: [
          { t: "Ven aquí", tr: "Viens ici" },
          { t: "Espera un momento", tr: "Attends un moment" },
          { t: "Llámame", tr: "Appelle-moi" },
          { t: "Dime", tr: "Dis-moi" },
          { t: "Ayúdame, por favor", tr: "Aide-moi, s'il te plaît" },
          { t: "Habla más despacio", tr: "Parle plus lentement" },
          { t: "Mira esto", tr: "Regarde ça" },
          { t: "Come algo", tr: "Mange quelque chose" },
          { t: "Escúchame", tr: "Écoute-moi" },
          { t: "Ten cuidado", tr: "Fais attention" },
        ],
        drills: [
          { q: "Viens ici :", a: "Ven aquí", wrong: ["Vienes aquí", "Venir aquí"] },
          { q: "Parle plus lentement :", a: "Habla más despacio", wrong: ["Hablas más despacio", "Hablar más despacio"] },
        ],
      },
    ],
  },
};
