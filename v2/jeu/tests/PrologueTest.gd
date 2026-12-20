extends GdUnitTestSuite

const Scene := preload("res://prologue.tscn")
const Partie := preload("res://partie.gd")


func ouvrir(chemin := "") -> Node:
	var jeu := auto_free(Scene.instantiate()) as Node
	jeu.fichier = chemin
	add_child(jeu)
	return jeu


func test_aucune_recherche_avant_l_indice_et_pas_de_corde_sans_tour() -> void:
	var jeu := ouvrir()
	jeu.commencer("  ")
	assert_bool(jeu.pret).is_false()
	jeu.commencer("Léna")
	for nom in jeu.recherche.descriptions:
		assert_str(jeu.action(nom)).is_empty()
	assert_str(jeu.action("corde")).is_empty()
	jeu.session.faits.indice = true
	for nom in jeu.recherche.descriptions:
		assert_bool(not jeu.action(nom).is_empty()).is_true()
	jeu.session.faits.cle = true
	for nom in jeu.recherche.descriptions:
		assert_str(jeu.action(nom)).is_empty()
	assert_str(jeu.action("corde")).is_empty()
	assert_str(jeu.action("porte")).is_equal(jeu.ui.ouvrir)


func test_reprendre_la_lettre_apres_la_cloche() -> void:
	var chemin := create_temp_dir("beffroi").path_join("partie.json")
	var recit: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://recit.json"))
	var etat := Partie.new(recit, chemin)
	etat.entrer("beffroi", "beffroi.ines.2")
	etat.faits = {"ouvert": true, "cle": true, "tour": true, "sonne": true}
	etat.position = Vector3(12, 18.05, -74)
	assert_bool(etat.sauvegarder()).is_true()
	var jeu := ouvrir(chemin)
	assert_bool(jeu.get_node("Accueil").get_node("%Journal").visible).is_true()
	assert_str(jeu.champ.text).is_empty()
	jeu.commencer("Test-secret")
	assert_bool(jeu.get_node("Vue").current).is_true()
	assert_bool(jeu.get_node("Monde/Barriere").visible).is_false()
	assert_int(jeu.get_node("Monde/Porte/StaticBody3D").collision_layer).is_equal(0)
	assert_bool(jeu.get_node("Monde/LointainPont").visible).is_true()
	assert_bool(jeu.get_node("Joueur").en_dialogue).is_true()
	jeu.continuer()
	assert_str(jeu.session.actuel).is_equal("beffroi.ines.3")
	assert_bool(FileAccess.get_file_as_string(chemin).contains("Test-secret")).is_false()


func test_quitter_le_balcon_en_marchant() -> void:
	var jeu := ouvrir()
	jeu.commencer("Test")
	jeu.session.faits.treille = true
	jeu.session.entrer("balcon", "balcon.rocio.tu_as_vu")
	var commandes: Control = jeu.get_node("Commandes")
	commandes.doigt_gauche = 3
	jeu.afficher()
	assert_bool(jeu.get_node("Joueur").en_dialogue).is_false()
	assert_int(commandes.doigt_gauche).is_equal(3)
	jeu._physics_process(0.01)
	assert_str(jeu.session.actuel).is_empty()
	assert_bool(jeu.get_node("Parole").visible).is_false()
