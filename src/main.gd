extends Button

var taps: int = 0


func _pressed() -> void:
	taps += 1
	text = "Taps  %d" % taps
