extends GdUnitTestSuite

var carnet: Control
var textes: Dictionary
var fr: Dictionary
var evenements: Array


func before_test() -> void:
	textes = JSON.parse_string(FileAccess.get_file_as_string("res://contenu/es/prologue.json"))
	fr = JSON.parse_string(FileAccess.get_file_as_string("res://contenu/es/fr/prologue.json"))
	carnet = auto_free(preload("res://carnet.tscn").instantiate())
	add_child(carnet)
	evenements = []
	carnet.suite.connect(func(): evenements.append("suite"))
	carnet.recommencer.connect(func(): evenements.append("recommencer"))


func test_deux_demandes_d_aide_traduites_puis_six_extraits() -> void:
	var grille := carnet.get_node("%Tournures")
	var voix: AudioStreamPlayer = carnet.get_node("Voix")
	assert_bool(carnet.visible).is_false()
	carnet.ouvrir_intro(textes, fr)
	assert_int(grille.get_child_count()).is_equal(2)
	assert_str(grille.get_child(0).accessibility_description).is_equal(fr.traductions["carnet.repeter"])
	assert_str(grille.get_child(1).accessibility_description).is_equal(fr.traductions["carnet.ralentir"])
	grille.get_child(0).pressed.emit()
	assert_bool(voix.playing).is_true()
	carnet.get_node("%Suivant").pressed.emit()
	assert_bool(voix.playing or carnet.visible).is_false()
	assert_bool(evenements == ["suite"]).is_true()
	carnet.ouvrir(textes, fr, "", {})
	assert_int(grille.get_child_count()).is_equal(6)
	var extraits := []
	for bouton in grille.get_children():
		bouton.pressed.emit()
		assert_bool(voix.playing).is_true()
		assert_bool(not bouton.accessibility_description.is_empty()).is_true()
		assert_bool(not extraits.has(voix.stream.resource_path)).is_true()
		extraits.append(voix.stream.resource_path)
	carnet.get_node("%Suivant").pressed.emit()
	assert_bool(voix.playing or grille.visible).is_false()
	assert_str(carnet.get_node("Page/Mystere/Pensee").text).is_equal(fr.narration["carnet.fin"])
	carnet.get_node("%Retour").pressed.emit()
	assert_bool(grille.is_visible_in_tree()).is_true()


func test_reouverture_et_confirmation_avant_de_recommencer() -> void:
	carnet.ouvrir(textes, fr, "", {})
	carnet.get_node("%Suivant").pressed.emit()
	carnet.get_node("%Fin").pressed.emit()
	await get_tree().create_timer(1.25).timeout
	assert_bool(carnet.get_node("%Rouvrir").is_visible_in_tree()).is_true()
	carnet.get_node("%Rejouer").pressed.emit()
	carnet.get_node("%Annuler").pressed.emit()
	carnet.get_node("%Confirmer").pressed.emit()
	assert_bool(evenements.is_empty()).is_true()
	carnet.get_node("%Rouvrir").pressed.emit()
	assert_bool(carnet.get_node("%Tournures").is_visible_in_tree()).is_true()
	carnet.get_node("%Suivant").pressed.emit()
	carnet.get_node("%Fin").pressed.emit()
	await get_tree().create_timer(1.25).timeout
	carnet.get_node("%Rejouer").pressed.emit()
	carnet.get_node("%Confirmer").pressed.emit()
	assert_bool(evenements == ["recommencer"]).is_true()
	assert_bool(carnet.visible).is_false()


func test_export_limite_aux_mesures_du_journal() -> void:
	var mesures := {
		"ouvertures": ["2026-12-20T12:00:00"], "etapes": ["pont"],
		"erreurs": {"pont": 2}, "aides": {"pont.ilario.salut": 3}
	}
	var journal := mesures.duplicate(true)
	journal.memoire = {"junior.promesse": "promet"}
	journal.prenom = "Nom de test"
	carnet.ouvrir(textes, fr, journal.prenom, journal)
	assert_bool(carnet._journal == mesures).is_true()
