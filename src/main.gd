extends Button

const DRAG_THRESHOLD := 10.0
const VILLAGE := "res://assets/Environment/Buildings/Village/env_buildings_village.png"

@export_file("*.png") var terrain_path := "res://assets/Environment/Terrain/Main/env_terrain_main.png"
@onready var status: Label = $"../Status"
@onready var terrain: TileMapLayer = $Terrain
@onready var keep: Sprite2D = $Keep

var taps: int = 0
var press_position: Vector2
var canceled := false


func _ready() -> void:
	pressed.connect(_on_pressed)
	_load_art()


func _load_art() -> void:
	hide()
	status.text = "Loading terrain  0/2"
	# Let the loading screen draw even when both textures are cached.
	await get_tree().process_frame
	await get_tree().process_frame
	var ground := _load_texture_or_show_retry(terrain_path)
	if ground == null:
		return
	status.text = "Loading village  1/2"
	await get_tree().process_frame
	keep.texture = _load_texture_or_show_retry(VILLAGE)
	if keep.texture == null:
		return

	var atlas := TileSetAtlasSource.new()
	atlas.texture = ground
	atlas.texture_region_size = ground.get_size()
	atlas.create_tile(Vector2i.ZERO)
	terrain.tile_set = TileSet.new()
	terrain.tile_set.tile_shape = TileSet.TILE_SHAPE_ISOMETRIC
	terrain.tile_set.tile_size = atlas.texture_region_size
	terrain.set_cell(Vector2i.ZERO, terrain.tile_set.add_source(atlas), Vector2i.ZERO)
	status.hide()
	text = "Tap the keep"
	show()


func _load_texture_or_show_retry(path: String) -> Texture2D:
	var texture: Texture2D
	if ResourceLoader.exists(path, "Texture2D"):
		texture = ResourceLoader.load(path, "Texture2D") as Texture2D
	if texture == null:
		status.text = "Couldn’t load artwork\n" + path.get_file()
		text = "Retry"
		show()
	return texture


func _input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			press_position = event.position
			canceled = false
		elif event.canceled:
			canceled = true
	elif event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
		if press_position.distance_to(event.position) >= DRAG_THRESHOLD:
			canceled = true
	elif event is InputEventScreenTouch and (event.index > 0 or event.canceled):
		canceled = true
	elif event.is_action_pressed("ui_accept"):
		canceled = false


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		canceled = true


func _on_pressed() -> void:
	if canceled:
		return
	if status.visible:
		_load_art()
		return
	taps += 1
	text = "Taps  %d" % taps
