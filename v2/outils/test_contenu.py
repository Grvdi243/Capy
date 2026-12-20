"""Exercer le contrôleur sur des copies en mémoire, sans modifier les textes d'auteur."""
import io
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

import verifier_contenu as contenu


class ControlePrologue(unittest.TestCase):
    def setUp(self):
        self.copies = {}

        def copie(nom):
            chemin = contenu.JEU / nom
            self.copies[chemin] = contenu.lire(chemin)
            return self.copies[chemin]

        self.recit = copie("recit.json")
        self.recherche = copie("recherche.json")
        self.es = copie("contenu/es/prologue.json")
        self.fr = copie("contenu/es/fr/prologue.json")
        self.carnet = copie("contenu/es/fr/carnet.json")
        self.parole = copie("contenu/es/fr/parole.json")
        self.interface = copie("contenu/es/fr/interface.json")

    def controler(self):
        lire = contenu.lire

        def charger(chemin):
            return self.copies[chemin] if chemin in self.copies else lire(chemin)

        with patch.object(contenu, "lire", charger), redirect_stdout(io.StringIO()):
            return contenu.verifier()

    def test_description_lisible_apres_la_decouverte(self):
        self.fr["narration"]["berge.bleue"] = self.fr["traductions"]["marche.junior.cache"]
        self.controler()

    def test_un_choix_ne_peut_pas_reveler_la_solution_suivante(self):
        self.recit["pont.ilario.salut"]["pensee"] = "indice"
        self.fr["narration"]["indice"] = self.fr["objets"]["pont.montrer.lettre"]
        with self.assertRaisesRegex(ValueError, "R1"):
            self.controler()

    def test_l_indice_de_la_barque_ne_peut_pas_etre_traduit_d_office(self):
        self.recit["marche.junior.secret"]["pensee"] = "indice"
        self.fr["narration"]["indice"] = self.fr["traductions"]["marche.junior.cache"]
        with self.assertRaisesRegex(ValueError, "R1"):
            self.controler()

    def test_la_couleur_ne_doit_pas_etre_donnee_avant_la_fouille(self):
        self.recit["marche.junior.merci"]["pensee"] = "indice"
        self.fr["narration"]["indice"] = self.fr["gloses"]["bleue"]
        with self.assertRaisesRegex(ValueError, "R1"):
            self.controler()

    def test_deux_boutons_identiques(self):
        self.fr["objets"]["pont.montrer.carte"] = self.fr["objets"]["pont.montrer.lettre"]
        with self.assertRaisesRegex(ValueError, "R2"):
            self.controler()

    def test_identifiant_partage_entre_deux_types_de_reponse(self):
        self.fr["objets"]["pont.joueur.salut_soir"] = self.es["pont.joueur.salut_soir"]["texte"]
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_une_narration_ne_masque_pas_un_dialogue(self):
        self.fr["narration"]["pont.ilario.salut"] = self.fr["narration"]["pont.pensee"]
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_bouton_de_reprise_absent(self):
        del self.interface["reprendre"]
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_format_du_mot_et_de_sa_glose_incomplet(self):
        self.parole["glose"] = "%s"
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_lieu_de_vignette_inconnu(self):
        self.carnet["tournures"][0]["lieu"] = "inconnu"
        self.carnet["lieux"]["inconnu"] = self.carnet["lieux"]["pont"]
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_solution_absente_sur_une_question_obligatoire(self):
        del self.recit["marche.junior.besoin"]["solution"]
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_un_mauvais_objet_ne_peut_pas_ouvrir_le_pont(self):
        self.recit["pont.ilario.pas_carte"]["suite"] = "@ouvert"
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_entree_de_junior_supprimee(self):
        del self.recit["marche.junior.pardon"]
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_sortie_sans_ouverture_du_pont(self):
        self.recit["pont.pensee"]["suite"] = "@libre"
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_commande_non_traitee_par_le_jeu(self):
        self.recit["@test"] = {"suite": "@ouvert"}
        self.recit["pont.pensee"]["suite"] = "@test"
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_barque_sans_repere(self):
        points = self.recherche["descriptions"]
        points["inconnue"] = points.pop("dehors")
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_recherche_ne_donnant_pas_la_cle(self):
        self.recherche["objet"] = "inconnu"
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_tournure_absente_du_carnet(self):
        self.carnet["tournures"][0]["id"] = self.carnet["tournures"][1]["id"]
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_tournure_sans_voix(self):
        ligne = self.es["carnet.saluer"]
        ligne["personnage"] = "joueur"
        del ligne["voix"], ligne["lent"]
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()

    def test_aide_absente_de_l_introduction(self):
        for entree in self.carnet["tournures"]:
            entree.pop("intro", None)
        with self.assertRaisesRegex(ValueError, "R8"):
            self.controler()
