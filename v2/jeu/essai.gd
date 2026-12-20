extends Node3D

const LANGUE := "es"
const LANGUE_JOUEUR := "fr"

var scene: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://pont.json"))
var textes: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(
	"res://contenu/%s/essai.json" % LANGUE))
var fr: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(
	"res://contenu/%s/%s/essai.json" % [LANGUE, LANGUE_JOUEUR]))
var replique := ""
var ouvert := false


func _ready() -> void:
	if OS.has_feature("web"):
		# Le rendu Compatibility sature les surfaces claires avec le réglage Mobile.
		$Soleil.light_energy = 0.37
		$Jour.environment.ambient_light_energy = 0.38
	$Joueur.depart = $"Monde/pt-depart".global_position
	$Joueur.global_position = $Joueur.depart
	$Ilario.global_position = $"Monde/pt-ilario".global_position
	$Commandes.preparer(scene, textes, fr.interface)
	$Commandes.deplacement.connect(func(direction: Vector2): $Joueur.direction_tactile = direction)
	$Commandes.rotation_camera.connect($Joueur.tourner)
	$Commandes.parler.connect(parler)
	$Commandes.reecouter.connect(reecouter)
	$Commandes.montrer.connect(montrer)
	$Ilario/Proximite.body_entered.connect(_approcher)
	$Ilario/Proximite.body_exited.connect(_quitter)
	$Commandes/Mesure.demarrer(fr.interface)


func _approcher(_corps: Node3D) -> void:
	if not ouvert:
		$Commandes/Parler.show()


func _quitter(_corps: Node3D) -> void:
	$Commandes/Parler.hide()


func parler() -> void:
	if ouvert or not $Commandes/Parler.visible:
		return
	$Joueur.en_dialogue = true
	$Commandes.dialogue(true)
	var axe: Vector3 = $Ilario.global_position - $Joueur.global_position
	var angle := atan2(-axe.x, -axe.z)
	$Joueur/Modele.rotation.y = angle
	$Joueur/Pivot.position = Vector3(0.94, 1.34, 0).rotated(Vector3.UP, angle + 1.03)
	$Joueur/Pivot.rotation.y = angle + 1.03
	$Joueur/Pivot/Bras.rotation.x = -0.22
	replique = scene.demande
	reecouter()


func reecouter() -> void:
	if replique.is_empty():
		return
	var clip: String = textes[replique].lent if replique == scene.reprise else textes[replique].voix
	$Voix.stream = load("res://audio/voix/%s/%s" % [LANGUE, clip])
	$Voix.play()


func montrer(objet: String) -> void:
	if ouvert or not $Joueur.en_dialogue or not scene.objets.has(objet):
		return
	if objet != scene.solution:
		replique = scene.reprise
		reecouter()
		$Ilario/Geste.look_at($Joueur/Modele/Sac.global_position)
		$Ilario/Geste.show()
		return

	ouvert = true
	replique = scene.accord
	reecouter()
	$Ilario/Geste.hide()
	$Commandes.dialogue(false)
	$Monde/Barriere.hide()
	$Monde/Barriere/StaticBody3D.collision_layer = 0
	var retrait := create_tween().set_parallel()
	retrait.tween_property($Ilario, "global_position", $"Monde/pt-retrait".global_position, 0.58)
	retrait.tween_property($Joueur/Pivot, "rotation:y", 0.0, 0.58)
	retrait.tween_property($Joueur/Pivot, "position", $Joueur.EPAULE, 0.58)
	await retrait.finished
	$Joueur.en_dialogue = false


func _process(_delta: float) -> void:
	if ouvert and $Joueur.global_position.distance_to($"Monde/pt-ilario".global_position) > 4.0:
		$Commandes/Reecouter.hide()
	$Commandes/Mesure.compter($Joueur.animations.current_animation == "walk")
