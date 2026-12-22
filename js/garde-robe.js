// ============================================================
//  Les 200 objets propres à chaque compagnon : 5 jouets, 5 décos, 5 vêtements, 5 bijoux (planches : design/garde-robe/).
//  Modèles : public/models/garde-robe/<id>.glb (tools/garderobe.sh) ; prix et déblocage : RANGS ci-dessous, recopiés dans la migration 034 (mêmes id).
//  Jouet « fetch » : assez petit pour être lancé et rapporté. Déco : taille dans la pièce, place préférée, usage (bed.5 : il dort à mi-hauteur du meuble).
//  Tenue : son emplacement (un seul objet par emplacement).
// ============================================================
import { COMPAGNONS } from "./compagnons.js";

// Places préférées [x, z, rotation] ; js/animals.js décale un meuble dont la place est prise
const PLACES = [[-5, -4.2, .3], [-1.75, -4.5, .08], [1.75, -4.4, -.08], [5, -4.2, -.3], [-5.7, -.9, .9], [5.7, -.8, -.9], [-2.6, -2.1, .2], [3.2, -1.7, -.2], [-3.4, 2.2, .1], [-3, -1.9, .3]];

// Emplacements, dans l'ordre d'affichage
export const SLOTS = ["tete", "yeux", "oreilles", "cou", "corps", "dos", "broche", "pattes", "queue"];

// jouets : nom|français|español|lancer ; déco : nom|français|español|taille (h ou l)|place|usage ; tenues : nom|français|español|emplacement
const LISTES = {
  "chat-blanc": {
    toy: "pelote|Pelote cerise|Ovillo cereza|o;souris-velours|Souris en velours|Ratón de terciopelo|o;plumeau|Plumeau rose|Plumero rosado|;ruban|Ruban de danse|Cinta de danza|;boite-musique|Boîte à musique|Caja de música|",
    decor: "fauteuil|Fauteuil coquillage|Sillón concha|h1.75|1|bed.5;coiffeuse|Coiffeuse|Tocador|h2.2|0|;lampadaire|Lampadaire à franges|Lámpara con flecos|h2.9|5|;cactus|Griffoir cactus|Rascador cactus|h2.1|7|;baldaquin|Lit à baldaquin|Cama con dosel|l3|3|bed.35",
    wear: "beret|Béret cerise|Boina cereza|tete;cape|Cape en velours|Capa de terciopelo|corps;tutu|Tutu|Tutú|corps;gilet|Gilet en maille|Cárdigan de punto|corps;foulard|Foulard à cerises|Pañuelo de cerezas|cou",
    jewel: "collier-perles|Collier de perles|Collar de perlas|cou;diademe|Diadème|Diadema|tete;bracelet-breloques|Bracelet à breloques|Pulsera de dijes|pattes;broche-camelia|Broche camélia|Broche camelia|broche;boucles-rubis|Boucles rubis|Aretes de rubí|oreilles",
  },
  "chat-gris": {
    toy: "souris-mecanique|Souris mécanique|Ratón de cuerda|o;avion|Avion en papier|Avión de papel|o;de|Gros dé en mousse|Dado gigante|o;balle-corde|Balle en corde|Pelota de cuerda|o;oiseau|Oiseau sur ressort|Pájaro con resorte|",
    decor: "fauteuil-club|Fauteuil en cuir|Sillón de cuero|h1.9|1|bed.5;gramophone|Gramophone|Gramófono|h1.9|7|;horloge|Horloge à balancier|Reloj de péndulo|h3.1|0|;globe|Globe terrestre|Globo terráqueo|h1.9|5|;tonneau|Tonneau griffoir|Barril rascador|h1.7|3|",
    wear: "feutre|Chapeau feutre|Sombrero de fieltro|tete;impermeable|Imperméable|Gabardina|corps;noeud-papillon|Nœud papillon|Corbatín|cou;gilet-tweed|Gilet en tweed|Chaleco de tweed|corps;pull-raye|Pull rayé|Saco a rayas|corps",
    jewel: "montre|Montre à gousset|Reloj de bolsillo|cou;chaine|Chaîne en argent|Cadena de plata|cou;medaille|Médaille poisson|Medalla del pez|cou;anneau-queue|Anneau de queue|Anillo de cola|queue;broche-plume|Broche plume|Broche pluma|broche",
  },
  "renard-vanille": {
    toy: "pomme-pin|Pomme de pin en feutre|Piña de fieltro|o;cerceau|Cerceau fleuri|Aro de flores|;papillon|Papillon sur tige|Mariposa de juguete|;marguerite|Balle marguerite|Pelota margarita|o;quilles|Quilles champignons|Bolos de hongos|",
    decor: "balancoire|Balançoire fleurie|Columpio florido|h2.8|0|;brouette|Brouette de marguerites|Carretilla de margaritas|l2.4|5|;lit-souche|Lit souche|Cama tronco|l2.4|1|bed.55;carillon|Carillon|Carillón|h2.7|4|;ruche|Ruche en paille|Colmena de paja|h1.9|7|",
    wear: "chapeau-paille|Chapeau de paille|Sombrero de paja|tete;robe|Robe à fleurs|Vestido de flores|corps;chale|Châle au crochet|Chal tejido|corps;couronne-fleurs|Couronne de fleurs|Corona de flores|tete;bottes|Bottes de pluie|Botas de lluvia|pattes",
    jewel: "goutte-ambre|Goutte d'ambre|Gota de ámbar|cou;medaillon|Médaillon fleuri|Relicario florido|cou;bracelet-tresse|Bracelet tressé|Pulsera trenzada|pattes;barrette-abeille|Barrette abeille|Gancho abeja|tete;boucles-feuilles|Boucles feuilles|Aretes de hojas|oreilles",
  },
  "renard-roux": {
    toy: "boomerang|Boomerang|Bumerán|o;corde|Corde à nœuds|Cuerda con nudos|o;gland|Gland en peluche|Bellota de peluche|o;cerf-volant|Cerf-volant|Cometa|;disque|Disque volant|Disco volador|o",
    decor: "tente|Tente|Carpa|h2.5|0|;feu|Feu de camp|Fogata|l1.7|7|;puits|Puits|Pozo|h2.9|3|;panneau|Panneau en bois|Letrero de madera|h2.5|5|;banc|Banc en rondin|Banca de tronco|l2.4|2|",
    wear: "bandana|Bandana|Pañoleta|cou;doudoune|Doudoune sans manches|Chaleco acolchado|corps;chapeau-aventurier|Chapeau d'aventurier|Sombrero de explorador|tete;sac-a-dos|Sac à dos|Mochila|dos;echarpe|Écharpe écossaise|Bufanda escocesa|cou",
    jewel: "boussole|Boussole|Brújula|cou;croc|Croc en bois|Colmillo de madera|cou;bracelet-cuir|Bracelet en cuir|Pulsera de cuero|pattes;anneau-oreille|Anneau en cuivre|Argolla de cobre|oreilles;medaille-montagne|Médaille montagne|Medalla montaña|cou",
  },
  "alpaga-beige": {
    toy: "pompon|Pompon géant|Pompón gigante|o;balle-tissee|Balle tissée|Pelota tejida|o;toupie|Toupie peinte|Trompo pintado|;poupee|Poupée alpaga|Alpaca de lana|o;grelots|Anneau à grelots|Aro de cascabeles|o",
    decor: "tissages|Fil à tissages|Tendedero de tejidos|l3|0|;nappe|Nappe de pique-nique|Mantel de picnic|l2.6|8|floor;jarre|Jarre fleurie|Vasija florida|h1.8|7|;lanterne|Lanterne en terre|Farol de barro|h2.6|5|;mangeoire|Mangeoire peinte|Comedero pintado|l2.1|6|bowl",
    wear: "poncho|Poncho|Poncho|corps;chullo|Bonnet péruvien|Gorro andino|tete;montecristi|Chapeau de Montecristi|Sombrero de Montecristi|tete;couverture|Couverture brodée|Manta bordada|dos;jambieres|Jambières rayées|Polainas a rayas|pattes",
    jewel: "pompons-oreilles|Pompons d'oreilles|Pompones de orejas|oreilles;collier-otavalo|Collier d'Otavalo|Collar de Otavalo|cou;bracelet-soleil|Bracelet soleil|Pulsera del sol|pattes;epingle-soleil|Épingle soleil|Tupu del sol|broche;chaine-front|Chaîne de front|Cadena de frente|tete",
  },
  "alpaga-noir": {
    toy: "lune|Balle lune|Pelota luna|o;etoile|Étoile en peluche|Estrella de peluche|o;maracas|Maracas|Maracas|o;tambourin|Tambourin|Pandereta|o;fusee|Fusée en bois|Cohete de madera|",
    decor: "longue-vue|Longue-vue|Telescopio|h2.1|5|;guitare|Guitare|Guitarra|h2|7|;lit-etoile|Lit de paille étoilé|Cama de paja estrellada|l2.7|2|bed.8;lampions|Guirlande de lampions|Guirnalda de farolitos|l3.3|0|;banc-lune|Banc de lune|Banca de luna|l2.3|3|",
    wear: "cape-etoilee|Cape étoilée|Capa estrellada|corps;melon|Chapeau melon|Bombín|tete;pull-col|Pull à col roulé|Saco cuello tortuga|corps;veste-brodee|Veste brodée|Chaqueta bordada|corps;echarpe-franges|Écharpe à franges|Bufanda con flecos|cou",
    jewel: "croissant|Croissant de lune|Luna creciente|cou;chaine-etoile|Chaîne à étoile|Cadena con estrella|cou;boucle-etoile|Boucle étoile|Arete estrella|oreilles;bracelet-onyx|Bracelet d'onyx|Pulsera de ónix|pattes;broche-constellation|Broche constellation|Broche constelación|broche",
  },
  "lemur-cendre": {
    toy: "balle-corde|Balle de corde|Pelota de soga|o;mangue|Mangue en peluche|Mango de peluche|o;hochet|Hochet coco|Sonajero de coco|o;toupie|Toupie|Trompo|;cameleon|Caméléon en tissu|Camaleón de tela|o",
    decor: "nid|Nid suspendu|Nido colgante|h2.9|3|;arbre|Arbre à grimper|Árbol para trepar|h3.1|0|tree;etal|Étal de mangues|Puesto de mangos|h3|2|;hibiscus|Bac d'hibiscus|Jardinera de hibiscos|l1.9|7|;cabane|Cabane perchée|Casita del árbol|h3.3|4|",
    wear: "turban|Turban en pagne|Turbante de tela africana|tete;boubou|Boubou|Bubú|corps;jupe-raphia|Jupe en raphia|Falda de rafia|corps;lunettes-coeur|Lunettes cœur|Gafas de corazón|yeux;etole|Étole émeraude|Estola esmeralda|corps",
    jewel: "creoles|Créoles dorées|Argollas doradas|oreilles;collier-couleurs|Collier de perles|Collar de cuentas|cou;spirale-queue|Spirale de queue|Espiral de cola|queue;manchettes|Manchettes dorées|Brazaletes dorados|pattes;diademe-hibiscus|Diadème hibiscus|Diadema de hibiscos|tete",
  },
  "lemur-roux": {
    toy: "trottinette|Trottinette|Patineta de madera|;ballon|Ballon en cuir|Balón de cuero|o;djembe|Djembé|Yembé|;banane|Banane en peluche|Banano de peluche|o;corde-sauter|Corde à sauter|Cuerda para saltar|",
    decor: "trampoline|Trampoline|Trampolín|l2.7|2|;balancoire-pneu|Balançoire pneu|Columpio de llanta|h2.8|0|;panier|Panier de basket|Canasta de básquet|h3|5|;bascule|Balançoire à bascule|Sube y baja|l2.8|1|;rondins|Parcours de rondins|Circuito de troncos|l2.7|3|",
    wear: "casquette|Casquette|Gorra|tete;sweat|Sweat à capuche|Buzo con capucha|corps;blouson|Blouson bleu|Chompa azul|corps;casque-audio|Casque audio|Audífonos|tete;bob|Bob en pagne|Gorro de tela africana|tete",
    jewel: "grosse-chaine|Grosse chaîne|Cadena gruesa|cou;note|Note de musique|Nota musical|cou;perles-bois|Perles de bois|Cuentas de madera|pattes;clou-oreille|Clou d'oreille bleu|Arete azul|oreilles;anneau-queue|Anneau de queue|Anillo de cola|queue",
  },
  "cygne": {
    toy: "bateau|Bateau en papier|Barco de papel|o;bulles|Anneau à bulles|Aro de burbujas|;coquillage|Grand coquillage|Caracola grande|;balle-perles|Balle de perles|Pelota de perlas|o;libellule|Libellule à tirer|Libélula con ruedas|",
    decor: "lit-coquillage|Lit coquillage|Cama concha|l2.6|1|bed.38;fontaine|Fontaine de galets|Fuente de piedras|l2.4|2|;nenuphar|Lampe nénuphar|Lámpara nenúfar|h1.7|9|;paravent|Paravent en roseau|Biombo de caña|h2.6|0|;pont|Petit pont|Puentecito|l3|3|",
    wear: "tutu-plumes|Tutu de plumes|Tutú de plumas|corps;cape-lilas|Cape lilas|Capa lila|corps;chaussons|Chaussons de danse|Zapatillas de ballet|pattes;cache-coeur|Cache-cœur|Suéter cruzado|corps;bonnet-bain|Bonnet de bain fleuri|Gorro de baño florido|tete",
    jewel: "couronne|Couronne|Corona|tete;perles-eau|Perles d'eau douce|Perlas de río|cou;anneau-patte|Anneau de patte|Tobillera de plata|pattes;broche-libellule|Broche libellule|Broche libélula|broche;peigne|Peigne en nacre|Peineta de nácar|tete",
  },
  "caneton": {
    toy: "canard|Canard de bain|Patito de baño|o;sous-marin|Sous-marin|Submarino|o;seau|Seau et pelle|Balde y pala|;canne|Canne à pêche|Caña de pescar|;ballon|Ballon de plage|Pelota de playa|o",
    decor: "phare|Phare|Faro|h3.2|0|;cabine|Cabine de plage|Caseta de playa|h3|3|;barque|Barque|Bote|l3|1|;coffre|Coffre au trésor|Cofre del tesoro|l1.7|9|;ancre|Ancre|Ancla|h1.7|5|",
    wear: "cire|Ciré jaune|Impermeable amarillo|corps;bonnet-marin|Bonnet de marin|Gorra de marinero|tete;mariniere|Marinière|Camiseta marinera|corps;bottes-corail|Bottes corail|Botas coral|pattes;foulard-marin|Foulard de marin|Pañuelo marinero|cou",
    jewel: "pendentif-ancre|Pendentif ancre|Dije de ancla|cou;collier-coquillages|Collier coquillages|Collar de conchas|cou;bracelet-marin|Bracelet marin|Pulsera marinera|pattes;medaille-gouvernail|Médaille gouvernail|Medalla del timón|broche;anneau-pirate|Anneau de pirate|Argolla de pirata|oreilles",
  },
};

// La rareté, du plus commun au légendaire, rayon par rayon : elle décide du prix et du nombre de leçons (migration 034)
export const RARETES = ["commun", "peu", "rare", "epique", "legendaire"];
export const PRIX = {
  toy: [15, 30, 60, 110, 180], decor: [25, 50, 90, 160, 280], wear: [20, 45, 80, 140, 240], jewel: [25, 50, 95, 170, 300],
};
export const LECONS = { toy: [0, 1, 3, 5, 8], decor: [0, 2, 4, 7, 10], wear: [0, 1, 3, 6, 9], jewel: [0, 2, 4, 7, 11] };
const RANGS = {
  "chat-blanc": { toy: "pelote plumeau ruban souris-velours boite-musique", decor: "cactus lampadaire coiffeuse fauteuil baldaquin", wear: "foulard beret gilet tutu cape", jewel: "bracelet-breloques boucles-rubis broche-camelia collier-perles diademe" },
  "chat-gris": { toy: "balle-corde avion de oiseau souris-mecanique", decor: "tonneau globe fauteuil-club gramophone horloge", wear: "noeud-papillon pull-raye gilet-tweed feutre impermeable", jewel: "anneau-queue broche-plume medaille chaine montre" },
  "renard-vanille": { toy: "marguerite pomme-pin quilles cerceau papillon", decor: "carillon ruche brouette lit-souche balancoire", wear: "bottes chale chapeau-paille couronne-fleurs robe", jewel: "bracelet-tresse boucles-feuilles barrette-abeille medaillon goutte-ambre" },
  "renard-roux": { toy: "corde disque gland boomerang cerf-volant", decor: "banc panneau feu puits tente", wear: "bandana echarpe chapeau-aventurier doudoune sac-a-dos", jewel: "bracelet-cuir croc anneau-oreille medaille-montagne boussole" },
  "alpaga-beige": { toy: "pompon balle-tissee grelots toupie poupee", decor: "jarre nappe lanterne mangeoire tissages", wear: "jambieres montecristi chullo couverture poncho", jewel: "bracelet-soleil pompons-oreilles epingle-soleil chaine-front collier-otavalo" },
  "alpaga-noir": { toy: "etoile maracas tambourin lune fusee", decor: "guitare lampions banc-lune lit-etoile longue-vue", wear: "echarpe-franges pull-col melon veste-brodee cape-etoilee", jewel: "bracelet-onyx boucle-etoile chaine-etoile broche-constellation croissant" },
  "lemur-cendre": { toy: "balle-corde mangue hochet toupie cameleon", decor: "hibiscus nid arbre etal cabane", wear: "jupe-raphia lunettes-coeur etole turban boubou", jewel: "creoles spirale-queue collier-couleurs manchettes diademe-hibiscus" },
  "lemur-roux": { toy: "ballon banane corde-sauter djembe trottinette", decor: "rondins panier bascule balancoire-pneu trampoline", wear: "casquette bob sweat casque-audio blouson", jewel: "perles-bois clou-oreille note anneau-queue grosse-chaine" },
  "cygne": { toy: "bateau bulles balle-perles libellule coquillage", decor: "paravent nenuphar pont fontaine lit-coquillage", wear: "chaussons bonnet-bain cache-coeur cape-lilas tutu-plumes", jewel: "anneau-patte peigne perles-eau broche-libellule couronne" },
  "caneton": { toy: "canard ballon seau canne sous-marin", decor: "ancre barque cabine phare coffre", wear: "foulard-marin bottes-corail mariniere bonnet-marin cire", jewel: "bracelet-marin collier-coquillages anneau-pirate medaille-gouvernail pendentif-ancre" },
};

export const GARDE_ROBE = Object.fromEntries(Object.entries(LISTES).flatMap(([look, l]) => Object.entries(l).flatMap(([kind, texte]) => texte.split(";").map(ligne => {
  const [nom, fr, es, a, b, c] = ligne.split("|"), base = { kind, species: COMPAGNONS[look].species, look, fr, es, rarete: RANGS[look][kind].split(" ").indexOf(nom) };
  if (kind === "toy") return [`${look}-${nom}`, { ...base, toy: `${look}-${nom}`, fetch: a === "o" }];
  if (kind === "decor") return [`${look}-${nom}`, { ...base, size: { [a[0] === "h" ? "height" : "width"]: +a.slice(1) }, spot: PLACES[+b], use: c ? c.split(".")[0] : null, ...(c?.includes(".") && { assise: +`.${c.split(".")[1]}` }) }];
  return [`${look}-${nom}`, { ...base, slot: a, cloth: kind === "wear" && a !== "yeux" }];
}))));

/** Ce qu'il porte vraiment : ses tenues, une par emplacement (la dernière mise gagne). */
export function tenueDe(ids, look) {
  const par = new Map();
  for (const id of ids) if (GARDE_ROBE[id]?.look === look && GARDE_ROBE[id].slot) par.set(GARDE_ROBE[id].slot, id);
  return SLOTS.filter(s => par.has(s)).map(s => par.get(s));
}

/** Dans la cabine : toucher un objet le met (à la place de celui du même emplacement), le retoucher l'enlève. */
export function bascule(tenue, id, mettre = !tenue.includes(id)) {
  const sans = tenue.filter(x => x !== id && !(mettre && GARDE_ROBE[x]?.slot === GARDE_ROBE[id]?.slot));
  return mettre ? [...sans, id] : sans;
}
