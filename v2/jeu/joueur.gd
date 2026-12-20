extends CharacterBody3D

const EPAULE := Vector3(0.82, 1.34, 0)

@onready var animations: AnimationPlayer = $Neo/AnimationPlayer

var depart: Vector3
var en_dialogue := false
var direction_tactile := Vector2.ZERO


func _ready() -> void:
	$Pivot.position = EPAULE
	for nom in ["idle", "walk", "run"]:
		animations.get_animation(nom).loop_mode = Animation.LOOP_LINEAR
	animations.play("idle")


func tourner(glissement: Vector2) -> void:
	if en_dialogue:
		return
	$Pivot.rotation.y -= glissement.x * 0.006
	$Pivot.position = EPAULE.rotated(Vector3.UP, $Pivot.rotation.y)
	$Pivot/Bras.rotation.x = clampf($Pivot/Bras.rotation.x - glissement.y * 0.005, -0.95, 0.08)


func _physics_process(delta: float) -> void:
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
	if global_position.y < -3.0:
		global_position = depart
		velocity = Vector3.ZERO

	var animation := "idle"
	if axe != Vector3.ZERO:
		$Neo.rotation.y = lerp_angle($Neo.rotation.y, atan2(-axe.x, -axe.z), 1.0 - exp(-18.0 * delta))
		if Vector2(velocity.x, velocity.z).length() > 0.1:
			animation = "run" if course else "walk"
	if animations.current_animation != animation:
		animations.play(animation, 0.14)
