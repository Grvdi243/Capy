extends GdUnitTestSuite

var jeu: Node
var joueur: CharacterBody3D


func before_test() -> void:
	jeu = auto_free(preload("res://essai.tscn").instantiate())
	add_child(jeu)
	joueur = jeu.get_node("Joueur")


func avancer(images: int, force: float) -> void:
	joueur.direction_tactile = Vector2(0, -force)
	for i in images:
		await get_tree().physics_frame
	joueur.direction_tactile = Vector2.ZERO


func test_contenu_de_l_essai() -> void:
	var ids: Array = jeu.scene.objets.duplicate()
	ids.append_array([jeu.scene.demande, jeu.scene.reprise, jeu.scene.accord])
	assert_bool(jeu.scene.objets.has(jeu.scene.solution)).is_true()
	for id in ids:
		assert_bool(jeu.textes.has(id)).is_true()
		assert_bool(not jeu.fr.traductions.get(id, "").is_empty()).is_true()
		assert_bool(not jeu.textes[id].mots.is_empty()).is_true()
		if not id in jeu.scene.objets:
			var son: AudioStream = load("res://audio/voix/es/" + jeu.textes[id].voix)
			assert_bool(son.get_length() > 0.5).is_true()


func test_collision_et_proximite() -> void:
	jeu.parler()
	assert_str(jeu.replique).is_equal("")
	assert_bool(not jeu.get_node("Commandes/Parler").visible).is_true()
	assert_int(jeu.get_node("Monde").find_children("*", "StaticBody3D", true, false).size()).is_equal(9)
	# Sur le côté, le joueur rencontre la barrière sans toucher la capsule.
	joueur.position.x = -1.0
	await avancer(145, 1.0)
	assert_bool(joueur.position.z > -0.5 and joueur.position.z < 0.1).is_true()
	assert_bool(jeu.get_node("Commandes/Parler").visible).is_true()


func test_reessai_et_traversee() -> void:
	await avancer(165, 0.5)
	assert_str(joueur.animations.current_animation).is_equal("walk")
	jeu.parler()
	assert_str(jeu.replique).is_equal(jeu.scene.demande)
	verifier_reecoute()
	for objet in jeu.scene.objets:
		if objet == jeu.scene.solution:
			continue
		jeu.montrer(objet)
		assert_str(jeu.replique).is_equal(jeu.scene.reprise)
		assert_bool(jeu.get_node("Ilario/Geste").visible).is_true()
		assert_bool(not jeu.ouvert and joueur.en_dialogue).is_true()
		assert_bool(jeu.get_node("Monde/Barriere").visible).is_true()
		verifier_reecoute()
	await jeu.montrer(jeu.scene.solution)
	assert_str(jeu.replique).is_equal(jeu.scene.accord)
	assert_bool(jeu.ouvert and not joueur.en_dialogue).is_true()
	assert_bool(jeu.get_node("Ilario").position.x > 1.0).is_true()
	verifier_reecoute()
	await avancer(190, 1.0)
	assert_str(joueur.animations.current_animation).is_equal("run")
	assert_bool(joueur.position.z < -10.0 and joueur.is_on_floor()).is_true()


func verifier_reecoute() -> void:
	var voix: AudioStreamPlayer = jeu.get_node("Voix")
	assert_bool(jeu.get_node("Commandes/Reecouter").visible).is_true()
	voix.stop()
	jeu.reecouter()
	assert_bool(voix.playing).is_true()
	var variante := "lent" if jeu.replique == jeu.scene.reprise else "voix"
	assert_bool(voix.stream.resource_path.ends_with(jeu.textes[jeu.replique][variante])).is_true()


func test_deux_doigts_independants() -> void:
	var commandes := jeu.get_node("Commandes")
	for index in [0, 1]:
		var appui := InputEventScreenTouch.new()
		appui.index = index
		appui.position = Vector2(90 + index * 650, 290)
		appui.pressed = true
		commandes._input(appui)
	var glisse := InputEventScreenDrag.new()
	glisse.position = Vector2(90, 258)
	commandes._input(glisse)
	glisse.index = 1
	glisse.relative = Vector2(50, -12)
	commandes._input(glisse)
	assert_bool(joueur.direction_tactile.y < -0.5).is_true()
	assert_bool(joueur.get_node("Pivot").rotation.y < 0).is_true()
	commandes._input(InputEventScreenTouch.new())
	assert_bool(joueur.direction_tactile == Vector2.ZERO).is_true()
	assert_int(commandes.doigt_droit).is_equal(1)
