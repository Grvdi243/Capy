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
	assert_bool(jeu.get_node("Monde/Enveloppe").visible).is_false()
	assert_bool(jeu.get_node("Monde/OiseauA").visible).is_false()
	assert_bool(jeu.get_node("Monde/VoisinA").position.z < jeu.get_node("Monde/FenetreA").position.z).is_true()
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
	assert_int(commandes.doigt_gauche).is_equal(3)


func test_interruption_de_la_montee_reprend_devant_la_porte() -> void:
	var chemin := create_temp_dir("montee").path_join("partie.json")
	var jeu := ouvrir(chemin)
	jeu.commencer("Test")
	jeu.session.faits = {"cle": true, "ouvert": true}
	jeu.session.entrer("berge", "")
	jeu.afficher()
	var joueur: CharacterBody3D = jeu.get_node("Joueur")
	joueur.position = jeu.point("porte") + Vector3(0, 0.02, 1.4)
	for i in 12:
		await get_tree().physics_frame
	assert_bool(joueur.is_on_floor()).is_true()
	var seuil := joueur.position
	jeu.interagir()
	await get_tree().create_timer(1.3).timeout
	assert_bool(jeu.bloque and joueur.position.distance_to(seuil) > 2.0).is_true()
	jeu._notification(NOTIFICATION_APPLICATION_PAUSED)
	var reprise := Partie.new(jeu.session.recit, chemin)
	assert_bool(reprise.position.distance_to(seuil) < 0.1).is_true()
	assert_bool(reprise.faits.has("tour")).is_false()
	assert_bool(reprise.faits.has("cle")).is_true()


func test_reparer_une_ancienne_position_de_montee() -> void:
	var chemin := create_temp_dir("palier").path_join("partie.json")
	var etat := Partie.new({}, chemin)
	etat.faits = {"cle": true, "ouvert": true}
	etat.entrer("berge", "")
	etat.position = Vector3(6.65, 4.6, -82)
	assert_bool(etat.sauvegarder()).is_true()
	var jeu := ouvrir(chemin)
	jeu.commencer("Test")
	var joueur: CharacterBody3D = jeu.get_node("Joueur")
	assert_bool(joueur.position.distance_to(jeu.point("porte")) < 2.0).is_true()
	assert_str(jeu.action("porte")).is_equal(jeu.ui.ouvrir)


func test_le_journal_distingue_la_reprise_de_la_simple_consultation() -> void:
	var chemin := create_temp_dir("retour").path_join("partie.json")
	var etat := Partie.new({}, chemin)
	etat.journal.ouvertures = ["2026-01-03T20:01:05"]
	etat.entrer("intro", "")
	assert_bool(etat.sauvegarder()).is_true()
	var jeu := ouvrir(chemin)
	assert_int(jeu.session.journal.ouvertures.size()).is_equal(1)
	jeu.commencer("Test")
	assert_int(jeu.session.journal.ouvertures.size()).is_equal(2)
	jeu._notification(NOTIFICATION_APPLICATION_FOCUS_IN)
	jeu._notification(NOTIFICATION_APPLICATION_RESUMED)
	assert_int(jeu.session.journal.ouvertures.size()).is_equal(2)
	jeu.session.journal.ouvertures = ["2026-01-04T20:01:05"]
	jeu._notification(NOTIFICATION_APPLICATION_RESUMED)
	var retour := Partie.new(jeu.session.recit, chemin)
	assert_int(retour.journal.ouvertures.size()).is_equal(2)
	assert_int(jeu.session.journal.ouvertures.size()).is_equal(2)


func test_la_soupe_refusee_reste_couverte_apres_la_reprise() -> void:
	var chemin := create_temp_dir("soupe").path_join("partie.json")
	var jeu := ouvrir(chemin)
	jeu.commencer("Test")
	jeu.session.entrer("treille", "treille.merveille.joli_nom")
	jeu.continuer("treille.joueur.non_merci")
	jeu.continuer()
	var reprise := ouvrir(chemin)
	reprise.commencer("Test")
	assert_bool(reprise.get_node("Monde/Bol").visible).is_true()
	assert_bool(reprise.get_node("Monde/Couvercle").visible).is_true()
	assert_bool(reprise.get_node("Monde/Bol/Vapeur").emitting).is_false()
	assert_str(reprise.get_node("Joueur").pose).is_equal("idle")


func test_reprendre_le_carnet_sur_le_rebord_sans_rejouer_la_fin() -> void:
	var chemin := create_temp_dir("carnet").path_join("partie.json")
	var etat := Partie.new({}, chemin)
	etat.faits = {"cle": true, "ouvert": true, "tour": true, "sonne": true, "fin": true}
	etat.entrer("carnet", "")
	etat.position = Vector3(12, 18, -74)
	assert_bool(etat.sauvegarder()).is_true()
	var jeu := ouvrir(chemin)
	jeu.commencer("Test")
	assert_bool(jeu.get_node("Carnet").visible).is_true()
	assert_bool(jeu.get_node("Ilario").visible).is_false()
	assert_bool(jeu.get_node("Pas").playing or jeu.get_node("Cloche").playing).is_false()
	assert_bool(jeu.get_node("Joueur").position.distance_to(jeu.point("assise")) < 0.6).is_true()
	assert_bool(jeu.session.position == etat.position).is_true()
	assert_bool(jeu.bloque).is_false()
