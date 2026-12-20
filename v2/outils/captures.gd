extends SceneTree

var essai: Node
var dossier: String
var erreur := false


func _initialize() -> void:
	# Garder les tests silencieux même si le script est lancé directement.
	if AudioServer.get_driver_name() != "Dummy":
		AudioServer.set_bus_mute(0, true)
	print("Capture silencieuse · pilote ", AudioServer.get_driver_name())
	dossier = OS.get_cmdline_user_args()[0]
	DirAccess.make_dir_recursive_absolute(dossier)
	lancer.call_deferred()


func lancer() -> void:
	essai = load("res://essai.tscn").instantiate()
	root.add_child(essai)
	var joueur := essai.get_node("Joueur")
	await create_timer(1.2).timeout
	await capturer("depart")
	joueur.direction_tactile = Vector2(0, -0.5)
	for i in 168:
		await physics_frame
	joueur.direction_tactile = Vector2.ZERO
	await create_timer(0.25).timeout
	await capturer("approche")
	essai.parler()
	await create_timer(0.25).timeout
	await capturer("choix")
	essai.montrer(essai.scene.objets[0])
	await create_timer(0.25).timeout
	await capturer("reprise")
	await essai.montrer(essai.scene.solution)
	await create_timer(0.1).timeout
	await capturer("ouverture")
	joueur.direction_tactile = Vector2(0, -1)
	for i in 96:
		await physics_frame
	await capturer("course")
	for i in 81:
		await physics_frame
	if not essai.ouvert or joueur.global_position.z >= -10.0:
		printerr("La traversée a échoué.")
		erreur = true
	# Depuis la seconde rive, regarder le profil de l'arche avec la caméra du jeu.
	joueur.direction_tactile = Vector2.RIGHT
	for i in 85:
		await physics_frame
	joueur.direction_tactile = Vector2.ZERO
	joueur.tourner(Vector2(-376, 51))
	await create_timer(0.35).timeout
	await capturer("arche")
	quit(1 if erreur else 0)


func capturer(nom: String) -> void:
	await RenderingServer.frame_post_draw
	var image := root.get_texture().get_image()
	var cible := "%s/%dx%d-%s.png" % [dossier, image.get_width(), image.get_height(), nom]
	if image.save_png(cible) != OK:
		erreur = true
	print(cible, "   ", essai.get_node("Commandes/Mesure").text,
		"   Primitives ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME),
		"   Appels ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
