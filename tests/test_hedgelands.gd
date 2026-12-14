extends GutTest

const Hedgelands := preload("res://src/world/hedgelands.gd")


func test_seeded_patches_and_open_village_approaches() -> void:
	for value: String in ["Aldren", "Briar", "0"]:
		var region := Hedgelands.new(value)
		var replay := Hedgelands.new(value)
		var patches := {}
		for y in 256:
			for x in 256:
				var cell := Vector2i(x, y)
				var tile := region.tile_at(cell)
				if tile != replay.tile_at(cell):
					fail_test("Terrain changed for %s at %s" % [value, cell])
					return
				if tile == region.tile_at(cell + Vector2i.RIGHT) and tile == region.tile_at(cell + Vector2i.DOWN):
					patches[tile] = cell
		assert_eq(patches.size(), 6, value)
		for tile: int in patches:
			var cell: Vector2i = patches[tile]
			assert_eq(region.is_traversable(cell), tile != Hedgelands.Tile.MOUNTAINS)
			match tile:
				Hedgelands.Tile.FOOTHILLS:
					assert_eq(region.elevation_at(cell), 1)
				Hedgelands.Tile.MOUNTAINS:
					assert_eq(region.elevation_at(cell), 2)
				_:
					assert_eq(region.elevation_at(cell), 0)
		for y in range(-7, 8):
			for x in range(-7, 8):
				var offset := Vector2i(x, y)
				if offset.length_squared() <= 49:
					assert_true(region.is_traversable(Hedgelands.VILLAGE + offset), value)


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
		assert_false(region.is_traversable(outside))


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
		assert_eq(replay.elevation_at(cell), original.elevation_at(cell), str(cell))
