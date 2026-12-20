"""Vérifier l'essai et le prologue depuis v2 avec python outils/verifier_contenu.py."""
import json
import re
import sys
import unicodedata
from pathlib import Path

JEU = Path(__file__).resolve().parents[1] / "jeu"
MOT = re.compile(r"\{prénom\}|P\.D\.|[^\W_]+")
PRENOM = "{prénom}"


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
    for cle in choix:
        if cle in fr.get("objets", {}):
            types.add("action")
            tailles[cle] = len(MOT.findall(fr["objets"][cle]))
        else:
            exiger(cle in es and es[cle]["personnage"] == "joueur", f"R8 · {ident} · choix absent ou invalide · {cle}")
            types.add("action" if ".objet." in cle else "phrase")
            tailles[cle] = len(es[cle]["mots"])
    exiger(len(types) == 1, f"R2 · {ident} · mélange de phrases et d'actions")
    ecart = max(tailles.values()) - min(tailles.values())
    if ecart > 2:
        avis.add(f"R2 · {ident} · écart de {ecart} mots (maximum 2) · {tailles}")


def verifier_graphe(graphe, es, fr, avis):
    narration = fr.get("narration", {})
    liens = {}
    for ident, noeud in graphe.items():
        exiger(ident in es or ident in narration or ident.startswith("@"),
               f"R8 · texte absent pour le nœud {ident}")
        exiger(isinstance(noeud, dict), f"R8 · {ident} · nœud incorrect")
        choix = noeud.get("choix", {})
        exiger(isinstance(choix, dict), f"R8 · {ident} · choix incorrects")
        destinations = list(choix.values())
        if "suite" in noeud:
            destinations.append(noeud["suite"])
        exiger(destinations, f"R8 · {ident} · aucune sortie")
        for cible in destinations:
            fins = {"@route", "@ouvert", "@libre", "@marche", "@indice", "@carnet"}
            exiger(texte(cible) and (cible in graphe or cible in fins),
                   f"R8 · {ident} · destination inconnue · {cible}")
        liens[ident] = destinations
        if choix:
            verifier_choix(ident, choix, es, fr, avis)
        if "memoire" in noeud:
            exiger(texte(noeud["memoire"]) and isinstance(noeud.get("valeurs"), dict)
                   and noeud["valeurs"].keys() == choix.keys(),
                   f"R8 · {ident} · valeurs de mémoire incomplètes")
        indices = []
        for champ, table in (("pensee", narration), ("consigne", fr.get("consignes", {}))):
            if champ in noeud:
                cle = noeud[champ]
                exiger(cle in table, f"R8 · {ident} · {champ} inconnue · {cle}")
                indices.append(table[cle])
        if "solution" in noeud:
            solution = noeud["solution"]
            exiger(solution in choix, f"R8 · {ident} · solution hors des choix · {solution}")
            # Seule la narration avant ce choix peut donner la réponse. Fouiller révèle l'objet ensuite.
            indices.extend(narration[cle] for cle in narration if cle == ident or graphe.get(cle, {}).get("suite") == ident)
            for indice in indices:
                verifier_indice(ident, indice, solution, choix, es, fr)

    # Une boucle de nouvel essai est permise si une des branches permet d'en sortir.
    sorties = {cible for liste in liens.values() for cible in liste if cible not in graphe}
    while atteints := {cle for cle, liste in liens.items() if sorties.intersection(liste)} - sorties:
        sorties.update(atteints)
    bloques = graphe.keys() - sorties
    exiger(not bloques, f"R8 · aucune fin accessible depuis {sorted(bloques)}")


def graphe_essai(pont):
    exiger(len(set(pont["objets"])) == len(pont["objets"]), "R8 · objet du pont en double")
    choix = {cle: pont["accord"] if cle == pont["solution"] else pont["reprise"] for cle in pont["objets"]}
    question = {"choix": choix, "solution": pont["solution"]}
    return {pont["demande"]: question, pont["reprise"]: question, pont["accord"]: {"suite": "@ouvert"}}


def verifier_prologue(graphe, recherche, es, fr):
    # L'aide et les pages du carnet s'ouvrent en dehors du dialogue.
    expressions = {"saluer", "prenom", "repeter", "ralentir", "ou", "merci"}
    requis = {f"carnet.{nom}" for nom in expressions} | {"aide.joueur.repeter", "aide.joueur.ralentir"}
    exiger(requis <= es.keys(), f"R8 · expressions manquantes · {sorted(requis - es.keys())}")
    pages = {"carnet.ines", "carnet.cahiers", "carnet.pont", "carnet.fin"}
    exiger(pages <= fr["narration"].keys(), "R8 · carnet français incomplet")
    points = recherche["descriptions"]
    exiger(isinstance(points, dict) and recherche.get("solution") in points and texte(recherche.get("objet")),
           "R8 · solution ou objet de la recherche absent")
    exiger(len(set(points.values())) == 4 and len(points) == 4, "R8 · quatre descriptions de barque attendues")
    for point, cle in points.items():
        exiger(cle in graphe and cle in fr["narration"], f"R8 · description de la barque {point} absente")


def verifier(jeu=JEU):
    avis = set()
    contenu = jeu / "contenu/es"
    for nom in ("essai", "prologue"):
        es = lire(contenu / f"{nom}.json")
        fr = lire(contenu / "fr" / f"{nom}.json")
        verifier_langues(es, fr, jeu / "audio/voix/es")
        graphe = graphe_essai(lire(jeu / "pont.json")) if nom == "essai" else lire(jeu / "recit.json")
        verifier_graphe(graphe, es, fr, avis)
        if nom == "prologue":
            verifier_prologue(graphe, lire(jeu / "recherche.json"), es, fr)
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
