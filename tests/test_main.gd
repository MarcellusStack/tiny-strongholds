extends GutTest


func test_one_response_per_tap_even_after_reloading() -> void:
	var path: String = ProjectSettings.get_setting("application/run/main_scene", "")
	assert_ne(path, "")
	if path.is_empty():
		return

	var screen := SubViewport.new()
	add_child_autofree(screen)
	for launch in 2:
		screen.size = Vector2i(360, 800)
		var scene: Node = load(path).instantiate()
		screen.add_child(scene)
		await get_tree().process_frame
		var target: Button = scene.find_child("Target")
		assert_eq(target.text, "Tap the keep")
		var center := Vector2(screen.size) / 2
		_send_button(screen, center, true)
		var drag := InputEventMouseMotion.new()
		drag.button_mask = MOUSE_BUTTON_MASK_LEFT
		drag.position = center + Vector2(48, 0)
		screen.push_input(drag, true)
		_send_button(screen, drag.position, false)
		assert_eq(target.text, "Tap the keep")
		for count in [1, 2]:
			if count == 2:
				screen.size = Vector2i(800, 360)
				await get_tree().process_frame
			center = Vector2(screen.size) / 2
			_send_button(screen, center, true)
			_send_button(screen, center, false)
			assert_eq(target.text, "Taps  %d" % count)
		scene.free()


func _send_button(screen: SubViewport, position: Vector2, down: bool) -> void:
	var event := InputEventMouseButton.new()
	event.button_index = MOUSE_BUTTON_LEFT
	event.position = position
	event.pressed = down
	screen.push_input(event, true)
