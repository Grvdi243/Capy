"""Planches de la garde-robe : pour chaque compagnon, 5 jouets, 5 décos, 5 vêtements, 5 bijoux et sa mise en scène.
Images de référence : design/garde-robe/references/<look>/{jouets,decos,vetements,bijoux,scene}.webp
(chaque bande montre 5 objets côte à côte, un par cinquième). Rien n'est encore dans l'app : c'est à valider par Glady.
Usage : python tools/garde_robe_planches.py [look…]  ->  design/garde-robe/index.html et planche-<look>.jpg"""
import html, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright

R = Path(__file__).resolve().parent.parent
D = R / "design/garde-robe"
RANGS = [("jouets", "Jouets"), ("decos", "Déco"), ("vetements", "Vêtements"), ("bijoux", "Bijoux")]
# look : nom, genre, lieu, univers, puis les quatre rangées dans l'ordre des images
P = {
 "chat-blanc": ("Angora blanc", "Femelle", "Le salon", "La danseuse",
  ["Pelote cerise", "Souris en velours", "Plumeau rose", "Ruban de danse", "Boîte à musique"],
  ["Fauteuil coquillage", "Coiffeuse", "Lampadaire à franges", "Griffoir cactus", "Lit à baldaquin"],
  ["Béret cerise", "Cape en velours", "Tutu", "Gilet en maille", "Foulard à cerises"],
  ["Collier de perles", "Diadème", "Bracelet à breloques", "Broche camélia", "Boucles rubis"]),
 "chat-gris": ("Chat gris", "Mâle", "Le salon", "Le détective",
  ["Souris mécanique", "Avion en papier", "Gros dé en mousse", "Balle en corde", "Oiseau sur ressort"],
  ["Fauteuil en cuir", "Gramophone", "Horloge à balancier", "Globe terrestre", "Tonneau griffoir"],
  ["Chapeau feutre", "Imperméable", "Nœud papillon", "Gilet en tweed", "Pull rayé"],
  ["Montre à gousset", "Chaîne en argent", "Médaille poisson", "Anneau de queue", "Broche plume"]),
 "renard-vanille": ("Renard vanille", "Femelle", "La prairie", "La cueilleuse",
  ["Pomme de pin en feutre", "Cerceau fleuri", "Papillon sur tige", "Balle marguerite", "Quilles champignons"],
  ["Balançoire fleurie", "Brouette de marguerites", "Lit souche", "Carillon", "Ruche en paille"],
  ["Chapeau de paille", "Robe à fleurs", "Châle au crochet", "Couronne de fleurs", "Bottes de pluie"],
  ["Goutte d'ambre", "Médaillon fleuri", "Bracelet tressé", "Barrette abeille", "Boucles feuilles"]),
 "renard-roux": ("Renard roux", "Mâle", "La prairie", "L'explorateur",
  ["Boomerang", "Corde à nœuds", "Gland en peluche", "Cerf-volant", "Disque volant"],
  ["Tente", "Feu de camp", "Puits", "Panneau en bois", "Banc en rondin"],
  ["Bandana", "Doudoune sans manches", "Chapeau d'aventurier", "Sac à dos", "Écharpe écossaise"],
  ["Boussole", "Croc en bois", "Bracelet en cuir", "Anneau en cuivre", "Médaille montagne"]),
 "alpaga-beige": ("Alpaga beige", "Femelle", "La prairie", "La tisserande des Andes",
  ["Pompon géant", "Balle tissée", "Toupie peinte", "Poupée alpaga", "Anneau à grelots"],
  ["Fil à tissages", "Nappe de pique-nique", "Jarre fleurie", "Lanterne en terre", "Mangeoire peinte"],
  ["Poncho", "Bonnet péruvien", "Chapeau de Montecristi", "Couverture brodée", "Jambières rayées"],
  ["Pompons d'oreilles", "Collier d'Otavalo", "Bracelet soleil", "Épingle soleil", "Chaîne de front"]),
 "alpaga-noir": ("Alpaga noir", "Mâle", "La prairie", "Le rêveur d'étoiles",
  ["Balle lune", "Étoile en peluche", "Maracas", "Tambourin", "Fusée en bois"],
  ["Longue-vue", "Guitare", "Lit de paille étoilé", "Guirlande de lampions", "Banc de lune"],
  ["Cape étoilée", "Chapeau melon", "Pull à col roulé", "Veste brodée", "Écharpe à franges"],
  ["Croissant de lune", "Chaîne à étoile", "Boucle étoile", "Bracelet d'onyx", "Broche constellation"]),
 "lemur-cendre": ("Lémur cendré", "Femelle", "La prairie", "La reine du marché",
  ["Balle de corde", "Mangue en peluche", "Hochet coco", "Toupie", "Caméléon en tissu"],
  ["Nid suspendu", "Arbre à grimper", "Étal de mangues", "Bac d'hibiscus", "Cabane perchée"],
  ["Turban en pagne", "Boubou", "Jupe en raphia", "Lunettes cœur", "Étole émeraude"],
  ["Créoles dorées", "Collier de perles", "Spirale de queue", "Manchettes dorées", "Diadème hibiscus"]),
 "lemur-roux": ("Lémur roux", "Mâle", "La prairie", "Le champion",
  ["Trottinette", "Ballon en cuir", "Djembé", "Banane en peluche", "Corde à sauter"],
  ["Trampoline", "Balançoire pneu", "Panier de basket", "Balançoire à bascule", "Parcours de rondins"],
  ["Casquette", "Sweat à capuche", "Blouson bleu", "Casque audio", "Bob en pagne"],
  ["Grosse chaîne", "Note de musique", "Perles de bois", "Clou d'oreille bleu", "Anneau de queue"]),
 "cygne": ("Petit cygne", "Femelle", "La lagune", "La ballerine de l'eau",
  ["Bateau en papier", "Anneau à bulles", "Grand coquillage", "Balle de perles", "Libellule à tirer"],
  ["Lit coquillage", "Fontaine de galets", "Lampe nénuphar", "Paravent en roseau", "Petit pont"],
  ["Tutu de plumes", "Cape lilas", "Chaussons de danse", "Cache-cœur", "Bonnet de bain fleuri"],
  ["Couronne", "Perles d'eau douce", "Anneau de patte", "Broche libellule", "Peigne en nacre"]),
 "caneton": ("Caneton", "Mâle", "La lagune", "Le petit marin",
  ["Canard de bain", "Sous-marin", "Seau et pelle", "Canne à pêche", "Ballon de plage"],
  ["Phare", "Cabine de plage", "Barque", "Coffre au trésor", "Ancre"],
  ["Ciré jaune", "Bonnet de marin", "Marinière", "Bottes corail", "Foulard de marin"],
  ["Pendentif ancre", "Collier coquillages", "Bracelet marin", "Médaille gouvernail", "Anneau de pirate"]),
}
CSS = """
@font-face{font-family:Titre;src:url(polices/young-serif-latin-400-normal.woff2)}
@font-face{font-family:Texte;font-weight:200 800;src:url(polices/atkinson-hyperlegible-next-latin-wght-normal.woff2)}
*{box-sizing:border-box}body{margin:0;background:#fbf3e6;color:#17261f;font:600 21px/1.25 Texte,sans-serif}
.planche{width:min(1400px,100%);margin:0 auto;padding:40px 44px 48px;background:#fbf3e6}
header{display:flex;align-items:baseline;gap:20px;flex-wrap:wrap;margin-bottom:22px}
h1{font:400 58px/1 Titre,serif;margin:0}header p{margin:0;font-size:25px}
.scene{display:block;width:100%;border:3px solid #17261f;border-radius:22px;margin-bottom:12px}
h2{font:400 34px/1 Titre,serif;margin:28px 0 12px}
.rang{display:grid;grid-template-columns:repeat(5,1fr);gap:14px}
figure{margin:0;background:#fff;border:2px solid #17261f;border-radius:16px;overflow:hidden;text-align:center}
figure i{display:block;aspect-ratio:819/930;background-size:500% auto;background-repeat:no-repeat}
figcaption{padding:9px 6px 11px;border-top:2px solid #17261f;background:#fffdf8;min-height:46px}
"""

def planche(look):
    nom, genre, lieu, univers, *noms = P[look]
    e = html.escape
    out = [f'<section class="planche" id="{look}"><header><h1>{e(nom)}</h1><p>{genre} · {e(lieu)} · {e(univers)}</p></header>',
           f'<img class="scene" src="references/{look}/scene.webp" alt="{e(nom)} habillé dans son décor">']
    for (cle, titre), liste in zip(RANGS, noms):
        assert len(liste) == 5, (look, cle)
        out.append(f'<h2>{titre}</h2><div class="rang">' + "".join(
            f'<figure><i style="background-image:url(references/{look}/{cle}.webp);background-position:{k * 25}% 50%"></i><figcaption>{e(n)}</figcaption></figure>'
            for k, n in enumerate(liste)) + "</div>")
    return "\n".join(out) + "</section>"

def photo(looks):
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport={"width": 1400, "height": 1000}, device_scale_factor=1.5)
        g.goto((D / "index.html").as_uri(), wait_until="load"); g.evaluate("document.fonts.ready")
        for l in looks:
            g.locator("#" + l).screenshot(path=D / f"planche-{l}.jpg", type="jpeg", quality=88)
        b.close()

if __name__ == "__main__":
    (D / "index.html").write_text(f'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Garde-robe des compagnons</title><style>{CSS}</style>\n' + "\n".join(map(planche, P)) + "</html>", "utf-8")
    looks = sys.argv[1:] or list(P)
    with ThreadPoolExecutor(3) as x: list(x.map(photo, [looks[i::3] for i in range(3) if looks[i::3]]))
    print(len(looks), "planches")
