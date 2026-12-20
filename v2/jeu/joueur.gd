extends CharacterBody3D

const EPAULE := Vector3(0.82, 1.34, 0)

@onready var animations: AnimationPlayer = $Modele/Mannequin/AnimationPlayer

var depart: Vector3
var en_dialogue := false
var pose := "idle"
var direction_tactile := Vector2.ZERO
var seuil_chute := -3.0
var orienter_camera := true


func _ready() -> void:
	$Pivot.position = EPAULE
	for nom in ["idle", "walk", "run", "tenir", "assis"]:
		animations.get_animation(nom).loop_mode = Animation.LOOP_LINEAR
	animations.play("idle")


func tourner(glissement: Vector2) -> void:
	if en_dialogue:
		return
	$Pivot.rotation.y -= glissement.x * 0.006
	$Pivot/Bras.rotation.x = clampf($Pivot/Bras.rotation.x - glissement.y * 0.005, -0.95, 0.08)


func cadrer() -> void:
	# Le bras traite la profondeur. Ce rayon évite de déporter son pivot au-delà d'un mur.
	var centre := global_position + Vector3.UP * EPAULE.y
	var droite := $Pivot.basis.x as Vector3
	var requete := PhysicsRayQueryParameters3D.create(centre, centre + droite * (EPAULE.x + 0.18), 1)
	var obstacle := get_world_3d().direct_space_state.intersect_ray(requete)
	var distance := EPAULE.x if obstacle.is_empty() else maxf(0, centre.distance_to(obstacle.position) - 0.18)
	$Pivot.global_position = centre + distance * droite


func _physics_process(delta: float) -> void:
	if orienter_camera and not en_dialogue:
		cadrer()
	var direction := direction_tactile
	var course := direction.length() > 0.8
	var clavier := Vector2(
		int(Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))
		- int(Input.is_key_pressed(KEY_Q) or Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT)),
		int(Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))
		- int(Input.is_key_pressed(KEY_Z) or Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP))
	)
	if clavier != Vector2.ZERO:
		direction = clavier
		course = Input.is_key_pressed(KEY_SHIFT)
	if en_dialogue or direction.length() < 0.15:
		direction = Vector2.ZERO

	var axe := Vector3(direction.x, 0, direction.y).normalized().rotated(Vector3.UP, $Pivot.rotation.y)
	var vitesse := 4.6 if course else 2.25
	velocity.x = axe.x * vitesse
	velocity.z = axe.z * vitesse
	velocity.y += get_gravity().y * delta
	move_and_slide()
	if global_position.y < seuil_chute:
		global_position = depart
		velocity = Vector3.ZERO

	var animation := pose if en_dialogue else "idle"
	if axe != Vector3.ZERO:
		$Modele.rotation.y = lerp_angle($Modele.rotation.y, atan2(-axe.x, -axe.z), 1.0 - exp(-18.0 * delta))
		if Vector2(velocity.x, velocity.z).length() > 0.1:
			animation = "run" if course else "walk"
	if animations.current_animation != animation:
		animations.play(animation, 0.14)
