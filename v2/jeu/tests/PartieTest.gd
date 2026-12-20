extends GdUnitTestSuite

const Partie := preload("res://partie.gd")
const SALUT := "pont.ilario.salut"
const LETTRE := "pont.ilario.montre_lettre"
const BESOIN := "marche.junior.besoin"

var recit: Dictionary
var recherche: Dictionary
var partie: Partie


func before_test() -> void:
	recit = JSON.parse_string(FileAccess.get_file_as_string("res://recit.json"))
	recherche = JSON.parse_string(FileAccess.get_file_as_string("res://recherche.json"))
	partie = Partie.new(recit)


# N'emprunter que les suites explicites. Une boucle accidentelle doit faire échouer le test.
func _continuer_jusqua(cible: String) -> void:
	for pas in recit.size():
		if partie.actuel == cible or not partie.noeud().has("suite"):
			break
		partie.avancer()
	assert_str(partie.actuel).is_equal(cible)


func _essayer_erreurs(question: String, erreurs: Array) -> void:
	assert_str(partie.actuel).is_equal(question)
	for choix in erreurs:
		partie.avancer(choix)
		assert_bool(partie.actuel != question).is_true()
		_continuer_jusqua(question)


func test_reessayer_toutes_les_mauvaises_reponses_et_atteindre_le_carnet() -> void:
	partie.entrer("intro", "intro.annonce")
	_continuer_jusqua("@route")
	partie.entrer("pont", SALUT)
	partie.avancer()
	partie.avancer("inconnu")
	assert_str(partie.actuel).is_equal(SALUT)
	assert_bool(partie.journal.erreurs.is_empty()).is_true()
	_essayer_erreurs(SALUT, ["pont.joueur.salut_matin", "pont.joueur.salut_nuit"])
	partie.avancer("pont.joueur.salut_soir")
	_essayer_erreurs(LETTRE, ["pont.montrer.carte", "pont.montrer.journal"])
	partie.avancer("pont.montrer.lettre")
	_continuer_jusqua("@ouvert")

	partie.entrer("treille", "treille.merveille.accueil")
	_essayer_erreurs("treille.merveille.accueil", ["treille.joueur.viens_pont", "treille.joueur.ai_lettre"])
	partie.avancer("treille.joueur.prenom")
	partie.avancer("treille.joueur.non_merci")
	_continuer_jusqua("treille.merveille.ilario")
	partie.avancer("treille.joueur.ou_cloche")
	_continuer_jusqua("treille.merveille.junior_cle")
	partie.avancer("treille.joueur.ou_marche")
	_continuer_jusqua("@marche")

	partie.entrer("marche", "marche.junior.pardon")
	partie.avancer()
	_essayer_erreurs("marche.junior.ton_nom", ["marche.joueur.viens_pont", "marche.joueur.ai_lettre"])
	partie.avancer("marche.joueur.prenom")
	_essayer_erreurs(BESOIN, ["marche.joueur.ou_soupe", "marche.joueur.ou_merveille"])
	partie.avancer("marche.joueur.ou_cle")
	for choix in ["marche.joueur.qui", "marche.joueur.quand", "marche.joueur.pourquoi"]:
		assert_bool(partie.noeud().choix.has(choix)).is_true()
		partie.avancer(choix)
	_continuer_jusqua("marche.junior.cache")
	partie.avancer()
	partie.avancer("marche.joueur.promets")
	_continuer_jusqua("@indice")

	for point in ["rouge", "dehors", "jaune"]:
		partie.examiner("berge", point, recherche)
		assert_str(partie.actuel).is_equal("berge." + point)
		assert_bool(partie.faits.has("cle")).is_false()
		_continuer_jusqua("@libre")
	partie.examiner("berge", "bleue", recherche)
	assert_str(partie.actuel).is_equal("berge.bleue")
	assert_bool(partie.faits.cle).is_true()
	_continuer_jusqua("berge.pensee")
	_continuer_jusqua("@libre")

	partie.entrer("beffroi", "beffroi.ines.enveloppe")
	_continuer_jusqua("beffroi.ilario.qui_donne")
	partie.avancer("beffroi.joueur.personne")
	_continuer_jusqua("beffroi.ilario.plus_lentement")
	partie.avancer("beffroi.joueur.ou_ines")
	_continuer_jusqua("beffroi.ilario.autre_pont")
	partie.avancer("beffroi.joueur.bonne_nuit")
	assert_str(partie.actuel).is_equal("@carnet")
	assert_bool(partie.memoire == {
		"merveille.soupe": "refuse", "junior.promesse": "promet", "beffroi.qui_cle": "personne"
	}).is_true()
	assert_bool(partie.journal.erreurs == {"pont": 4, "treille": 2, "marche": 4, "berge": 3}).is_true()
	assert_bool(partie.journal.etapes == ["intro", "pont", "treille", "marche", "berge", "beffroi"]).is_true()


func _verifier_memoire(question: String, cle: String, reponses: Dictionary, suite: String) -> void:
	for choix in reponses:
		partie.entrer("rencontre", question)
		partie.avancer(choix)
		assert_str(partie.memoire[cle]).is_equal(reponses[choix])
		_continuer_jusqua(suite)


func test_les_sept_reponses_volontaires_sont_retenues_sans_erreur() -> void:
	_verifier_memoire("treille.merveille.joli_nom", "merveille.soupe", {
		"treille.joueur.oui_merci": "accepte", "treille.joueur.non_merci": "refuse"
	}, "treille.merveille.ilario")
	_verifier_memoire("marche.junior.secret", "junior.promesse", {
		"marche.joueur.promets": "promet", "marche.joueur.peux_pas": "refuse"
	}, "@indice")
	_verifier_memoire("beffroi.ilario.qui_donne", "beffroi.qui_cle", {
		"beffroi.joueur.junior": "junior", "beffroi.joueur.personne": "personne",
		"beffroi.joueur.trouvee": "trouvee"
	}, "beffroi.ilario.annonce")
	assert_int(partie.memoire.size()).is_equal(3)
	assert_bool(partie.journal.erreurs.is_empty()).is_true()


func test_les_questions_facultatives_et_le_silence_ne_bloquent_pas() -> void:
	for salut in ["", "balcon.joueur.salut"]:
		partie.entrer("balcon", "balcon.rocio.tu_as_vu")
		_continuer_jusqua("balcon.pilar.salut")
		partie.avancer(salut)
		assert_str(partie.actuel).is_equal("balcon.ines")
		_continuer_jusqua("@libre")
	for question in ["treille.joueur.ou_cle", "treille.joueur.ou_ilario", "treille.joueur.ou_cloche"]:
		partie.entrer("treille", "treille.merveille.ilario")
		partie.avancer(question)
		_continuer_jusqua("treille.merveille.junior_cle")
		partie.avancer()
		assert_str(partie.actuel).is_equal("@marche")
	for question in ["beffroi.joueur.ou_ines", "beffroi.joueur.qui_ines", "beffroi.joueur.pourquoi_partie"]:
		partie.entrer("beffroi", "beffroi.ilario.plus_lentement")
		partie.avancer(question)
		_continuer_jusqua("beffroi.ilario.chaque_arrivee")
	assert_bool(partie.memoire.is_empty() and partie.journal.erreurs.is_empty()).is_true()


func test_journal_garde_le_maximum_par_replique_et_ignore_un_lieu_inconnu() -> void:
	partie.entrer("pont", SALUT)
	partie.noter_aide(SALUT, 4)
	partie.noter_aide(LETTRE, 12)
	partie.entrer("pont", SALUT)
	partie.noter_aide(SALUT, 1)
	partie.noter_aide(BESOIN, -1)
	partie.examiner("berge", "absent", recherche)
	assert_str(partie.actuel).is_equal(SALUT)
	assert_bool(partie.journal.etapes == ["pont"]).is_true()
	assert_bool(partie.journal.aides == {SALUT: 4, LETTRE: 5, BESOIN: 0}).is_true()
	assert_bool(partie.journal.erreurs.is_empty() and partie.faits.is_empty()).is_true()


func test_reprise_apres_deux_ecritures_sans_prenom_ni_reponse_brute() -> void:
	var fichier := create_temp_dir("partie").path_join("reprise.json")
	partie = Partie.new(recit, fichier)
	assert_bool(partie.noter_ouverture()).is_true()
	partie.entrer("treille", "treille.merveille.accueil")
	partie.avancer("Zoé-test")
	partie.avancer("treille.joueur.ai_lettre")
	partie.avancer()
	partie.avancer("treille.joueur.prenom")
	partie.avancer("treille.joueur.oui_merci")
	assert_bool(partie.sauvegarder()).is_true()
	partie.examiner("berge", "bleue", recherche)
	partie.noter_aide(BESOIN, 3)
	partie.position = Vector3(3.5, 0.25, -2.0)
	partie.angle = 1.25
	assert_bool(partie.sauvegarder()).is_true()
	assert_bool(FileAccess.file_exists(fichier + ".tmp")).is_false()

	var brut := FileAccess.get_file_as_string(fichier)
	for interdit in ["Zoé-test", "prénom", "treille.joueur.", "reponses"]:
		assert_bool(brut.contains(interdit)).is_false()
	var reprise := Partie.new(recit, fichier)
	assert_str(reprise.actuel).is_equal("berge.bleue")
	assert_str(reprise.etape).is_equal("berge")
	assert_bool(reprise.position == partie.position and reprise.angle == partie.angle).is_true()
	assert_bool(reprise.faits.cle).is_true()
	assert_str(reprise.memoire["merveille.soupe"]).is_equal("accepte")
	assert_bool(reprise.noter_ouverture()).is_false()
	assert_int(reprise.journal.ouvertures.size()).is_equal(1)
	assert_str(reprise.journal.ouvertures[0]).is_equal(partie.journal.ouvertures[0])
	assert_bool(reprise.journal.etapes == ["treille", "berge"]).is_true()
	assert_int(int(reprise.journal.erreurs.treille)).is_equal(1)
	reprise.noter_aide(BESOIN, 1)
	assert_int(int(reprise.journal.aides[BESOIN])).is_equal(3)
	reprise.avancer()
	assert_str(reprise.actuel).is_equal("berge.pensee")


func test_une_replique_supprimee_interdit_la_restauration_partielle() -> void:
	var fichier := create_temp_dir("partie").path_join("ancienne.json")
	partie = Partie.new(recit, fichier)
	partie.examiner("berge", "bleue", recherche)
	partie.entrer("ancien", "replique.supprimee")
	assert_bool(partie.sauvegarder()).is_true()
	var reprise := Partie.new(recit, fichier)
	assert_str(reprise.actuel).is_equal("")
	assert_bool(reprise.faits.is_empty() and reprise.journal.etapes.is_empty()).is_true()
	assert_bool(reprise.journal.ouvertures.is_empty()).is_true()
