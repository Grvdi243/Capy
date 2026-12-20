"""Vérifier l'essai et le prologue depuis v2 avec python outils/verifier_contenu.py."""
import json
import re
import sys
import unicodedata
from pathlib import Path

JEU = Path(__file__).resolve().parents[1] / "jeu"
MOT = re.compile(r"\{prénom\}|P\.D\.|[^\W_]+")
PRENOM = "{prénom}"
# Ces entrées sont déclenchées par Godot, en dehors du graphe des répliques.
ENTREES = {
    "intro.annonce": "@route",
    "pont.ilario.salut": "@ouvert",
    "treille.merveille.accueil": "@marche",
    "balcon.rocio.tu_as_vu": "@libre",
    "beffroi.affiche.vieille": "@libre",
    "marche.junior.pardon": "@indice",
    "marche.junior.dessous": "@libre",
    "marche.junior.bleue": "@libre",
    "marche.junior.la_bas": "@libre",
    "beffroi.ines.enveloppe": "@carnet",
}
FINS = set(ENTREES.values())
EPREUVES = {
    "pont.ilario.salut": ("pont.ilario.salut", "pont.ilario.montre_lettre"),
    "treille.merveille.accueil": ("treille.merveille.accueil",),
    "marche.junior.pardon": ("marche.junior.ton_nom", "marche.junior.besoin"),
}


def exiger(condition, message):
    if not condition:
        raise ValueError(message)


def lire(chemin):
    def sans_doublons(paires):
        donnees = {}
        for cle, valeur in paires:
            exiger(cle not in donnees, f"R8 · clé en double {cle}")
            donnees[cle] = valeur
        return donnees

    try:
        donnees = json.loads(chemin.read_text(encoding="utf-8"), object_pairs_hook=sans_doublons)
        exiger(isinstance(donnees, dict) and donnees, "dictionnaire vide ou invalide")
        return donnees
    except ValueError as erreur:
        raise ValueError(f"{chemin.name} · {erreur}") from erreur


def texte(valeur):
    return isinstance(valeur, str) and valeur.strip() and "[À ÉCRIRE]" not in valeur


def verifier_libelles(nom, donnees, cles, formats=None):
    exiger(isinstance(donnees, dict), f"R8 · {nom} · rubrique incorrecte")
    for cle in cles.split():
        exiger(texte(donnees.get(cle)), f"R8 · {nom} · libellé absent · {cle}")
    for cle, valeurs in (formats or {}).items():
        try:
            donnees[cle] % valeurs
        except (ValueError, KeyError, TypeError) as erreur:
            raise ValueError(f"R8 · {nom} · format invalide · {cle}") from erreur


def verifier_voix(ident, ligne, dossier):
    if ligne["personnage"] == "joueur":
        exiger(not {"voix", "lent"} & ligne.keys(), f"R8 · {ident} · le joueur reste muet")
        return
    for champ, vitesse in (("voix", "normal"), ("lent", "lent")):
        nom = f"{ident}.{vitesse}.ogg"
        exiger(ligne.get(champ) == nom, f"R8 · {ident} · fichier attendu pour {champ} · {nom}")
        son = (dossier / nom).read_bytes()
        # Vérifier le format et la présence d'une fin de flux, sans décodeur externe.
        fin = son.rfind(b"OggS")
        exiger(son.startswith(b"OggS") and b"\x01vorbis" in son[:64] and fin > 0
               and len(son) >= fin + 27 and son[fin + 5] & 4
               and int.from_bytes(son[fin + 6:fin + 14], "little", signed=True) > 0,
               f"R8 · audio Vorbis absent ou incomplet · {nom}")
        table = fin + 27
        debut = table + son[fin + 26]
        exiger(debut + sum(son[table:debut]) == len(son), f"R8 · dernière page Ogg tronquée · {nom}")


def verifier_langues(es, fr, dossier):
    for rubrique in ("traductions", "gloses", "narration", "objets", "consignes"):
        table = fr.get(rubrique, {})
        exiger(isinstance(table, dict), f"R8 · rubrique incorrecte · {rubrique}")
        for cle, valeur in table.items():
            exiger(texte(valeur), f"R8 · {rubrique} · texte absent pour {cle}")
    for rubrique in ("narration", "objets"):
        collisions = es.keys() & fr.get(rubrique, {}).keys()
        exiger(not collisions, f"R8 · identifiant ambigu entre réplique et {rubrique} · {sorted(collisions)}")
    ecart = es.keys() ^ fr.get("traductions", {}).keys()
    exiger(not ecart, f"R8 · traductions et répliques en désaccord · {sorted(ecart)}")
    for ident, ligne in es.items():
        exiger(re.fullmatch(r"[a-z0-9_]+(?:\.[a-z0-9_]+)+", ident), f"R8 · identifiant invalide · {ident}")
        exiger(isinstance(ligne, dict) and texte(ligne.get("personnage")) and texte(ligne.get("texte")),
               f"R8 · {ident} · personnage ou texte manquant")
        phrase = ligne["texte"]
        traduction = fr["traductions"][ident]
        exiger(phrase.count(PRENOM) == traduction.count(PRENOM), f"R8 · {ident} · prénom non conservé")
        mots = ligne.get("mots")
        exiger(isinstance(mots, list) and mots, f"R8 · {ident} · découpage absent")
        for paire in mots:
            exiger(isinstance(paire, list) and len(paire) == 2 and all(map(texte, paire)),
                   f"R8 · {ident} · paire mot et glose incorrecte")
            exiger(paire[1] in fr.get("gloses", {}), f"R8 · {ident} · glose absente · {paire[1]}")
        exiger([mot for mot, _ in mots] == MOT.findall(phrase), f"R8 · {ident} · découpage inexact")
        verifier_voix(ident, ligne, dossier)


def normaliser(chaine):
    lettres = unicodedata.normalize("NFD", chaine.casefold())
    sans_accents = "".join(c for c in lettres if not unicodedata.combining(c))
    return " ".join(re.findall(r"[^\W_]+", sans_accents))


def verifier_indice(ident, indice, solution, choix, es, fr):
    """Repérer la réponse complète et les mots qui la distinguent des autres réponses."""
    def variantes(cle):
        if cle in es:
            return [es[cle]["texte"], fr["traductions"][cle]]
        return [fr["objets"][cle]]

    reponses = {normaliser(v) for v in variantes(solution)}
    autres = {m for cle in choix if cle != solution for v in variantes(cle) for m in normaliser(v).split()}
    distinctifs = {m for v in reponses for m in v.split() if len(m) >= 3} - autres
    # Une action peut n'avoir qu'un libellé français. Chercher aussi son nom espagnol.
    for ligne in es.values():
        for mot, cle in ligne["mots"]:
            if normaliser(fr["gloses"][cle]) in distinctifs:
                reponses.add(normaliser(mot))
    contenu = f" {normaliser(indice)} "
    for terme in sorted(reponses | distinctifs):
        exiger(f" {terme} " not in contenu,
               f"R1 · {ident} · l'indice révèle « {terme} » dans la réponse {solution}")


def verifier_choix(ident, choix, es, fr, avis):
    types, tailles = set(), {}
    libelles = set()
    for cle in choix:
        if cle in fr.get("objets", {}):
            types.add("action")
            libelle = fr["objets"][cle]
            tailles[cle] = len(MOT.findall(libelle))
        else:
            exiger(cle in es and es[cle]["personnage"] == "joueur", f"R8 · {ident} · choix absent ou invalide · {cle}")
            types.add("action" if ".objet." in cle else "phrase")
            libelle = es[cle]["texte"]
            tailles[cle] = len(es[cle]["mots"])
        visible = " ".join(libelle.split())
        exiger(visible not in libelles, f"R2 · {ident} · deux boutons identiques · {cle}")
        libelles.add(visible)
    exiger(len(types) == 1, f"R2 · {ident} · mélange de phrases et d'actions")
    ecart = max(tailles.values()) - min(tailles.values())
    if ecart > 2:
        avis.add(f"R2 · {ident} · écart de {ecart} mots (maximum 2) · {tailles}")


def accessibles(liens, depart):
    """Suivre aussi les branches facultatives sans boucler sur les nouveaux essais."""
    restants, vus = [depart], set()
    while restants:
        cle = restants.pop()
        if cle not in vus:
            vus.add(cle)
            restants.extend(liens.get(cle, ()))
    return vus


def verifier_cachette(precedents, indices, es, fr):
    # La description d'une barque ne s'affiche qu'après la fouille.
    cle = "marche.junior.cache"
    exiger(cle in es and cle in precedents, "R8 · indice de Junior absent")
    phrases = (es[cle]["texte"], fr["traductions"][cle])
    revelations = {normaliser(p) for phrase in phrases for p in re.split(r"[.?!…]", phrase) if p.strip()}
    for mot, glose in es[cle]["mots"]:
        if glose == "bleue":
            revelations.update((normaliser(mot), normaliser(fr["gloses"][glose])))
    for source in accessibles(precedents, "@indice"):
        for indice in indices.get(source, ()):
            for phrase in revelations:
                exiger(f" {phrase} " not in f" {normaliser(indice)} ", f"R1 · {source} · cachette dévoilée")


def verifier_graphe(graphe, es, fr, avis):
    narration = fr.get("narration", {})
    liens = {}
    precedents, indices = {}, {}
    for ident, noeud in graphe.items():
        exiger(ident == "@aides" if ident.startswith("@") else ident in es or ident in narration,
               f"R8 · texte absent pour le nœud {ident}")
        exiger(isinstance(noeud, dict), f"R8 · {ident} · nœud incorrect")
        choix = noeud.get("choix", {})
        exiger(isinstance(choix, dict), f"R8 · {ident} · choix incorrects")
        exiger(not choix or ident in es, f"R8 · {ident} · seuls les dialogues affichent des choix")
        destinations = list(choix.values())
        if "suite" in noeud:
            destinations.append(noeud["suite"])
        exiger(destinations, f"R8 · {ident} · aucune sortie")
        for cible in destinations:
            exiger(texte(cible) and (cible in graphe or cible in FINS),
                   f"R8 · {ident} · destination inconnue · {cible}")
            precedents.setdefault(cible, []).append(ident)
        liens[ident] = destinations
        if choix:
            verifier_choix(ident, choix, es, fr, avis)
        if "memoire" in noeud:
            exiger(texte(noeud["memoire"]) and isinstance(noeud.get("valeurs"), dict)
                   and noeud["valeurs"].keys() == choix.keys(),
                   f"R8 · {ident} · valeurs de mémoire incomplètes")
        indices[ident] = [narration[ident]] if ident in narration else []
        for champ, table in (("pensee", narration), ("consigne", fr.get("consignes", {}))):
            if champ in noeud:
                cle = noeud[champ]
                exiger(cle in table, f"R8 · {ident} · {champ} inconnue · {cle}")
                indices[ident].append(table[cle])
    # Contrôler aussi les pensées vues avant d'arriver à la question par un choix.
    for ident, noeud in graphe.items():
        if "solution" in noeud:
            choix = noeud.get("choix", {})
            solution = noeud["solution"]
            exiger(solution in choix, f"R8 · {ident} · solution hors des choix · {solution}")
            for source in accessibles(precedents, ident):
                for indice in indices[source]:
                    verifier_indice(ident, indice, solution, choix, es, fr)

    if "@indice" in precedents:
        verifier_cachette(precedents, indices, es, fr)

    # Une boucle de nouvel essai est permise si une des branches permet d'en sortir.
    sorties = {cible for liste in liens.values() for cible in liste if cible not in graphe}
    while atteints := {cle for cle, liste in liens.items() if sorties.intersection(liste)} - sorties:
        sorties.update(atteints)
    bloques = graphe.keys() - sorties
    exiger(not bloques, f"R8 · aucune fin accessible depuis {sorted(bloques)}")
    return liens


def graphe_essai(pont):
    exiger(len(set(pont["objets"])) == len(pont["objets"]), "R8 · objet du pont en double")
    choix = {cle: pont["accord"] if cle == pont["solution"] else pont["reprise"] for cle in pont["objets"]}
    question = {"choix": choix, "solution": pont["solution"]}
    return {pont["demande"]: question, pont["reprise"]: question, pont["accord"]: {"suite": "@ouvert"}}


def verifier_carnet(carnet, es, fr):
    verifier_libelles("carnet", carnet, "intro titre mystere indice continuer suivant retour fin jeu suite "
                       "rouvrir exporter rejouer question confirmer annuler notice telechargement enregistre erreur",
                       {"telechargement": ("nom",), "enregistre": ("chemin",)})
    # L'aide et les pages du carnet s'ouvrent en dehors du dialogue.
    expressions = {"saluer", "prenom", "repeter", "ralentir", "ou", "merci"}
    requis = {f"carnet.{nom}" for nom in expressions} | {"aide.joueur.repeter", "aide.joueur.ralentir"}
    exiger(requis <= es.keys(), f"R8 · expressions manquantes · {sorted(requis - es.keys())}")
    pages = {"carnet.ines", "carnet.cahiers", "carnet.pont", "carnet.fin"}
    exiger(pages <= fr["narration"].keys(), "R8 · carnet français incomplet")
    entrees = carnet.get("tournures")
    exiger(isinstance(entrees, list) and len(entrees) == len(expressions), "R8 · six tournures attendues")
    vus, intro = set(), set()
    for entree in entrees:
        exiger(isinstance(entree, dict), "R8 · entrée du carnet incorrecte")
        ident, lieu = entree.get("id"), entree.get("lieu")
        exiger(ident in es and texte(es[ident].get("voix")), f"R8 · tournure sans voix · {ident}")
        exiger(lieu in {"pont", "treille", "marche", "beffroi"} and texte(carnet.get("lieux", {}).get(lieu)),
               f"R8 · lieu absent du carnet · {lieu}")
        vus.add(ident)
        if entree.get("intro"):
            intro.add(ident)
    exiger(vus == {f"carnet.{nom}" for nom in expressions}, "R8 · tournure absente ou répétée")
    exiger(intro == {"carnet.repeter", "carnet.ralentir"}, "R8 · aides du carnet initial incomplètes")


def verifier_prologue(graphe, liens, recherche, fr):
    points = recherche["descriptions"]
    exiger(isinstance(points, dict) and points.keys() == {"rouge", "jaune", "dehors", "bleue"},
           "R8 · les quatre points de recherche doivent correspondre aux repères du hameau")
    exiger(recherche.get("solution") == "bleue" and recherche.get("objet") == "cle",
           "R8 · recherche en désaccord avec l'indice de Junior ou la porte du beffroi")
    entrees = ENTREES.copy()
    for point, cle in points.items():
        exiger(cle == f"berge.{point}" and cle in fr["narration"],
               f"R8 · description incorrecte pour la barque {point}")
        entrees[cle] = "@libre"
    visites = set()
    for debut, fin in entrees.items():
        exiger(debut in liens, f"R8 · entrée du jeu absente · {debut}")
        trajet = accessibles(liens, debut)
        exiger(trajet & FINS == {fin}, f"R8 · {debut} · sortie attendue {fin}, reçu {sorted(trajet & FINS)}")
        visites.update(trajet)
    ignores = liens.keys() - visites
    exiger(not ignores, f"R8 · répliques inaccessibles · {sorted(ignores)}")
    # En retirant seulement la bonne réponse, aucune branche ne doit encore débloquer le lieu.
    for debut, questions in EPREUVES.items():
        for ident in questions:
            noeud = graphe.get(ident, {})
            exiger("solution" in noeud, f"R8 · solution obligatoire absente · {ident}")
            erreurs = [suite for choix, suite in noeud["choix"].items() if choix != noeud["solution"]]
            if "suite" in noeud:
                erreurs.append(noeud["suite"])
            sans_solution = liens | {ident: erreurs}
            exiger(ENTREES[debut] not in accessibles(sans_solution, debut),
                   f"R8 · passage possible sans résoudre la question · {ident}")


def verifier(jeu=JEU):
    avis = set()
    contenu = jeu / "contenu/es"
    interface = lire(contenu / "fr/interface.json")
    verifier_libelles("interface", interface, "jeu chargement prologue prenom confidentialite entree reprendre "
                      "examiner lire ouvrir tirer marcher tactile parler toucher clavier")
    parole = lire(contenu / "fr/parole.json")
    verifier_libelles("parole", parole, "reecouter ralentir lire mot glose traduire suite",
                      {"glose": ("mot", "sens")})
    exiger(texte(parole.get("manque")) or parole.get("manque") == "[À ÉCRIRE]",
           "R8 · marqueur de texte provisoire absent")
    for nom in ("essai", "prologue"):
        es = lire(contenu / f"{nom}.json")
        fr = lire(contenu / "fr" / f"{nom}.json")
        verifier_langues(es, fr, jeu / "audio/voix/es")
        graphe = graphe_essai(lire(jeu / "pont.json")) if nom == "essai" else lire(jeu / "recit.json")
        liens = verifier_graphe(graphe, es, fr, avis)
        if nom == "essai":
            verifier_libelles("essai", fr.get("interface", {}), "parler reecouter mesure chargement marche",
                              {"mesure": (1,), "chargement": (1.0,), "marche": (1.0, 1.0)})
        else:
            verifier_prologue(graphe, liens, lire(jeu / "recherche.json"), fr)
            verifier_carnet(lire(contenu / "fr/carnet.json"), es, fr)
        sons = sum(2 for ligne in es.values() if ligne["personnage"] != "joueur")
        print(f"{nom} · {len(es)} textes et traductions · {sons} voix · {len(graphe)} nœuds")
    for message in sorted(avis):
        print(f"Avertissement d'auteur · {message}")
    return avis


if __name__ == "__main__":
    try:
        if verifier() and "--strict" in sys.argv:
            sys.exit("Relecture requise avant validation du contenu.")
    except (OSError, ValueError, KeyError, TypeError) as erreur:
        sys.exit(f"Contrôle interrompu · {erreur}")
