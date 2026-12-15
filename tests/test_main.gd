extends GutTest


const PLAYER_IDENTITY := "Aldren (Human) · Waldläufer"


func test_enter_restart_and_randomize_world_seed() -> void:
	var scene := await _loaded_scene()
	var screen := scene.get_viewport() as SubViewport
	var seed_button: Button = scene.find_child("Seed")
	assert_not_null(seed_button)
	if seed_button == null:
		return
	var status: Label = scene.find_child("Status")
	for attempt in 2:
		await _tap(screen, Vector2(400, 180))
		await _tap(screen, seed_button.get_global_rect().get_center())
		var entry: LineEdit = scene.find_child("Entry")
		if attempt == 0:
			entry.text = " Briar "
		else:
			assert_eq(entry.text, "Briar")
		var start: Button = scene.find_child("Start")
		await _tap(screen, start.get_global_rect().get_center())
		assert_eq(seed_button.text, "Seed  Briar")
		assert_string_contains(status.text, PLAYER_IDENTITY)
	await _tap(screen, seed_button.get_global_rect().get_center())
	var random: Button = scene.find_child("Random")
	await _tap(screen, random.get_global_rect().get_center())
	assert_ne(seed_button.text, "Seed  Briar")
	assert_true(seed_button.visible)
	assert_eq(_tile_heading(status), "Tile (129, 128)")
	assert_string_contains(status.text, PLAYER_IDENTITY)


func test_pinch_keeps_hud_fixed_and_selects_the_zoomed_tile() -> void:
	var scene := await _loaded_scene()
	var screen := scene.get_viewport() as SubViewport
	var status: Label = scene.find_child("Status")
	var hud := status.get_global_rect()
	_pinch(screen, 64, 128)
	await get_tree().process_frame
	assert_eq(status.get_global_rect(), hud)
	await _tap(screen, Vector2(512, 236))
	assert_eq(_tile_heading(status), "Tile (130, 128)")
	_pinch(screen, 128, 64)
	await _tap(screen, Vector2(512, 180))
	assert_eq(_tile_heading(status), "Tile (130, 127)")


func test_pan_stops_at_map_edges_and_recenter_after_rotation_keeps_zoom() -> void:
	var scene := await _loaded_scene()
	var screen := scene.get_viewport() as SubViewport
	var status: Label = scene.find_child("Status")
	var initial_selection := status.text
	_pinch(screen, 64, 256)
	var terrain: TileMapLayer = scene.find_child("Terrain")
	var player := terrain.map_to_local(Vector2i(129, 128))
	_touch(screen, 0, true)
	_drag(screen, 0, Vector2(400, 50000))
	_touch(screen, 0, false, Vector2(400, 50000))
	assert_eq(status.text, initial_selection)
	await get_tree().process_frame
	await _tap(screen, Vector2(400, 180))
	assert_eq(_tile_heading(status), "Tile (0, 0)")
	await _tap(screen, Vector2(400, 40))
	assert_eq(_tile_heading(status), "Tile (0, 0)")
	screen.size = Vector2i(844, 390)
	await get_tree().process_frame
	for point: Vector2 in [Vector2(500, 220), Vector2(508, 222)]:
		_touch(screen, 0, true, point)
		_touch(screen, 0, false, point)
	assert_true(terrain.make_canvas_position_local(Vector2(422, 195)).is_equal_approx(player))
	await wait_seconds(0.3)
	assert_eq(_tile_heading(status), "Tile (0, 0)")
	await _tap(screen, Vector2(646, 307))
	assert_eq(_tile_heading(status), "Tile (130, 128)")


func test_double_tap_preserves_selection_and_resize_cancels_pending_tap() -> void:
	var scene := await _loaded_scene()
	var screen := scene.get_viewport() as SubViewport
	var status: Label = scene.find_child("Status")
	await _tap(screen, Vector2(512, 180))
	for tap in 2:
		_touch(screen, 0, true)
		_touch(screen, 0, false)
	await wait_seconds(0.3)
	assert_eq(_tile_heading(status), "Tile (130, 127)")
	_touch(screen, 0, true)
	_touch(screen, 0, false)
	screen.size = Vector2i(844, 390)
	await wait_seconds(0.3)
	assert_eq(_tile_heading(status), "Tile (130, 127)")


func test_pinch_tracks_midpoint_and_canceled_touch_cannot_select() -> void:
	var scene := await _loaded_scene()
	var screen := scene.get_viewport() as SubViewport
	var status: Label = scene.find_child("Status")
	var initial_selection := status.text
	_pinch(screen, 64, 128)
	var terrain: TileMapLayer = scene.find_child("Terrain")
	var anchor := terrain.make_canvas_position_local(Vector2(460, 180))
	_touch(screen, 0, true, Vector2(420, 180))
	_touch(screen, 1, true, Vector2(500, 180))
	_drag(screen, 1, Vector2(580, 180))
	assert_true(terrain.make_canvas_position_local(Vector2(500, 180)).is_equal_approx(anchor))
	_touch(screen, 1, false, Vector2(580, 180))
	_touch(screen, 0, false, Vector2(420, 180))
	assert_eq(status.text, initial_selection)
	_touch(screen, 0, true)
	var cancel := InputEventScreenTouch.new()
	cancel.canceled = true
	cancel.position = Vector2(400, 180)
	screen.push_input(cancel, true)
	_touch(screen, 0, false)
	assert_eq(status.text, initial_selection)
	var neighbor := terrain.get_global_transform_with_canvas() * terrain.map_to_local(Vector2i(129, 129))
	_touch(screen, 0, true, neighbor)
	_touch(screen, 0, false, neighbor)
	await wait_seconds(0.3)
	assert_eq(_tile_heading(status), "Tile (129, 129)")


func _pinch(screen: SubViewport, start: float, finish: float) -> void:
	var center := Vector2(screen.size) / 2
	_touch(screen, 0, true, center)
	_touch(screen, 1, true, center + Vector2(start, 0))
	_drag(screen, 1, center + Vector2(finish, 0))
	_touch(screen, 1, false, center + Vector2(finish, 0))
	_touch(screen, 0, false, center)


func _drag(screen: SubViewport, index: int, point: Vector2) -> void:
	var event := InputEventScreenDrag.new()
	event.index = index
	event.position = point
	screen.push_input(event, true)


func test_inspect_center_edge_and_corner() -> void:
	var scene := await _loaded_scene()
	var screen := scene.get_viewport() as SubViewport
	var status: Label = scene.find_child("Status")
	var center := Vector2(screen.size) / 2
	await _tap(screen, center)
	assert_string_contains(status.text, PLAYER_IDENTITY)
	assert_eq(_tile_heading(status), "Tile (129, 128)")
	await _tap(screen, center - Vector2(56, 28))
	assert_string_contains(status.text, "Trading Village · Grass\nElevation 0 · Walkable")
	assert_eq(_tile_heading(status), "Tile (128, 128)")
	await _tap(screen, center + Vector2(56, 28))
	assert_eq(_tile_heading(status), "Tile (130, 128)")
	await _tap(screen, center + Vector2(112, 0))
	assert_eq(_tile_heading(status), "Tile (130, 127)")
	await _tap(screen, center + Vector2(112, 26))
	assert_eq(_tile_heading(status), "Tile (130, 127)")
	var marker: Line2D = scene.find_child("Selection")
	assert_true(marker.visible)
	var marker_center := marker.get_global_transform_with_canvas().origin
	assert_true(marker_center.is_equal_approx(center + Vector2(112, 0)))


func _tile_heading(status: Label) -> String:
	return status.text.get_slice("\n", 0)


func _wait_for_tiles(status: Label) -> void:
	await wait_until(func() -> bool: return status.text.begins_with("Tile "), 2)
	await get_tree().physics_frame
	await get_tree().process_frame


func _tap(screen: SubViewport, point: Vector2) -> void:
	_send_button(screen, point, true)
	_send_button(screen, point, false)
	await wait_seconds(0.3)


func test_reusing_a_finger_during_a_pinch_does_not_select() -> void:
	var scene := await _loaded_scene()
	var screen := scene.get_viewport() as SubViewport
	var status: Label = scene.find_child("Status")
	var initial_selection := status.text
	_touch(screen, 0, true)
	_touch(screen, 1, true)
	_touch(screen, 0, false)
	screen.size = Vector2i(844, 390)
	await get_tree().process_frame
	_touch(screen, 0, true)
	_touch(screen, 0, false)
	_touch(screen, 1, false)
	await wait_seconds(0.3)
	assert_eq(status.text, initial_selection)
	_touch(screen, 0, true, Vector2(366, 167))
	_touch(screen, 0, false, Vector2(366, 167))
	await wait_seconds(0.3)
	assert_eq(_tile_heading(status), "Tile (128, 128)")


func test_second_finger_on_panel_cancels_map_tap() -> void:
	var scene := await _loaded_scene()
	var screen := scene.get_viewport() as SubViewport
	var status: Label = scene.find_child("Status")
	await _tap(screen, Vector2(screen.size) / 2 + Vector2(112, 0))
	await get_tree().process_frame
	var close: Button = scene.find_child("Close")
	var point := close.get_global_rect().get_center()
	_touch(screen, 0, true)
	_touch(screen, 1, true, point)
	_touch(screen, 0, false)
	assert_eq(_tile_heading(status), "Tile (130, 127)")
	_touch(screen, 1, false, point)


func _loaded_scene() -> Node:
	var screen := SubViewport.new()
	screen.size = Vector2i(800, 360)
	add_child_autofree(screen)
	var scene: Node = load("res://src/main.tscn").instantiate()
	screen.add_child(scene)
	var status: Label = scene.find_child("Status")
	await _wait_for_tiles(status)
	return scene


func _touch(screen: SubViewport, index: int, down: bool, point := Vector2.INF) -> void:
	var event := InputEventScreenTouch.new()
	event.index = index
	event.position = Vector2(screen.size) / 2 + Vector2(index * 64, 0) if point == Vector2.INF else point
	event.pressed = down
	screen.push_input(event, true)


func test_missing_art_can_be_retried_in_place() -> void:
	var scene: Node = load("res://src/main.tscn").instantiate()
	var retry: Button = scene.find_child("Retry")
	var terrain: String = scene.get("terrain_path")
	scene.set("terrain_path", "res://missing.png")
	add_child_autofree(scene)
	var status: Label = scene.find_child("Status")
	assert_string_contains(status.text, "0/11")
	await wait_until(func() -> bool: return retry.visible, 2)
	assert_string_contains(status.text, "missing.png")
	scene.set("terrain_path", terrain)
	retry.pressed.emit()
	await _wait_for_tiles(status)
	assert_false(retry.visible)
	assert_string_contains(status.text, PLAYER_IDENTITY)


func test_selection_survives_drag_and_resize_after_reloading() -> void:
	var path: String = ProjectSettings.get_setting("application/run/main_scene", "")
	var screen := SubViewport.new()
	add_child_autofree(screen)
	for landscape: Vector2i in [Vector2i(800, 360), Vector2i(844, 390)]:
		screen.size = landscape
		var scene: Node = load(path).instantiate()
		screen.add_child(scene)
		var status: Label = scene.find_child("Status")
		await _wait_for_tiles(status)
		var center := Vector2(screen.size) / 2
		assert_not_null(screen.get_camera_2d())
		var marker: Line2D = scene.find_child("Selection")
		assert_true(marker.is_visible_in_tree())
		assert_true(marker.get_global_transform_with_canvas().origin.is_equal_approx(center))
		assert_string_contains(status.text, PLAYER_IDENTITY)
		await _tap(screen, center)
		assert_eq(_tile_heading(status), "Tile (129, 128)")
		_send_button(screen, center, true)
		var drag := InputEventMouseMotion.new()
		drag.button_mask = MOUSE_BUTTON_MASK_LEFT
		drag.position = center + Vector2(56, 28)
		screen.push_input(drag, true)
		_send_button(screen, drag.position, false)
		assert_eq(_tile_heading(status), "Tile (129, 128)")
		_send_button(screen, center + Vector2(112, 0), true)
		screen.size = Vector2i(844, 390) if landscape.x == 800 else Vector2i(800, 360)
		await get_tree().physics_frame
		await get_tree().process_frame
		_send_button(screen, center + Vector2(112, 0), false)
		assert_eq(_tile_heading(status), "Tile (129, 128)")
		await _tap(screen, Vector2(screen.size) / 2 + Vector2(0, 56))
		# The drag moved the camera one tile west before the resize.
		assert_eq(_tile_heading(status), "Tile (129, 129)")
		await get_tree().process_frame
		var close: Button = scene.find_child("Close")
		assert_true(close.is_visible_in_tree())
		assert_true(close.size.x >= 44 and close.size.y >= 44)
		assert_true(screen.get_visible_rect().encloses(close.get_global_rect()))
		# Put a selectable tile under Close so a leaked tap would reopen the panel.
		var camera: Camera2D = scene.find_child("Camera2D")
		var point := close.get_global_rect().get_center()
		camera.position -= (point - Vector2(screen.size) / 2) / camera.zoom
		camera.force_update_scroll()
		await _tap(screen, point)
		assert_eq(status.text, "Tap a tile")
		assert_false(scene.find_child("Selection").visible)
		await get_tree().process_frame
		await _tap(screen, point)
		assert_eq(_tile_heading(status), "Tile (128, 128)")
		scene.free()


func _send_button(screen: SubViewport, position: Vector2, down: bool) -> void:
	var event := InputEventMouseButton.new()
	event.button_index = MOUSE_BUTTON_LEFT
	event.position = position
	event.pressed = down
	screen.push_input(event, true)
