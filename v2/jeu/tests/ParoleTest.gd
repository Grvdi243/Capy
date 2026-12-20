extends GdUnitTestSuite

const DEMANDE := "pont.ilario.demande"
const OBJETS := ["pont.objet.lettre", "pont.objet.carte", "pont.objet.cle"]

var parole: Control
var textes: Dictionary
var fr: Dictionary
var aides: Array
var reponses: Array


func before_test() -> void:
	textes = JSON.parse_string(FileAccess.get_file_as_string("res://contenu/es/essai.json"))
	fr = JSON.parse_string(FileAccess.get_file_as_string("res://contenu/es/fr/essai.json"))
	parole = auto_free(preload("res://parole.tscn").instantiate())
	add_child(parole)
	parole.preparer(textes, fr, "")
	aides = []
	reponses = []
	parole.aide.connect(func(id: String, niveau: int): aides.append([id, niveau]))
	parole.choisi.connect(func(id: String): reponses.append(id))
	parole.suite.connect(func(): reponses.append("suite"))


func test_aide_dans_l_ordre_et_retour_a_la_voix_seule() -> void:
	var voix: AudioStreamPlayer = parole.get_node("Voix")
	var phrase: RichTextLabel = parole.get_node("%Phrase")
	var sens: Label = parole.get_node("%Sens")
	parole.afficher(DEMANDE, OBJETS)
	assert_bool(voix.playing).is_true()
	assert_bool(parole.get_node("%Reecouter").visible).is_true()
	for nom in ["%Ralentir", "%Lire", "%Phrase", "%Sens", "%Traduire", "%Suite"]:
		assert_bool(parole.get_node(nom).visible).is_false()
	parole.ralentir()
	parole.lire()
	parole.traduire()
	assert_bool(aides.is_empty()).is_true()
	assert_str(phrase.get_parsed_text()).is_equal("")
	assert_str(sens.text).is_equal("")
	voix.stop()
	parole.get_node("%Reecouter").pressed.emit()
	assert_bool(voix.playing and parole.get_node("%Ralentir").visible).is_true()
	assert_bool(parole.get_node("%Lire").visible).is_false()
	parole.get_node("%Ralentir").pressed.emit()
	assert_bool(voix.playing and parole.get_node("%Lire").visible).is_true()
	assert_bool(voix.stream.resource_path.ends_with(textes[DEMANDE].lent)).is_true()
	assert_bool(phrase.visible).is_false()
	parole.get_node("%Lire").pressed.emit()
	assert_str(phrase.get_parsed_text()).is_equal(textes[DEMANDE].texte)
	assert_bool(parole.get_node("%Traduire").visible).is_false()
	phrase.meta_clicked.emit(textes[DEMANDE].mots[-1])
	assert_str(sens.text).contains(fr.gloses.montre_la_moi)
	assert_bool(parole.get_node("%Traduire").visible).is_true()
	parole.get_node("%Traduire").pressed.emit()
	assert_str(sens.text).is_equal(fr.traductions[DEMANDE])
	assert_bool(aides == [[DEMANDE, 1], [DEMANDE, 2], [DEMANDE, 3], [DEMANDE, 4], [DEMANDE, 5]]).is_true()
	parole.afficher("pont.ilario.accord", [])
	assert_str(phrase.get_parsed_text()).is_equal("")
	assert_str(sens.text).is_equal("")
	assert_bool(parole.get_node("%Suite").visible).is_true()
	assert_int(parole.get_node("%Choix").get_child_count()).is_equal(0)
	parole.fermer()
	assert_bool(voix.playing or parole.visible).is_false()


func test_une_reponse_emet_son_identifiant_et_le_prenom_reste_local() -> void:
	var choix := parole.get_node("%Choix")
	fr.objets = {"objet": fr.traductions[OBJETS[0]]}
	textes[OBJETS[1]].texte = "{prénom}"
	parole.preparer(textes, fr, "[url]Léa[/url]")
	parole.afficher(DEMANDE, [OBJETS[1]])
	assert_str(choix.get_child(0).text).is_equal("[url]Léa[/url]")
	assert_str(textes[OBJETS[1]].texte).is_equal("{prénom}")
	choix.get_child(0).pressed.emit()
	parole.afficher(DEMANDE, ["objet"])
	assert_str(choix.get_child(0).text).is_equal(fr.objets.objet)
	choix.get_child(0).pressed.emit()
	parole.raconter("{prénom}")
	assert_bool(parole.get_node("Voix").playing).is_false()
	assert_str(parole.get_node("%Sens").text).is_equal("[url]Léa[/url]")
	parole.get_node("%Suite").pressed.emit()
	assert_bool(reponses == [OBJETS[1], "objet", "suite"]).is_true()


func test_lettre_deja_lisible_sans_traduction_ni_aide_comptee() -> void:
	parole.afficher(DEMANDE, [], true)
	assert_str(parole.get_node("%Phrase").get_parsed_text()).is_equal(textes[DEMANDE].texte)
	assert_bool(parole.get_node("%Traduire").visible).is_false()
	assert_bool(parole.get_node("%Sens").visible).is_false()
	assert_bool(aides.is_empty()).is_true()


func test_reprise_lente_et_choix_facultatif() -> void:
	var id := "pont.ilario.reprise"
	parole.afficher(id, OBJETS)
	parole.jouer_lent()
	assert_bool(parole.get_node("Voix").stream.resource_path.ends_with(textes[id].lent)).is_true()
	assert_bool(aides.is_empty()).is_true()
	assert_bool(parole.get_node("%Lire").visible).is_false()
	parole.autoriser_suite()
	assert_bool(parole.get_node("%Choix").visible and parole.get_node("%Suite").visible).is_true()
	parole.get_node("%Suite").pressed.emit()
	assert_bool(reponses == ["suite"]).is_true()
