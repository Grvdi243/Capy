extends GdUnitTestSuite

const Partie := preload("res://partie.gd")

var recit: Dictionary
var donnees: Dictionary
var chemin: String


func before_test() -> void:
	chemin = create_temp_dir("sauvegarde").path_join("essai.json")
	recit = JSON.parse_string(FileAccess.get_file_as_string("res://recit.json"))
	donnees = {
		"version": 1, "etape": "marche", "actuel": "marche.junior.besoin",
		"position": [1.5, 0, -3], "angle": 0.75,
		"faits": {"ouvert": true, "treille": true},
		"memoire": {"merveille.soupe": "refuse"},
		"journal": {"ouvertures": [], "etapes": [], "erreurs": {}, "aides": {}}
	}


func _reprendre() -> Partie:
	var fichier := FileAccess.open(chemin, FileAccess.WRITE)
	assert_bool(fichier.store_string(JSON.stringify(donnees))).is_true()
	fichier.close()
	return Partie.new(recit, chemin)


func test_socle_avec_listes_vides_et_champ_inconnu() -> void:
	recit = {"pont.ilario.demande": {}}
	donnees.etape = "pont"
	donnees.actuel = "pont.ilario.demande"
	donnees.faits = {}
	donnees.memoire = {}
	donnees.journal.erreurs = {"pont": 19}
	donnees.journal.aides = {"pont.ilario.demande": 0}
	donnees.journal.autre = ["champ facultatif"]
	var reprise := _reprendre()
	assert_str(reprise.actuel).is_equal("pont.ilario.demande")
	assert_bool(reprise.journal.etapes.is_empty()).is_true()
	assert_bool(reprise.journal.erreurs == {"pont": 19}).is_true()
	assert_bool(reprise.journal.aides == {"pont.ilario.demande": 0}).is_true()
	assert_bool(reprise.journal.has("autre")).is_false()


func test_une_mesure_invalide_ne_perd_ni_la_progression_ni_les_anciennes_dates() -> void:
	donnees.journal.ouvertures = ["2025-11-03", null, "2025-11-04T17:20:01", "texte libre"]
	donnees.journal.etapes = ["pont", {}, "inconnu", "marche"]
	donnees.journal.erreurs = {"pont": 4, "marche": [], "berge": -1, "treille": 2.5}
	donnees.journal.aides = {
		"pont.ilario.salut": 5, "marche.junior.besoin": "3", "pont.ilario.passe": 6,
		"treille.merveille.accueil": false, "inconnu": 2
	}
	var reprise := _reprendre()
	assert_str(reprise.actuel).is_equal("marche.junior.besoin")
	assert_bool(reprise.position == Vector3(1.5, 0, -3)).is_true()
	assert_bool(reprise.journal.ouvertures.has("2025-11-03")).is_true()
	assert_bool(reprise.journal.ouvertures.has("2025-11-04T17:20:01")).is_true()
	assert_bool(reprise.journal.ouvertures.has("texte libre")).is_false()
	assert_bool(reprise.journal.etapes == ["pont", "marche"]).is_true()
	reprise.avancer("marche.joueur.ou_soupe")
	reprise.noter_aide("marche.junior.besoin", 2)
	assert_bool(reprise.journal.erreurs == {"pont": 4, "marche": 1}).is_true()
	assert_bool(reprise.journal.aides == {"pont.ilario.salut": 5, "marche.junior.besoin": 2}).is_true()


func test_un_faux_drapeau_ne_debloque_pas_la_tour() -> void:
	donnees.faits.cle = false
	donnees.faits.tour = "oui"
	donnees.faits.retours = -9
	donnees.memoire["junior.promesse"] = "inconnu"
	donnees.journal.aides = []
	var reprise := _reprendre()
	assert_bool(reprise.faits == {"ouvert": true, "treille": true}).is_true()
	assert_bool(reprise.memoire == {"merveille.soupe": "refuse"}).is_true()
	assert_bool(reprise.journal.aides.is_empty()).is_true()
	donnees.faits.retours = 3
	assert_int(_reprendre().faits.retours).is_equal(3)


func test_position_inutilisable_sans_restauration_partielle() -> void:
	for valeurs in [[1, 2], [null, 0, 0], ["1", 2, 3], [1.0e50, 0, 0]]:
		donnees.position = valeurs
		var reprise := _reprendre()
		assert_str(reprise.actuel).is_empty()
		assert_bool(reprise.faits.is_empty() and reprise.memoire.is_empty()).is_true()
