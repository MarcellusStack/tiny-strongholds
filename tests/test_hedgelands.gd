extends GutTest

const Hedgelands := preload("res://src/world/hedgelands.gd")


func test_each_location_is_addressable_without_wrapping_at_edges() -> void:
	var region := Hedgelands.new("Aldren")
	var count := 0
	for y in 256:
		for x in 256:
			if region.tile_at(Vector2i(x, y)) != -1:
				count += 1
	assert_eq(count, 65536)
	for outside: Vector2i in [Vector2i(-1, 1), Vector2i(1, -1), Vector2i(256, 0), Vector2i(0, 256)]:
		assert_eq(region.tile_at(outside), -1)


func test_seed_replays_in_reverse_exploration_order() -> void:
	var original := Hedgelands.new("Aldren")
	var other := Hedgelands.new("Briar")
	var samples: Dictionary[Vector2i, int] = {}
	var changed := false
	for i in 256:
		var cell := Vector2i(i, (i * 73) % 256)
		samples[cell] = original.tile_at(cell)
		if samples[cell] != other.tile_at(cell):
			changed = true
	assert_true(changed)
	var replay := Hedgelands.new(original.world_seed)
	var cells := samples.keys()
	cells.reverse()
	for cell: Vector2i in cells:
		assert_eq(replay.tile_at(cell), samples[cell], str(cell))
