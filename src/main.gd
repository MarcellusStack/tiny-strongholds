extends Button

const DRAG_THRESHOLD := 10.0

var taps: int = 0
var press_position: Vector2
var canceled := false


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


func _pressed() -> void:
	if canceled:
		return
	taps += 1
	text = "Taps  %d" % taps
