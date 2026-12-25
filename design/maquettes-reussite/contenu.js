// Ce que Biscuit demande, ce qu'il répond, et la mini-leçon (phrases et voix de la vraie leçon « estar »)
export const NOM = 'Biscuit'
export const QUESTIONS = [
  { cle: 'pourquoi', q: 'Dis-moi, pourquoi l’espagnol ?', court: 'Pourquoi', choix: [
    ['Pour quelqu’un que j’aime', 'Alors on commence par ce qu’on se dit tous les jours.', 'Les mots qu’on se dit à deux'], ['Pour voyager', 'Alors : demander ton chemin, commander, te débrouiller.', 'Se débrouiller en voyage'],
    ['Pour le travail', 'Alors : te présenter, répondre, être à l’aise.', 'Se présenter et répondre'], ['Pour le plaisir', 'Alors on goûte à tout, sans se presser.', 'Un peu de tout, sans se presser']] },
  { cle: 'niveau', q: 'Tu connais déjà un peu ?', court: 'Niveau', choix: [
    ['Pas du tout', 'Parfait. On part de zéro, tous les deux.'], ['Quelques mots', 'Je vais voir lesquels. On ne refait pas ce que tu sais.'], ['Je me débrouille', 'Alors je te teste, et on saute le facile.']] },
  { cle: 'peur', q: 'Qu’est-ce qui te fait un peu peur ?', court: 'À travailler', choix: [
    ['Parler', 'On va parler dès le début. Juste toi et moi.', 'en commençant par parler'], ['Comprendre à l’oreille', 'On va beaucoup écouter. Ça vient vite, tu verras.', 'en commençant par écouter'], ['Tout oublier', 'Retenir, c’est mon travail. Je note tout.', 'en commençant par ce qui s’oublie']] },
  { cle: 'quand', q: 'Et je t’appelle quand ?', court: 'Rendez-vous', choix: [
    ['Le matin', 'Noté. Je viendrai te réveiller.', 'Chaque matin'], ['À midi', 'Noté. Entre deux bouchées.', 'Chaque midi'], ['Le soir', 'Noté. Juste avant de dormir.', 'Chaque soir']] },
]
export const EXOS = {
  casa: { type: 'ecoute', consigne: 'Écoute. Qu’est-ce que ça veut dire ?', voix: 'casa-matilda', dit: 'Estoy en casa', juste: 'Je suis à la maison', faux: ['Je suis fatigué', 'Il est tard'], bon: 'Ton oreille est prête.', rate: 'Tu n’as pas reconnu « Estoy en casa » à l’oreille.' },
  enfermo: { type: 'trou', consigne: 'Je suis un peu malade', avant: 'Estoy un poco', apres: '', voix: 'enfermo-esau', juste: 'enfermo', faux: ['contento', 'cansado'], bon: 'Le bon mot, du premier coup.', rate: 'Tu as cherché « enfermo », malade.' },
  donde: { type: 'choix', consigne: 'Que veut dire', enonce: '¿Dónde estás?', voix: 'donde-esau', juste: 'Où es-tu ?', faux: ['Comment vas-tu ?', 'D’où viens-tu ?'], bon: 'Exactement.', rate: 'Tu as mélangé « où » et « comment ».' },
  estudiante: { type: 'trou', consigne: 'Je suis étudiant', avant: '', apres: 'estudiante', voix: 'estudiante-esau', juste: 'Soy', faux: ['Estoy', 'Eres'], bon: 'Ce qui te définit : ser. Bien vu.', rate: 'Tu as mélangé « ser » et « estar ».' },
  comida: { type: 'mots', consigne: 'Le repas est délicieux', juste: 'La comida está rica', mots: ['rica', 'es', 'La', 'está', 'comida', 'casa'], voix: 'comida-matilda', bon: 'Toute la phrase, dans le bon ordre.', rate: 'Tu as mélangé « es » et « está ».' },
  como: { type: 'dialogue', consigne: 'Gabriela te parle. Réponds-lui.', qui: 'Gabriela', dit: '¿Cómo estás?', voix: 'como-matilda', faux: ['Es tarde'], bons: { 'Muy bien, ¿y tú?': ['bien-esau', 'adios-matilda', 'Bien, gracias. ¡Hasta luego!'], 'Estoy cansado': ['cansado-esau', 'nada-matilda', 'No pasa nada.'] }, bon: 'Tu viens de tenir ta première conversation.', rate: 'Tu n’as pas trouvé quoi répondre à « ¿Cómo estás? ».' },
}
// Ce qui fait peur passe en premier : la réponse change vraiment la leçon
export const ordre = peur => ({ 0: ['como', 'casa', 'donde', 'enfermo', 'estudiante', 'comida'], 1: ['casa', 'como', 'donde', 'enfermo', 'estudiante', 'comida'], 2: ['donde', 'enfermo', 'casa', 'estudiante', 'comida', 'como'] })[peur] ?? ['casa', 'donde', 'enfermo', 'estudiante', 'comida', 'como']
export const NOTE_AVANT = 4
