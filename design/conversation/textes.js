// Ce que dit l'animal. Il s'intéresse vraiment : chaque réponse a sa réaction, il rebondit dessus, et il s'en souvient à la fin.
export const DE = { lingala: 'le lingala', espagnol: "l'espagnol", anglais: "l'anglais" }
export const UN = { lingala: 'lingala', espagnol: 'espagnol', anglais: 'anglais' }
// Les cinq, une seule version chacun (les mâles) ; son : sa voix dans l'app ; mange : le bruit de son repas
export const QUI = {
  'chat-gris': { nom: 'Le chat', trait: 'Câlin, un peu diva. Il vit dans un salon.', son: 'chat', mange: 'eat_kibble', pattes: 'Toutes les quatre.' },
  'renard-roux': { nom: 'Le renard', trait: 'Malin et joueur. Il vit dans la prairie.', son: 'renard', mange: 'eat_fruit', pattes: 'Toutes les quatre.' },
  'alpaga-noir': { nom: "L'alpaga", trait: 'Zen, jamais pressé. Il vit dans la prairie.', son: 'alpaga', mange: 'eat_fruit', pattes: 'Toutes les quatre.' },
  'lemur-roux': { nom: 'Le lémur', trait: 'Curieux de tout. Il vit dans la prairie.', son: 'lemur', mange: 'eat_fruit', pattes: 'Toutes les quatre.' },
  caneton: { nom: 'Le caneton', trait: "Petit, mais bavard. Il vit au bord de l'eau.", son: 'canard', mange: 'eat_fruit', pattes: 'Les deux.' },
}
export const CHOIX = { titre: 'Qui vas-tu réveiller ?', bouton: "C'est lui", note: 'Vous ne vous quitterez plus.' }
export const ACCUEIL = 'On apprend quelle langue, toi et moi ?'
export const REVEIL = ['Chut… il dort.', 'Touche-le tout doucement.', 'Oh… bonjour, toi.', "La première personne qu'il voit, c'est toi."]
export const LANGUE = { lingala: '« Mbote ! » C’est « bonjour », en lingala. Mon tout premier mot !', espagnol: '« ¡Hola! » C’est « salut », en espagnol. Mon tout premier mot !', anglais: '« Hi! » C’est « salut », en anglais. Mon tout premier mot !' }
export const NOM = ["Je n'ai pas encore de nom. Tu m'en donnes un ?", n => `${n} ! C'est moi, ça ! Je le garde pour toujours.`]
export const PRENOM = ["Et toi, c'est quoi ton prénom ?", p => `${p}… J'aime bien. Je m'en souviendrai.`]
export const POURQUOI = {
  q: (p, l) => `Raconte-moi, ${p}. Pourquoi ${DE[l]} ?`,
  choix: [['famille', 'Pour mes proches', 'proches'], ['voyage', 'Pour voyager', 'voyage'], ['travail', 'Travail ou études', 'travail'], ['plaisir', 'Pour le plaisir', 'plaisir']],
}
// rebond : [réaction et question, [id, réponse, ce qu'il en dit, « pour… » (dit à la personne)]]
export const REBOND = {
  famille: ["Oh, c'est beau, ça. Qui veux-tu surprendre en premier ?", [
    ['amour', 'Mon amour', "J'imagine déjà sa tête quand tu lui parleras !", 'pour parler avec ton amour'],
    ['parents', 'Mes parents', "Ils vont être fiers. Moi, je le suis déjà !", 'pour parler avec tes parents'],
    ['anciens', 'Mes grands-parents', "Ils doivent avoir plein d'histoires à te raconter.", 'pour parler avec tes grands-parents'],
    ['amis', 'Mes amis', "Chut… On ne leur dit rien. Ce sera la surprise.", 'pour surprendre tes amis']]],
  voyage: ["Un voyage ! Tu m'emmènes ? C'est pour quand ?", [
    ['bientot', 'Bientôt', "Alors on commence par ce qui te servira sur place.", 'pour ton voyage qui approche'],
    ['annee', 'Cette année', "Parfait, on a le temps de bien faire.", 'pour ton voyage de cette année'],
    ['jour', "Un jour, j'en rêve", "Les plus beaux voyages commencent comme ça.", 'pour ce voyage dont tu rêves']]],
  travail: ["Ça, c'est du courage. Tu en auras besoin pour quoi ?", [
    ['collegues', 'Parler à des collègues', "À la pause café, tu vas les étonner.", 'pour parler avec tes collègues'],
    ['examen', 'Passer un examen', "On va s'y préparer ensemble, sans stress.", 'pour ton examen'],
    ['emploi', 'Trouver un travail', F => `Je croise les pattes pour toi. ${F.pattes}`, 'pour ton futur travail']]],
  plaisir: ["La meilleure des raisons ! Qu'est-ce qui te donne envie ?", [
    ['musique', 'La musique', "Bientôt, tu chanteras les vraies paroles.", 'pour comprendre tes chansons'],
    ['cuisine', 'La cuisine', "Tu me parles de cuisine, et moi j'ai faim.", 'pour ta passion de la cuisine'],
    ['films', 'Les films', "Un jour, tu couperas les sous-titres.", 'pour tes films sans sous-titres'],
    ['gens', 'Les gens', "Moi aussi, j'aime les rencontres. Regarde : toi !", 'pour tes futures rencontres']]],
}
export const AGE = {
  q: "Et tu as quel âge ? Moi, je viens d'arriver.", pourquoi: 'Ta tranche me suffit. Capy se découvre à partir de 13 ans.',
  choix: [['enfant', 'Moins de 13 ans', 'moins de 13 ans'], ['ado', '13 à 17 ans', 'entre 13 et 17 ans'], ['jeune', '18 à 29 ans', 'entre 18 et 29 ans'], ['adulte', '30 à 49 ans', 'entre 30 et 49 ans'], ['grand', '50 ans ou plus', '50 ans ou plus']],
  dit: { ado: "Tu commences tôt. Bien vu !", jeune: 'Le bel âge pour les grandes conversations.', adulte: "Et toujours l'envie d'apprendre. J'adore ça.", grand: "Tu dois en savoir, des choses. Tu me raconteras ?" },
}
export const NIVEAU = {
  q: l => `Dernière question : tu parles déjà un peu ${UN[l]} ?`,
  choix: [['debut', 'Pas un mot', "un seul mot, pour l'instant"], ['mots', 'Quelques mots', 'quelques mots'], ['debrouille', 'Je me débrouille', 'de quoi me débrouiller']],
  dit: { debut: 'Génial ! On part de zéro, ensemble. Je ne te lâche pas.', mots: "Quelques mots, c'est déjà une porte ouverte.", debrouille: 'Ah oui ? Là, je suis curieux.' },
}
export const EMAIL = [p => `Je ne voudrais pas t'oublier, ${p}. Je t'écris où ?`, "C'est noté. Comme ça, je te retrouverai toujours."]
export const SECRET = ["Il nous faut un mot de passe. Un secret, rien qu'à nous deux.", "Chut… Je n'ai même pas regardé."]
export const PROPOSE = "Tu me montres ce que tu sais ? Quelques phrases, sans note. Tu t'arrêtes quand tu veux."
export const CONSIGNE = { c: 'Et ça, tu comprends ?', d: 'Comment tu dirais ça ?', b: 'Remets les mots dans le bon ordre.' }
export const JUSTE = ['Oui !', 'Exactement.', 'Tu caches bien ton jeu !', 'Encore juste. Je note, je note.', "Dis donc, tu m'épates.", 'Impeccable.', 'Tu parles mieux que moi !', 'Oui, encore !', 'Magnifique.']
export const RATE = ["Pas grave, je te l'apprendrai.", 'Celle-là, on la verra ensemble.', "C'est noté : on la travaillera.", 'Merci, ça m’aide à te connaître.']
export const FIN = (p, n) => (n > 5 ? `${p}, tu m'as épaté ! Je sais exactement par où commencer.` : `Merci, ${p}. Maintenant, je te connais un peu mieux.`)
export const moi = t => t.replace(/\bton\b/g, 'mon').replace(/\bta\b/g, 'ma').replace(/\btes\b/g, 'mes').replace('dont tu rêves', 'dont je rêve')
