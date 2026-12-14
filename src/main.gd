extends Node2D

const DRAG_THRESHOLD := 10.0
const VILLAGE := "res://assets/Environment/Buildings/Village/env_buildings_village.png"
const PINES := "res://assets/Environment/Terrain/Trees/env_trees_pines.png"

@export_file("*.png") var terrain_path := "res://assets/Environment/Terrain/Main/env_terrain_main.png"
@onready var safe: Control = $HUD/Safe
@onready var panel: BoxContainer = $HUD/Safe/Panel
@onready var status: Label = $HUD/Safe/Panel/Status
@onready var retry: Button = $HUD/Safe/Panel/Retry
@onready var close: Button = $HUD/Safe/Panel/Close
@onready var terrain: TileMapLayer = $Terrain
@onready var grid: Node2D = $Grid
@onready var scenery: TileMapLayer = $Scenery
@onready var selection: Line2D = $Selection

var press_position: Vector2
var tapping := false
var touches: Dictionary[int, bool] = {}
var display_safe_area: Rect2i
var orientation: DisplayServer.ScreenOrientation


func _ready() -> void:
	retry.pressed.connect(_load_art)
	close.pressed.connect(_dismiss)
	get_viewport().size_changed.connect(_layout)
	set_process(OS.has_feature("android"))
	_layout()
	_load_art()


func _process(_delta: float) -> void:
	# A 180-degree flip can move the cutout without resizing the viewport.
	if (DisplayServer.get_display_safe_area() != display_safe_area
			or DisplayServer.screen_get_orientation() != orientation):
		_layout()


func _layout() -> void:
	_cancel_tap()
	var bounds := get_viewport_rect()
	if OS.has_feature("android"):
		orientation = DisplayServer.screen_get_orientation()
		display_safe_area = DisplayServer.get_display_safe_area()
		var inset := get_viewport().get_screen_transform().affine_inverse() * Rect2(display_safe_area)
		if bounds.intersects(inset):
			bounds = bounds.intersection(inset)
	safe.position = bounds.position + Vector2(12, 12)
	safe.size = bounds.size - Vector2(24, 24)
	panel.vertical = safe.size.x >= 760 and not retry.visible
	panel.size_flags_horizontal = Control.SIZE_SHRINK_END if panel.vertical else Control.SIZE_SHRINK_CENTER
	panel.size_flags_vertical = Control.SIZE_SHRINK_CENTER if panel.vertical else Control.SIZE_SHRINK_END


func _dismiss() -> void:
	_cancel_tap()
	selection.hide()
	close.hide()
	status.text = "Tap a tile"


func _load_art() -> void:
	retry.hide()
	_layout()
	status.text = "Loading terrain  0/3"
	await get_tree().process_frame
	await get_tree().process_frame
	var ground := _load_texture_or_show_retry(terrain_path)
	if ground == null:
		return
	status.text = "Loading village  1/3"
	await get_tree().process_frame
	var village := _load_texture_or_show_retry(VILLAGE)
	if village == null:
		return
	status.text = "Loading pines  2/3"
	await get_tree().process_frame
	var pines := _load_texture_or_show_retry(PINES)
	if pines == null:
		return

	var tiles := TileSet.new()
	tiles.tile_shape = TileSet.TILE_SHAPE_ISOMETRIC
	tiles.tile_layout = TileSet.TILE_LAYOUT_DIAMOND_DOWN
	tiles.tile_size = ground.get_size()
	terrain.tile_set = tiles
	scenery.tile_set = tiles
	var soil := _add_tile(tiles, ground)
	var keep := _add_tile(tiles, village, 64)
	var woods := _add_tile(tiles, pines, 30)
	for x in 3:
		for y in 3:
			terrain.set_cell(Vector2i(x, y), soil, Vector2i.ZERO)
	scenery.set_cell(Vector2i(1, 1), keep, Vector2i.ZERO)
	for cell: Vector2i in [Vector2i(0, 1), Vector2i(1, 0), Vector2i(2, 1)]:
		scenery.set_cell(cell, woods, Vector2i.ZERO)

	$Camera2D.position = terrain.map_to_local(Vector2i(1, 1))
	var half := ground.get_size() / 2
	selection.points = [Vector2(0, -half.y), Vector2(half.x, 0),
			Vector2(0, half.y), Vector2(-half.x, 0)]
	grid.draw.connect(_draw_grid)
	grid.queue_redraw()
	status.text = "Tap a tile"


func _draw_grid() -> void:
	var outline := selection.points
	outline.append(outline[0])
	for cell in terrain.get_used_cells():
		grid.draw_set_transform(terrain.map_to_local(cell))
		grid.draw_polyline(outline, Color(0, 0, 0, 0.12), 2.0, true)


func _add_tile(tiles: TileSet, texture: Texture2D, lift: int = 0) -> int:
	var atlas := TileSetAtlasSource.new()
	atlas.texture = texture
	atlas.texture_region_size = texture.get_size()
	var id := tiles.add_source(atlas)
	atlas.create_tile(Vector2i.ZERO)
	atlas.get_tile_data(Vector2i.ZERO, 0).texture_origin = Vector2i(0, lift)
	return id


func _load_texture_or_show_retry(path: String) -> Texture2D:
	var texture: Texture2D
	if ResourceLoader.exists(path, "Texture2D"):
		texture = ResourceLoader.load(path, "Texture2D") as Texture2D
	if texture == null:
		status.text = "Couldn’t load artwork\n" + path.get_file()
		retry.show()
		_layout()
	return texture


func _cancel_tap() -> void:
	tapping = false


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST and is_node_ready():
		if close.visible:
			_dismiss()
		else:
			get_tree().quit()
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		touches.clear()
		_cancel_tap()


func _input(event: InputEvent) -> void:
	# Count fingers before the HUD consumes touches over its controls.
	if event is InputEventScreenTouch:
		if event.pressed and not event.canceled:
			touches[event.index] = true
		else:
			touches.erase(event.index)
		if event.index != 0 or event.canceled or touches.size() > 1:
			_cancel_tap()


func _unhandled_input(event: InputEvent) -> void:
	if terrain.tile_set == null:
		return
	if event is InputEventScreenTouch:
		if event.index == 0 and not event.canceled and touches.size() <= 1:
			_pointer(event.position, event.pressed)
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if touches.is_empty() and event.device != InputEvent.DEVICE_ID_EMULATION and not event.canceled:
			_pointer(event.position, event.pressed)
		elif event.canceled:
			_cancel_tap()
	elif event is InputEventScreenDrag or event is InputEventMouseMotion:
		if press_position.distance_to(event.position) >= DRAG_THRESHOLD:
			_cancel_tap()


func _pointer(point: Vector2, down: bool) -> void:
	if down:
		press_position = point
		tapping = true
	elif tapping:
		tapping = false
		if point.distance_to(press_position) >= DRAG_THRESHOLD:
			return
		var cell := terrain.local_to_map(terrain.make_canvas_position_local(point))
		if terrain.get_cell_tile_data(cell) != null:
			selection.position = terrain.map_to_local(cell)
			selection.show()
			status.text = "Tile %s" % cell
			close.show()
