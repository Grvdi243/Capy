extends WorldEnvironment

var lampes: Array[OmniLight3D] = []
var soleil: DirectionalLight3D


func preparer(jeu: Node3D, nuit: bool) -> void:
	soleil = jeu.get_node("Soleil")
	for i in range(1, 8):
		var lampe := OmniLight3D.new()
		lampe.light_color = Color("ffac51")
		lampe.omni_range = 11
		lampe.light_energy = 3.8
		add_child(lampe)
		lampe.global_position = jeu.point("lampe%d" % i)
		lampes.append(lampe)
	eclairer(1.0 if nuit else 0.0)


func assombrir() -> void:
	create_tween().tween_method(eclairer, 0.0, 1.0, 20.0)


func eclairer(nuit: float) -> void:
	var ciel: ProceduralSkyMaterial = environment.sky.sky_material
	ciel.sky_top_color = Color("433aa1").lerp(Color("050c34"), nuit)
	ciel.sky_horizon_color = Color("ff765c").lerp(Color("263d8b"), nuit)
	ciel.ground_horizon_color = ciel.sky_horizon_color
	environment.ambient_light_color = Color("edeaff").lerp(Color("94b2ff"), nuit)
	var web := OS.has_feature("web")
	environment.ambient_light_energy = lerpf(0.36 if web else 0.54, 0.38 if web else 0.5, nuit)
	environment.fog_light_color = Color("fd907e").lerp(Color("4a5eac"), nuit)
	soleil.light_color = Color("ffdac2").lerp(Color("b1caff"), nuit)
	soleil.light_energy = lerpf(0.37 if web else 0.8, 0.22 if web else 0.34, nuit)
	for i in lampes.size():
		lampes[i].visible = nuit * (lampes.size() + 1) > i + 1
