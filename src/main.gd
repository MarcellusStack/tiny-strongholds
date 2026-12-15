extends Node2D

const Hedgelands := preload("res://src/world/hedgelands.gd")
const DRAG_THRESHOLD := 10.0
const DOUBLE_TAP_RADIUS := 24.0
const MIN_ZOOM := 0.4375
const MAX_ZOOM := 1.75
const MOUSE := -1
const VILLAGE := "res://assets/Environment/Buildings/Village/env_buildings_village.png"
const WATER := "res://assets/Environment/Terrain/Main/env_terrain_water.png"
const KNIGHT := "res://assets/Characters/Knight/chr_knight_idle.png"
const Landmark := Hedgelands.Landmark
const LABELS := {
	Landmark.TRADING_VILLAGE: "Trading Village",
	Landmark.RIVERSIDE_SITE: "Riverside site",
	Landmark.FOOTHILL_SITE: "Foothill site",
	Landmark.HUNT_AREA: "Hunt area",
	Landmark.SURFACE_ORE: "Surface ore",
	Landmark.RUINS: "Ruins",
	Landmark.SHRINE: "Shrine",
	Landmark.ABANDONED_CAMP: "Abandoned camp",
}
const SCENERY := {
	Hedgelands.Tile.WATER: "res://rendering/ripples.svg",
	Hedgelands.Tile.BRIDGE: "res://rendering/bridge.svg",
	Hedgelands.Tile.WOODLAND: "res://assets/Environment/Terrain/Trees/env_trees_pines.png",
	Hedgelands.Tile.BRUSH: "res://assets/Environment/Terrain/Grass/env_grass_a.png",
	Hedgelands.Tile.FOOTHILLS: "res://assets/Environment/Terrain/Hills/env_hills_a.png",
	Hedgelands.Tile.MOUNTAINS: "res://assets/Environment/Terrain/Mountains/env_mountains_a.png",
}
const LIFT := {Hedgelands.Tile.WOODLAND: 30, Hedgelands.Tile.MOUNTAINS: 64}

@export_file("*.png") var terrain_path := "res://assets/Environment/Terrain/Main/env_terrain_main.png"
@onready var safe: Control = $HUD/Safe
@onready var heading: HBoxContainer = $HUD/Safe/Heading
@onready var seed_button: Button = $HUD/Safe/Heading/Seed
@onready var editor: HBoxContainer = $HUD/Safe/SeedEditor
@onready var entry: LineEdit = $HUD/Safe/SeedEditor/Entry
@onready var start: Button = $HUD/Safe/SeedEditor/Start
@onready var panel: BoxContainer = $HUD/Safe/Panel
@onready var status: Label = $HUD/Safe/Panel/Status
@onready var retry: Button = $HUD/Safe/Panel/Retry
@onready var close: Button = $HUD/Safe/Panel/Close
@onready var terrain: TileMapLayer = $Terrain
@onready var grid: Node2D = $Grid
@onready var scenery: TileMapLayer = $Scenery
@onready var selection: Line2D = $Selection
@onready var player: AnimatedSprite2D = $Player
@onready var camera: Camera2D = $Camera2D
@onready var tap_delay: Timer = $TapDelay

var press_position: Vector2
var pending_tap: Vector2
var pending_cell: Vector2i
var second_tap := false
var tapping := false
var touches: Dictionary[int, Vector2] = {}
var world: Hedgelands
var painted: Rect2i
var soil: int
var village_source_id: int
var marker_source_id: int
var rough: int
var water: int
var scenery_ids: Dictionary[int, int] = {}
var keyboard_height: int
var display_safe_area: Rect2i
var orientation: DisplayServer.ScreenOrientation


func _ready() -> void:
	seed_button.pressed.connect(_edit_seed.bind(true))
	$HUD/Safe/SeedEditor/Cancel.pressed.connect(_edit_seed.bind(false))
	$HUD/Safe/SeedEditor/Random.pressed.connect(_random_world)
	entry.text_changed.connect(func(value: String) -> void: start.disabled = value.strip_edges().is_empty())
	entry.text_submitted.connect(_start_world)
	start.pressed.connect(func() -> void: _start_world(entry.text))
	retry.pressed.connect(_load_art)
	close.pressed.connect(_dismiss)
	tap_delay.timeout.connect(_select_tile)
	get_viewport().size_changed.connect(_layout)
	set_process(OS.has_feature("android"))
	_layout()
	_load_art()


func _process(_delta: float) -> void:
	# A 180-degree flip can move the cutout without resizing the viewport.
	if (DisplayServer.get_display_safe_area() != display_safe_area
			or DisplayServer.screen_get_orientation() != orientation
			or DisplayServer.virtual_keyboard_get_height() != keyboard_height):
		_layout()


func _layout() -> void:
	_cancel_gesture()
	if world != null:
		_move_camera(camera.position)
	var bounds := get_viewport_rect()
	if OS.has_feature("android"):
		orientation = DisplayServer.screen_get_orientation()
		display_safe_area = DisplayServer.get_display_safe_area()
		keyboard_height = DisplayServer.virtual_keyboard_get_height()
		var usable := Rect2(display_safe_area)
		if keyboard_height > 0:
			usable.end.y = minf(usable.end.y, DisplayServer.screen_get_size().y - keyboard_height)
		var inset := get_viewport().get_screen_transform().affine_inverse() * usable
		if bounds.intersects(inset):
			bounds = bounds.intersection(inset)
	safe.position = bounds.position + Vector2(12, 12)
	safe.size = bounds.size - Vector2(24, 24)
	panel.vertical = safe.size.x >= 760 and not retry.visible
	panel.size_flags_horizontal = Control.SIZE_SHRINK_END if panel.vertical else Control.SIZE_SHRINK_CENTER
	panel.size_flags_vertical = Control.SIZE_SHRINK_CENTER if panel.vertical else Control.SIZE_SHRINK_END


func _dismiss() -> void:
	_cancel_gesture()
	selection.hide()
	close.hide()
	status.text = "Tap a tile"


func _load_art() -> void:
	retry.hide()
	_layout()
	var total := 5 + SCENERY.size()
	status.text = "Loading terrain  0/%d" % total
	await get_tree().process_frame
	await get_tree().process_frame
	var ground := _load_texture_or_show_retry(terrain_path)
	if ground == null:
		return
	status.text = "Loading village  1/%d" % total
	await get_tree().process_frame
	var village := _load_texture_or_show_retry(VILLAGE)
	if village == null:
		return
	status.text = "Loading water  2/%d" % total
	await get_tree().process_frame
	var river := _load_texture_or_show_retry(WATER)
	if river == null:
		return
	var tiles := TileSet.new()
	tiles.tile_shape = TileSet.TILE_SHAPE_ISOMETRIC
	tiles.tile_layout = TileSet.TILE_LAYOUT_DIAMOND_DOWN
	tiles.tile_size = ground.get_size()
	soil = _add_tile(tiles, ground)
	rough = _add_tile(tiles, ground, 0, Color(0.78, 0.78, 0.78))
	water = _add_tile(tiles, river, 0, Color(0.63, 0.63, 0.63))
	village_source_id = _add_tile(tiles, village, 64)
	scenery_ids.clear()
	for tile: int in SCENERY:
		status.text = "Loading scenery  %d/%d" % [3 + scenery_ids.size(), total]
		await get_tree().process_frame
		var texture := _load_texture_or_show_retry(SCENERY[tile])
		if texture == null:
			return
		scenery_ids[tile] = _add_tile(tiles, texture, LIFT.get(tile, 0))
	status.text = "Loading landmarks  %d/%d" % [total - 2, total]
	await get_tree().process_frame
	var sheet := _load_texture_or_show_retry("res://src/rendering/landmarks.svg")
	if sheet == null:
		return
	var atlas := TileSetAtlasSource.new()
	atlas.texture = sheet
	atlas.texture_region_size = Vector2i(192, 160)
	marker_source_id = tiles.add_source(atlas)
	for i in atlas.get_atlas_grid_size().x:
		atlas.create_tile(Vector2i(i, 0))
		atlas.get_tile_data(Vector2i(i, 0), 0).texture_origin = Vector2i(0, 32)
	status.text = "Loading player  %d/%d" % [total - 1, total]
	await get_tree().process_frame
	var knight := _load_texture_or_show_retry(KNIGHT)
	if knight == null:
		return
	var frames := SpriteFrames.new()
	frames.rename_animation(&"default", &"idle")
	for i in 4:
		var frame := AtlasTexture.new()
		frame.atlas = knight
		frame.region = Rect2(i * 80, 0, 80, 80)
		frames.add_frame(&"idle", frame)
	player.sprite_frames = frames
	player.play(&"idle")
	terrain.tile_set = tiles
	scenery.tile_set = tiles
	var half := ground.get_size() / 2
	selection.points = [Vector2(0, -half.y), Vector2(half.x, 0),
			Vector2(0, half.y), Vector2(-half.x, 0)]
	grid.draw.connect(_draw_grid)
	camera.make_current()
	_start_world("Aldren")


func _edit_seed(open: bool) -> void:
	_cancel_gesture()
	heading.visible = not open
	panel.visible = not open
	editor.visible = open
	if open:
		entry.text = world.world_seed
		start.disabled = false
	else:
		entry.release_focus()


func _random_world() -> void:
	var value := str(randi())
	if value == world.world_seed:
		value += "0"
	_start_world(value)


func _start_world(value: String) -> void:
	value = value.strip_edges()
	if value.is_empty():
		return
	world = Hedgelands.new(value)
	seed_button.text = "Seed  " + value
	seed_button.show()
	_edit_seed(false)
	terrain.clear()
	scenery.clear()
	painted = Rect2i()
	player.position = terrain.map_to_local(world.player_cell)
	_move_camera(player.position, Vector2.ONE * MIN_ZOOM)
	pending_cell = world.player_cell
	_select_tile()


func _recenter() -> void:
	_cancel_gesture()
	_move_camera(player.position)


func _zoom_at(factor: float, previous: Vector2, point: Vector2) -> void:
	var anchor := terrain.make_canvas_position_local(previous)
	var zoom := Vector2.ONE * clampf(camera.zoom.x * factor, MIN_ZOOM, MAX_ZOOM)
	_move_camera(anchor - (point - get_viewport_rect().get_center()) / zoom, zoom)


func _move_camera(point: Vector2, zoom: Vector2 = camera.zoom) -> void:
	# Clamp in fractional tile coordinates so the camera follows the diamond edges.
	var origin := terrain.map_to_local(Vector2i.ZERO)
	var offset := (point - origin) / Vector2(terrain.tile_set.tile_size)
	var limit := float(Hedgelands.SIZE - 1)
	var x := clampf(offset.y + offset.x, 0, limit)
	var y := clampf(offset.y - offset.x, 0, limit)
	camera.position = origin + Vector2(x - y, x + y) * Vector2(terrain.tile_set.tile_size) / 2
	camera.zoom = zoom
	camera.force_update_scroll()
	_paint_view()


func _paint_view() -> void:
	var view := get_viewport_rect()
	var visible_cells := Rect2i(terrain.local_to_map(camera.position), Vector2i.ONE)
	for corner: Vector2 in [view.position, view.end, Vector2(view.end.x, 0), Vector2(0, view.end.y)]:
		var cell := terrain.local_to_map(terrain.make_canvas_position_local(corner))
		visible_cells = visible_cells.merge(Rect2i(cell, Vector2i.ONE))
	# Keep tall sprites beyond the edge and spare rows for the next drag.
	if painted.encloses(visible_cells.grow(2).intersection(Hedgelands.BOUNDS)):
		return
	var next := visible_cells.grow(4).intersection(Hedgelands.BOUNDS)
	for cell in terrain.get_used_cells():
		if not next.has_point(cell):
			terrain.erase_cell(cell)
			scenery.erase_cell(cell)
	for y in range(next.position.y, next.end.y):
		for x in range(next.position.x, next.end.x):
			var cell := Vector2i(x, y)
			if painted.has_point(cell):
				continue
			var tile := world.tile_at(cell)
			var base := soil
			if tile == Hedgelands.Tile.ROUGH:
				base = rough
			elif tile in [Hedgelands.Tile.WATER, Hedgelands.Tile.BRIDGE]:
				base = water
			terrain.set_cell(cell, base, Vector2i.ZERO)
			if cell == Hedgelands.VILLAGE:
				scenery.set_cell(cell, village_source_id, Vector2i.ZERO)
			elif world.landmarks.has(cell):
				var marker := world.landmarks[cell]
				scenery.set_cell(cell, marker_source_id, Vector2i(marker, 0))
			elif scenery_ids.has(tile):
				scenery.set_cell(cell, scenery_ids[tile], Vector2i.ZERO)
	painted = next
	grid.queue_redraw()


func _draw_grid() -> void:
	var outline := selection.points
	outline.append(outline[0])
	for cell in terrain.get_used_cells():
		grid.draw_set_transform(terrain.map_to_local(cell))
		grid.draw_polyline(outline, Color(0, 0, 0, 0.12), 2.0, true)


func _add_tile(tiles: TileSet, texture: Texture2D, lift: int = 0, tint := Color.WHITE) -> int:
	var atlas := TileSetAtlasSource.new()
	atlas.texture = texture
	atlas.texture_region_size = texture.get_size()
	var id := tiles.add_source(atlas)
	atlas.create_tile(Vector2i.ZERO)
	var data := atlas.get_tile_data(Vector2i.ZERO, 0)
	data.texture_origin = Vector2i(0, lift)
	data.modulate = tint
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


func _cancel_gesture() -> void:
	tapping = false
	tap_delay.stop()
	# Held fingers still count until release, even across a rotation.
	for index in touches:
		touches[index] = Vector2.INF


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST and is_node_ready():
		if editor.visible:
			_edit_seed(false)
		elif close.visible:
			_dismiss()
		else:
			get_tree().quit()
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		touches.clear()
		_cancel_gesture()


func _input(event: InputEvent) -> void:
	# Only presses that pass through the HUD get a map position.
	if event is InputEventScreenTouch:
		if event.canceled:
			touches.erase(event.index)
			_cancel_gesture()
		elif event.pressed:
			touches[event.index] = Vector2.INF
			tapping = false
		elif not touches.erase(event.index):
			tapping = false
	elif event is InputEventScreenDrag:
		_drag(event.index, event.position)
	elif event is InputEventMouseMotion and event.device != InputEvent.DEVICE_ID_EMULATION:
		_drag(MOUSE, event.position)
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.device != InputEvent.DEVICE_ID_EMULATION:
			touches.erase(MOUSE)
			if event.canceled or event.pressed:
				tapping = false


func _unhandled_input(event: InputEvent) -> void:
	if world == null or editor.visible:
		return
	if event is InputEventScreenTouch and not event.canceled:
		_pointer(event.index, event.position, event.pressed)
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if touches.is_empty() and event.device != InputEvent.DEVICE_ID_EMULATION and not event.canceled:
			_pointer(MOUSE, event.position, event.pressed)


func _drag(index: int, point: Vector2) -> void:
	var previous: Vector2 = touches.get(index, Vector2.INF)
	if not previous.is_finite():
		return
	if tapping and point.distance_to(press_position) < DRAG_THRESHOLD:
		return
	tapping = false
	touches[index] = point
	if touches.size() == 1:
		_move_camera(camera.position + (previous - point) / camera.zoom)
	elif touches.size() == 2:
		var other := Vector2.INF
		for finger in touches:
			if finger != index:
				other = touches[finger]
		var span := previous.distance_to(other)
		if other.is_finite() and span > 0:
			_zoom_at(point.distance_to(other) / span, (previous + other) / 2, (point + other) / 2)


func _pointer(index: int, point: Vector2, down: bool) -> void:
	if down:
		touches[index] = point
		press_position = point
		tapping = touches.size() == 1
		second_tap = (tapping and not tap_delay.is_stopped()
				and point.distance_to(pending_tap) <= DOUBLE_TAP_RADIUS)
		tap_delay.stop()
	elif tapping and touches.is_empty():
		tapping = false
		if point.distance_to(press_position) >= DRAG_THRESHOLD:
			return
		if second_tap:
			_recenter()
		else:
			pending_tap = point
			pending_cell = terrain.local_to_map(terrain.make_canvas_position_local(point))
			tap_delay.start()


func _select_tile() -> void:
	if Hedgelands.BOUNDS.has_point(pending_cell):
		selection.position = terrain.map_to_local(pending_cell)
		selection.show()
		var description: String = Hedgelands.Tile.find_key(world.tile_at(pending_cell)).capitalize()
		if pending_cell == world.player_cell:
			description = "Aldren (Human) · Waldläufer\n" + description
		if world.landmarks.has(pending_cell):
			description = LABELS[world.landmarks[pending_cell]] + " · " + description
		var travel := "Walkable" if world.is_traversable(pending_cell) else "Impassable"
		status.text = "Tile %s\n%s\nElevation %d · %s" % [
			pending_cell, description, world.elevation_at(pending_cell), travel]
		close.show()
