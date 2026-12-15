extends GutTest

const Hedgelands := preload("res://src/world/hedgelands.gd")
const Landmark := Hedgelands.Landmark
const RIVER := [Hedgelands.Tile.WATER, Hedgelands.Tile.BRIDGE]
const RIVER_SEEDS := ["Aldren", "Briar", "0", "Oak", "Delta"]


func test_player_starts_beside_village_with_an_open_step() -> void:
	for value: String in RIVER_SEEDS:
		var region := Hedgelands.new(value)
		var spawn: Vector2i = region.player_cell
		assert_eq(spawn.distance_to(Hedgelands.VILLAGE), 1.0, value)
		for cell: Vector2i in [spawn, spawn + Vector2i.DOWN]:
			assert_true(region.is_traversable(cell), value)
			assert_false(region.landmarks.has(cell), value)


func test_settlements_and_hunt_replay_across_rivers() -> void:
	for value: String in RIVER_SEEDS:
		var region := Hedgelands.new(value)
		var places := region.landmarks
		assert_eq(places, Hedgelands.new(value).landmarks, value)
		assert_eq(places[Hedgelands.VILLAGE], Landmark.TRADING_VILLAGE)
		var river: Vector2i = places.find_key(Landmark.RIVERSIDE_SITE)
		var hills: Vector2i = places.find_key(Landmark.FOOTHILL_SITE)
		assert_gte(river.distance_to(hills), 50.0)
		assert_eq(region.tile_at(river), Hedgelands.Tile.GRASS)
		assert_eq(region.tile_at(river + Vector2i.LEFT), Hedgelands.Tile.WATER)
		assert_eq(region.elevation_at(hills), 1)
		assert_has(places.values(), Landmark.HUNT_AREA)
		for site: Vector2i in [river, hills]:
			var woods := false
			var ore := false
			for y in range(-5, 6):
				for x in range(-5, 6):
					var cell := site + Vector2i(x, y)
					woods = woods or region.tile_at(cell) == Hedgelands.Tile.WOODLAND
					ore = ore or places.get(cell, -1) == Landmark.SURFACE_ORE
			assert_true(woods, value)
			assert_true(ore, value)


func test_discoveries_are_spread_across_the_region() -> void:
	for value: String in RIVER_SEEDS:
		var region := Hedgelands.new(value)
		var places := region.landmarks
		var routes := _walking_routes(region)
		for kind: int in [Landmark.RUINS, Landmark.SHRINE, Landmark.ABANDONED_CAMP]:
			assert_has(places.values(), kind)
		var spaced := 0
		for cell: Vector2i in places:
			var nearest := 26
			for other: Vector2i in places:
				if other != cell and cell.distance_to(other) < nearest:
					nearest = mini(nearest, routes.get_id_path(cell, other).size() - 1)
			if nearest >= 15 and nearest <= 25:
				spaced += 1
		assert_gt(spaced, 100, value)


func test_rivers_run_edge_to_edge_without_gaps_or_forks() -> void:
	for value: String in RIVER_SEEDS:
		var region := Hedgelands.new(value)
		var ends := Vector2i.ZERO
		for y in Hedgelands.SIZE:
			for x in Hedgelands.SIZE:
				var cell := Vector2i(x, y)
				if region.tile_at(cell) not in RIVER:
					continue
				var neighbors := 0
				for step: Vector2i in [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]:
					if region.tile_at(cell + step) in RIVER:
						neighbors += 1
				if y == 0:
					ends.x += 1
				elif y == Hedgelands.SIZE - 1:
					ends.y += 1
				assert_eq(neighbors, 1 if y in [0, Hedgelands.SIZE - 1] else 2, str(cell))
		assert_eq(ends, Vector2i(2, 2), value)


func _walking_routes(region: Hedgelands) -> AStarGrid2D:
	var routes := AStarGrid2D.new()
	routes.region = Hedgelands.BOUNDS
	routes.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_NEVER
	routes.default_estimate_heuristic = AStarGrid2D.HEURISTIC_MANHATTAN
	routes.update()
	for y in Hedgelands.SIZE:
		for x in Hedgelands.SIZE:
			var cell := Vector2i(x, y)
			if not region.is_traversable(cell):
				routes.set_point_solid(cell)
	return routes


func test_rivers_split_the_region_until_crossed_by_bridge() -> void:
	for value: String in RIVER_SEEDS:
		var region := Hedgelands.new(value)
		var routes := _walking_routes(region)
		var bridges: Array[Vector2i] = []
		for y in Hedgelands.SIZE:
			for x in Hedgelands.SIZE:
				var cell := Vector2i(x, y)
				if region.tile_at(cell) == Hedgelands.Tile.WATER:
					assert_true(routes.is_point_solid(cell))
				elif region.tile_at(cell) == Hedgelands.Tile.BRIDGE:
					bridges.append(cell)
		assert_false(bridges.is_empty(), value)
		for cell: Vector2i in region.landmarks:
			assert_false(routes.get_id_path(Hedgelands.VILLAGE, cell).is_empty(), str(cell))
			assert_false(region.tile_at(cell) in RIVER)
		for bridge in bridges:
			assert_false(routes.get_id_path(Hedgelands.VILLAGE, bridge).is_empty(), str(bridge))
			assert_true(region.is_traversable(bridge + Vector2i.LEFT))
			assert_true(region.is_traversable(bridge + Vector2i.RIGHT))
		for bridge in bridges:
			routes.set_point_solid(bridge)
		for destination: int in [Landmark.RIVERSIDE_SITE, Landmark.FOOTHILL_SITE, Landmark.HUNT_AREA]:
			assert_true(routes.get_id_path(Hedgelands.VILLAGE, region.landmarks.find_key(destination)).is_empty())
		for bridge in bridges:
			assert_true(routes.get_id_path(bridge + Vector2i.LEFT, bridge + Vector2i.RIGHT).is_empty())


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
				if tile in RIVER:
					continue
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
