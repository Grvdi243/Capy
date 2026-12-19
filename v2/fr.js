// Texte original du jeu. Les identifiants relient les voix au scénario sans faire
// dépendre une conséquence de l'orthographe d'une réplique.
const records={}
function role(who,lines){
 for(const [id,t] of Object.entries(lines)){
  if(records[id])throw new Error('Réplique en double '+id)
  records[id]={id,who,t}
 }
}

role('narrator',{
 ad:"J’ai trouvé l’annonce dans un vieux journal. « Cherche une oreille attentive pour recueillir les histoires de la vallée. Maison fournie. »",
 doubt:"J’ai écrit que je connaissais à peine la langue du village. La réponse tenait sur une ligne. « Alors tu sauras écouter. »",
 bridge:"Trois semaines plus tard, me voilà au pont. Dans ma poche, la clé du Verger. Dans mon sac, un carnet vide.",
 directions:"Au dos de la lettre, un dessin. Deux toits, des fleurs violettes et une flèche. « Viens déjeuner à la Treille. Merveille. »",
 road:"À chaque pas, quelque chose tinte dans le panier. Je soulève le torchon. Une part de tarte aux pommes. Et deux petites fourchettes.",
 firstPage:"Ce soir, au Verger, j’ouvre le carnet. Je voulais commencer par la date de construction du pont. À la place, je dessine deux fourchettes.",
 together:"On a partagé la tarte sur une caisse, derrière les halles. Junior m’a appris le mot pour « miette ». Il en avait une sur le nez.",
 passItOn:"J’ai laissé la part sur le banc du pont. Une heure plus tard, il ne restait que l’assiette et un mot. « Demain, c’est moi qui cuisine. »",
 finalPage:"J’écris ma première phrase. « Ici, quand on coupe une tarte, on compte une personne de plus. »",
 bell:"Une feuille pliée glisse de la couverture. On y a dessiné l’horloge du beffroi. À la place du douze, quelqu’un a écrit mon prénom.",
 houseEarly:"Le plancher craque sous mon sac. Sur la table, un pot d’encre et un papier. « La première histoire est toujours la plus dure à trouver. »",
 houseLate:"La maison sent le bois et la pomme. Sous mon dessin des deux fourchettes, je laisse un peu de place pour la suite.",
 spring:"Au fond du bassin, une pièce brille. Sur la margelle, quelqu’un a gravé une question. « Qu’est-ce que tu aimerais savoir dire en arrivant ici ? »",
 schoolEarly:"Sur le tableau, des générations d’élèves ont écrit leur premier mot. Tout en bas, une petite main a dessiné une pomme.",
 schoolLate:"Je compare le dessin à l’horloge. Les aiguilles indiquent la même heure. Au dos du papier, je reconnais l’écriture de Merveille.",
 behindCounter:"Derrière la caisse, je reconnais l’annonce du journal. Le vendeur sort une feuille de son livre. Ma lettre ! J’avais rayé trois fois le mot « bonjour ».",
 lastPage:"Je rouvre le carnet. À côté des deux fourchettes, je dessine une cloche. Dans la rue, Merveille appelle. « On mange quand ? » Cette fois, je sais quoi répondre. « Maintenant ! »",
 schoolNote:"« Moi aussi, j’ai traversé le pont avec une valise. Si tu veux savoir pourquoi je suis restée, demande à Junior ce qu’il a fait de la cloche. »"
})

// À la Treille, la personne qui écoute ignore encore à qui est destinée la part.
role('abi',{
 firstHello:"Bonjour ! Je suis Merveille.",
 welcomeHere:"Ça me fait plaisir de te rencontrer !",
 offerSlice:"Tu veux une part de tarte ?",
 saveSlice:"D’accord. Je te la garde.",
 helloAgain:"Bonjour ! Tu sors de l’école ?",
 helloReply:"Quand tu vois Alma, dis-lui bonjour de ma part !",
 porchOne:"Bonjour, Junior ! Tu as encore de la farine dans les cheveux.",
 porchThree:"Pose ça. La dernière part, c’est celle du pont.",
 porchFive:"Justement. File ouvrir les halles, je te rejoins.",
 hello:"Ah, la clé du Verger ! Bonjour ! Moi, c’est Merveille.",
 errand:"Junior a oublié le panier. Tu pourrais le lui porter aux halles ? J’ai encore une tarte au four.",
 polite:"Bien sûr. Tu viens de faire un long voyage. Je me débrouillerai.",
 blunt:"Oh. Un simple « non, merci » aurait suffi.",
 sorry:"Merci de me le dire. On reprend ?",
 again:"Tu repars vers les halles ? Le panier est encore là, si tu veux.",
 cool:"Oui ? J’espère que tu ne viens pas me dire non une deuxième fois.",
 thanks:"Junior m’a rendu le panier. Alors, tu la tiens, ta première histoire ?",
 changed:"Tu as changé d’avis pour ce panier. Je suis contente de t’avoir fait confiance.",
 reconciled:"Tu sais ce que je vais retenir de ce matin ? Tu as fait demi-tour pour t’excuser. Ça compte pour moi.",
 hallTwo:"Tu en gardes toujours une de côté, même quand les étals sont vides ?",
 hallFour:"C’est ta mère qui t’a appris ça ?",
 cafeOne:"Pourquoi tu commandes toujours deux cafés alors que tu viens seul ?",
 cafeThree:"Et si personne ne vient ?",
 cafeFive:"Alors pousse ta tasse. Aujourd’hui, je m’assois.",
 cafeTogether:"Deux fourchettes dans le panier et pas une miette pour moi ?",
 cafeBench:"Un mot sur le banc du pont ? Tu as reconnu l’écriture ?",
 belfryTwo:"C’était ma première semaine ici. J’avais préparé une soupe pour tout le quartier. À midi, ma cuisine était vide.",
 belfryFour:"J’avais écrit « hier » au lieu de « demain » sur les invitations. Tout le monde croyait avoir raté le repas.",
 belfrySix:"On l’a posée sur une brouette. Junior la faisait sonner et moi, je criais le seul mot dont j’étais sûre.",
 belfryEight:"Maintenant ! Et cette fois, ils sont tous venus. J’ai décidé de rester avant même qu’on serve la soupe.",
 cafeBell:"Junior, notre histoire de cloche va finir dans le carnet. Tu la racontes ?"
})

role('mbayo',{
 firstCoffee:"Bonjour, je suis Junior. Tu veux un café ?",
 howMany:"Combien de pommes veux-tu ?",
 countTwo:"Une, deux. Les voilà !",
 basketAgain:"Tu vois mon panier ? Je l’ai laissé près des pommes.",
 basketThanks:"Merci ! Juste sous mon nez, comme toujours.",
 porchTwo:"Bonjour, Merveille. Ça tombe bien, il reste juste assez de tarte pour mon petit déjeuner.",
 porchFour:"Mais le dernier car est déjà passé !",
 hallOne:"Une pomme, deux pommes… et celle-là, sous le comptoir.",
 hallThree:"Surtout ces jours-là. C’est quand il ne reste rien que les gens hésitent à demander.",
 hallFive:"Non. Un type qui n’avait pas un sou et qui m’a donné la moitié de son déjeuner.",
 cafeTwo:"La première fois que je suis entré ici, je ne savais pas passer commande. Quelqu’un m’en a offert un.",
 cafeFour:"Je bois les deux. Après, je ne dors plus de la nuit.",
 cafeSix:"Enfin ! Ça fait trois jours que je dors mal.",
 cafeSplit:"Tu veux rire ? On a passé dix minutes à se disputer la dernière pomme.",
 cafeHand:"Non. J’ai même demandé au chauffeur du car. Il a souri, mais il n’a rien voulu dire.",
 belfryThree:"Vide ? Il y avait une marmite où j’aurais pu prendre un bain !",
 belfryFive:"Alors on a emprunté la petite cloche de l’école. On comptait bien la rendre, hein.",
 belfrySeven:"À toi de deviner. Qu’est-ce qu’elle criait, à ton avis ?",
 belfryNine:"La cloche ? Le maître d’école l’a emportée quand il a ouvert sa boutique. Va aux Bruyères. Tu l’entendras en poussant la porte.",
 cafeSecret:"Je veux bien. Merveille, tu te souviens du jour où on l’a descendue ?",
 market:"Bonjour ! C’est le panier de Merveille que tu portes ?",
 question:"Ah, la part du pont ! Dis-moi, qui vient de traverser le pont pour s’installer au Verger ?",
 reveal:"Eh bien, elle est pour toi ! Ici, on garde toujours une part pour la personne qui arrive. Pourquoi tu crois qu’il y a deux fourchettes ?",
 remembered:"Dis donc, tu n’as pas encore raconté dans ton carnet comment j’ai failli manger ton déjeuner ?",
 rememberedShare:"J’ai de la tarte, si tu veux. Et cette fois, j’ai pris trois fourchettes.",
 rememberedBench:"J’ai remis l’assiette sur le banc. Quelqu’un y a laissé deux poires ce matin."
})

// L'atelier de la place et les Bruyères sont accessibles dès le premier jour.
role('lina',{
 askName:"Bonjour ! Je m’appelle Lina. Et toi ?",
 writeName:"Quel nom dois-je écrire ici ?",
 signKite:"Merci ! Ton nom va voler !",
 littleHelp:"Tu peux m’aider ?",
 needWater:"J’ai besoin d’eau, s’il te plaît.",
 knot:"Tu as une seconde ? Ce nœud me résiste.",
 knotHelp:"Tiens ce fil, s’il te plaît. Voilà ! Merci.",
 meet:"Hé ! Tu aurais une minute ? Si je lâche ces fils, mes cerfs-volants vont finir dans la rivière.",
 thirst:"Non, je n’ai pas faim. J’ai la gorge toute sèche.",
 request:"De l’eau, s’il te plaît. Le vendeur des Bruyères remplit les bouteilles gratuitement.",
 promise:"Je t’attends ici. De toute façon, le vent a décidé que je ne bougeais plus !",
 later:"D’accord. Si tu croises mon cerf-volant de l’autre côté du pont, dis-lui de rentrer !",
 back:"Ah, te voilà ! Tu as trouvé la boutique ?",
 pause:"Prends ton temps. J’ai réussi à coincer les fils sous l’établi.",
 gift:"Merci ! Tiens, celui-ci est pour toi. C’est le premier que j’ai cousu. Regarde, la pointe est un peu de travers.",
 farewell:"Accroche-le près de ton lit. Tu verras, même à l’intérieur, il trouve un peu de vent.",
 friend:"Tiens, te revoilà ! Tu sais que j’ai attaché ma bouteille à l’établi depuis l’autre jour ?",
 friendEnd:"Passe quand tu veux. La prochaine fois, je t’apprendrai à faire les nœuds."
})
role('seller',{
 shopRequest:"Bonjour ! Qu’est-ce qu’il te faut ?",
 greenChair:"Le fauteuil vert ?",
 eightCoins:"Il coûte huit pièces.",
 reason:"C’est moi qui ai passé l’annonce. Tu sais ce qui nous a décidés ? Tout en bas, tu demandais comment prononcer nos prénoms. Personne d’autre n’avait posé la question.",
 welcome:"Bienvenue aux Bruyères ! Tu cherches quelque chose en particulier ?",
 water:"Une bouteille d’eau fraîche. Tiens, je viens de la remplir.",
 packed:"Pour Lina ? Dis-lui de faire un nœud à sa bouteille, cette fois !",
 chair:"Le vert ? Il venait du café des Terrasses. Assieds-toi, tu vas comprendre pourquoi personne ne voulait se lever.",
 price:"Huit pièces, livraison comprise. Je te le fais porter au Verger ?",
 short:"Il coûte huit pièces. Je te le mets de côté, on ne va pas se fâcher pour ça.",
 owned:"Ce fauteuil ? Je l’ai livré chez toi. Maintenant, c’est moi qui n’ai plus de quoi m’asseoir !",
 purchased:"C’est réglé. Tu le trouveras à gauche en entrant, près du tapis.",
 goodbye:"À bientôt ! Fais attention à la marche en sortant."
})
role('alma',{
 schoolWelcome:"Bonjour, moi c’est Alma. Je m’occupe de la classe du beffroi. On se connaît ?",
 dictation:"Alors, bienvenue ! Tu m’aides à relire la commande de Merveille ? Trois petites pommes pour le pont, deux grosses pour la tarte.",
 repeated:"Bien sûr ! Trois petites pommes pour le pont, deux grosses pour la tarte.",
 slowly:"Trois petites pommes… pour le pont. Deux grosses… pour la tarte.",
 lessonEnd:"Merci à toi ! Tu sais, ma première semaine ici, je ne savais dire que « plus lentement ». Ça m’a bien servi."
})
role('player',{
 myName:"Je m’appelle Iris.",
 yesPlease:"Oui, s’il vous plaît.",
 oneApple:"Une pomme, s’il vous plaît.",
 twoApples:"Deux pommes, s’il vous plaît.",
 threeApples:"Trois pommes, s’il vous plaît.",
 introduce:"Bonjour ! Je viens d’arriver dans la vallée.",
 repeat:"Vous pouvez répéter ?",
 slower:"Plus lentement, s’il vous plaît.",
 now:"Maintenant !",
 yesterday:"Hier ?",
 tomorrow:"Demain ?",
 helloBack:"Bonjour, Merveille !",
 farewellNow:"Au revoir !",
 thankYou:"Merci beaucoup !",
 take:"Oui, je m’en charge.",
 noThanks:"Non, merci.",
 refuse:"Je ne veux pas.",
 apology:"Pardon, je t’ai mal parlé.",
 deliver:"Oui, le voici.",
 sell:"Combien ça coûte ?",
 denial:"Non, c’est le mien.",
 me:"C’est moi !",
 her:"C’est Merveille.",
 you:"C’est toi, Junior.",
 share:"On la partage ?",
 bench:"Gardons-la pour la prochaine personne.",
 hungry:"Tu as faim ?",
 need:"Qu’est-ce qu’il te faut ?",
 wait:"Attends-moi ici.",
 bring:"Voilà ton eau.",
 laterOn:"Attends un peu.",
 acceptGift:"Pour moi ? Merci !",
 hiLina:"Bonjour, Lina !",
 askWater:"De l’eau, s’il vous plaît.",
 askChair:"Le fauteuil vert.",
 nothing:"Je regarde, merci.",
 takeWater:"Merci, je l’emporte.",
 budget:"Je n’ai pas assez.",
 buy:"Oui, je le prends."
})
export const lines=Object.freeze(records)
