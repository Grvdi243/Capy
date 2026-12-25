// Les points où Claude doute, posés en tête de chaque leçon du site de relecture (tools/build_relecture.mjs).
// « ? » au début : question ouverte, il faut écrire une réponse (pas de bouton « Oui »).
export const QUESTIONS = {
  "lin-nombres": ["Vous dites et écrivez bien minei, motoba, nsambo et libwa ?"],
  "lin-lettres": ["? Pour « bonne nuit », vous dites butu malamu, ou plutôt lala malamu ?", "mbwa, nguba, nzoku et nyoka : les deux voix les prononcent-elles bien ?", "? « Mon chien est ici » : tu dis mbwa na ngai azali awa, ou mbwa na ngai ezali awa ?"],
  "lin-pluriel": ["mobali → mibali, mwasi → basi : ce sont bien les pluriels que vous utilisez ?"],
  "lin-couleurs": ["Elamba ya motane (un vêtement rouge) et langi (couleur) : est-ce naturel ?"],
  "lin-prix": ["? Pour les prix, vous comptez en lingala ou plutôt en français ?"],
  "lin-bilei": ["Pour le pain et les œufs, vous dites bien limpa et maki ?", "Pour la viande, j'ai écrit musuni : c'est bien l'orthographe ?"],
  "lin-passe": ["Pour « hier », lobi eleki est-il naturel ?", "Dans la scène : boliaki (vous avez mangé) et toliaki (nous avons mangé) sont-ils bien écrits ?"],
  "lin-mbuma": ["? ndimo, c'est le citron ou l'orange pour vous ?", "etabe, avoka et payipayi : ce sont les mots que vous utilisez ?"],
  "lin-koki": ["Esengeli nakende (il faut que je parte) : est-ce correct ?"],
  "lin-zando": ["Au marché, dites-vous vraiment ezali talo mingi, kitisa talo, bakisa mokie et nazwi yango ?"],
  "lin-libota": ["baleki (petits frères) et baboti (parents) : est-ce ce que vous dites ?"],
  "lin-mpo": ["? mpe et na veulent tous les deux dire « et ». Loso mpe mbisi est-il naturel, ou plutôt loso na mbisi ?"],
  "lin-mikolo": ["? Pour les jours, dites-vous mokolo ya liboso, ou plutôt lundi en français ?", "Pour demander l'heure, dites-vous ngonga nini ?"],
};

// Ce que Claude a refait après une réponse de Glady : l'élément revient « à relire », avec cette note.
// (Un texte changé revient de lui-même ; la note est surtout utile quand seule la voix a changé.)
export const REFAITS = {
  "Ntuku misato": "Voix de Mbayo refaite.", "Ntuku mitano": "Voix de Mbayo refaite.", "Nkama": "Voix de Mbayo refaite.", "Pondu": "Voix de Mbayo refaite une 2e fois, pour dire « pondou ».",
  "Madesu": "Voix de Mbayo refaite une 2e fois, pour dire « madéssou ».", "Loso na madesu": "Voix de Mbayo refaite une 2e fois.",
  "Soso": "Corrigé (avant : nsoso), avec de nouvelles voix.", "Mbisi ezali te. Olingi soso ?": "Corrigé, nouvelle voix.", "Oui, soso ezali elengi !": "Corrigé, nouvelle voix.",
  "Lipa": "Corrigé (avant : limpa), avec de nouvelles voix.", "Musuni": "Remplace nyama. Je garde niama (animal) pour une leçon sur les animaux.", "Nalingi musuni te": "Corrigé, avec de nouvelles voix.",
  "Naye": "Corrigé (avant : nayei), avec de nouvelles voix.", "Baye": "Corrigé (avant : bayei), avec de nouvelles voix.", "Nalie malamu": "Corrigé (avant : nalei), avec de nouvelles voix.",
  "Lobi": "Remplace lobi eleki : hier ou demain, selon le verbe.", "Nasalaki lobi": "Corrigé, avec de nouvelles voix.", "Ozalaki wapi lobi ?": "Corrigé, nouvelle voix.",
  "Bato bazali ebele !": "Corrigé (avant : mingi), nouvelle voix.", "Litabe": "Corrigé (avant : etabe), avec de nouvelles voix.", "Citron": "Corrigé (avant : ndimo), avec de nouvelles voix.",
};
