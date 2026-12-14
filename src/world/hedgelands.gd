extends RefCounted

const SIZE := 256
const BOUNDS := Rect2i(0, 0, SIZE, SIZE)
const VILLAGE := Vector2i(128, 128)

enum Tile { GRASS, ROUGH, WOODLAND, BRUSH, FOOTHILLS, MOUNTAINS }

var world_seed: String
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
	return BOUNDS.has_point(cell) and tile_at(cell) != Tile.MOUNTAINS
