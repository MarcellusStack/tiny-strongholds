extends RefCounted

const SIZE := 256
const BOUNDS := Rect2i(0, 0, SIZE, SIZE)
const VILLAGE := Vector2i(128, 128)

enum Tile { GRASS, ROUGH, WOODLAND, BRUSH, FOOTHILLS, MOUNTAINS, WATER, BRIDGE }

enum Landmark { RIVERSIDE_SITE, FOOTHILL_SITE, HUNT_AREA, SURFACE_ORE, RUINS, SHRINE,
		ABANDONED_CAMP, TRADING_VILLAGE }

var world_seed: String
var player_cell := VILLAGE + Vector2i.RIGHT
var landmarks: Dictionary[Vector2i, Landmark] = {VILLAGE: Landmark.TRADING_VILLAGE}
var _tiles := PackedByteArray()


func _init(value: String) -> void:
	world_seed = value
	_tiles.resize(SIZE * SIZE)
	var seeds := ("hedgelands/terrain/" + value).sha256_buffer()
	var relief := FastNoiseLite.new()
	relief.seed = seeds.decode_s32(0)
	relief.frequency = 0.045
	relief.fractal_octaves = 2
	var cover := FastNoiseLite.new()
	cover.seed = seeds.decode_s32(4)
	cover.frequency = 0.085
	cover.fractal_octaves = 2
	for y in SIZE:
		for x in SIZE:
			var distance_squared := Vector2i(x, y).distance_squared_to(VILLAGE)
			if distance_squared <= 2:
				continue # Grass clearing around the village.
			var height := relief.get_noise_2d(x, y)
			var growth := cover.get_noise_2d(x, y)
			var tile := Tile.GRASS
			# Leave the starting daylight radius walkable.
			if height > 0.52 and distance_squared > 7 * 7:
				tile = Tile.MOUNTAINS
			elif height > 0.28:
				tile = Tile.FOOTHILLS
			elif growth > 0.32:
				tile = Tile.WOODLAND
			elif growth > 0.14:
				tile = Tile.BRUSH
			elif growth < -0.32:
				tile = Tile.ROUGH
			_tiles[y * SIZE + x] = tile
	var rng := RandomNumberGenerator.new()
	rng.seed = seeds.decode_s64(8)
	var east := VILLAGE.x + rng.randi_range(8, 11)
	var west := rng.randi_range(54, 74)
	for center: int in [west, east]:
		for direction: int in [-1, 1]:
			_carve_river(rng, center, direction)
	rng.seed = seeds.decode_s64(16)
	var hills := Vector2i(west - rng.randi_range(10, 18), VILLAGE.y)
	var hunt := Vector2i(rng.randi_range(196, 236), VILLAGE.y)
	# Keep the village connected through both crossings.
	for x in range(hills.x, hunt.x + 1):
		_lower_peak(Vector2i(x, VILLAGE.y))
	landmarks[hunt] = Landmark.HUNT_AREA
	landmarks[hills] = Landmark.FOOTHILL_SITE

	# The outer bank connects to the bridge even around bends.
	var offset := rng.randi_range(16, 22)
	var direction := 1 if rng.randf() < 0.5 else -1
	var river: Vector2i
	for distance in range(offset, offset + 5):
		var row := VILLAGE.y + direction * distance
		river = Vector2i(_tiles.rfind(Tile.WATER, (row + 1) * SIZE - 1) % SIZE + 1, row)
		if tile_at(river + Vector2i.UP) != Tile.WATER and tile_at(river + Vector2i.DOWN) != Tile.WATER:
			break
	landmarks[river] = Landmark.RIVERSIDE_SITE
	for site: Vector2i in [river, hills]:
		var ground := Tile.GRASS if site == river else Tile.FOOTHILLS
		var index := site.y * SIZE + site.x
		for dy in range(-1, 2):
			_tiles[index + dy * SIZE] = ground
		_tiles[index + 1] = ground
		_tiles[index + 2] = Tile.WOODLAND
		_tiles[index + 3] = Tile.WOODLAND
		_tiles[index + 4] = Tile.ROUGH
		landmarks[site + Vector2i(4, 0)] = Landmark.SURFACE_ORE
	_scatter_discoveries(rng)


func _scatter_discoveries(rng: RandomNumberGenerator) -> void:
	var routes := AStarGrid2D.new()
	routes.region = BOUNDS
	routes.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_NEVER
	routes.jumping_enabled = true
	routes.update()
	for y in SIZE:
		for x in SIZE:
			var cell := Vector2i(x, y)
			if not is_traversable(cell):
				routes.set_point_solid(cell)

	const KINDS := [Landmark.RUINS, Landmark.SHRINE, Landmark.ABANDONED_CAMP, Landmark.SURFACE_ORE]
	var count := 0
	for y in range(8, SIZE, 20):
		for x in range(8, SIZE, 20):
			for attempt in 6:
				var cell := Vector2i(x + rng.randi_range(-4, 4), y + rng.randi_range(-4, 4))
				if tile_at(cell) in [Tile.WOODLAND, Tile.BRIDGE] or routes.is_point_solid(cell):
					continue
				if landmarks.keys().any(func(point: Vector2i) -> bool: return cell.distance_to(point) < 15):
					continue
				if routes.get_id_path(VILLAGE, cell).is_empty():
					continue
				landmarks[cell] = KINDS[count] if count < KINDS.size() else KINDS[rng.randi_range(0, 3)]
				count += 1
				break


func _carve_river(rng: RandomNumberGenerator, center: int, direction: int) -> void:
	var x := center
	var bend := rng.randi_range(8, 12)
	var crossing := 0
	for distance in range(VILLAGE.y + 1):
		var y := VILLAGE.y + direction * distance
		if y >= SIZE:
			break
		var previous := x
		if distance == bend and y > 0 and y < SIZE - 1:
			x = clampi(x + rng.randi_range(-5, 5), center - 18, center + 18)
			bend += rng.randi_range(4, 9)
		for column in range(mini(previous, x), maxi(previous, x) + 1):
			var cell := Vector2i(column, y)
			_tiles[y * SIZE + column] = Tile.WATER
			# Leave both banks connected even around the outside of a bend.
			for dy in range(-1, 2):
				for dx in range(-1, 2):
					_lower_peak(cell + Vector2i(dx, dy))
		if distance >= crossing and previous == x and bend > distance + 1 and y > 0 and y < SIZE - 1:
			_tiles[y * SIZE + x] = Tile.BRIDGE
			crossing = distance + rng.randi_range(30, 48)


func _lower_peak(cell: Vector2i) -> void:
	if tile_at(cell) == Tile.MOUNTAINS:
		_tiles[cell.y * SIZE + cell.x] = Tile.FOOTHILLS


func tile_at(cell: Vector2i) -> int:
	if not BOUNDS.has_point(cell):
		return -1
	return _tiles[cell.y * SIZE + cell.x]


func elevation_at(cell: Vector2i) -> int:
	match tile_at(cell):
		Tile.MOUNTAINS:
			return 2
		Tile.FOOTHILLS:
			return 1
		-1:
			return -1
	return 0


func is_traversable(cell: Vector2i) -> bool:
	return tile_at(cell) not in [-1, Tile.MOUNTAINS, Tile.WATER]
