extends RefCounted

const SIZE := 256
const DIRECTIONS := [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]
const BOUNDS := Rect2i(0, 0, SIZE, SIZE)
const VILLAGE := Vector2i(128, 128)

enum Tile { FIELD, PINES, VILLAGE }

var world_seed: String
var _tiles := PackedByteArray()


func _init(value: String) -> void:
	world_seed = value
	_tiles.resize(SIZE * SIZE)
	var rng := RandomNumberGenerator.new()
	rng.seed = ("hedgelands/pines/" + value).sha256_buffer().decode_s64(0)
	# Grow small stands with short walks. No terrain blocks travel yet.
	for stand in 4096:
		var cell := Vector2i(rng.randi_range(0, SIZE - 1), rng.randi_range(0, SIZE - 1))
		for step in 4:
			if not BOUNDS.has_point(cell):
				break
			_tiles[cell.y * SIZE + cell.x] = Tile.PINES
			cell += DIRECTIONS[rng.randi_range(0, 3)]
	_tiles[VILLAGE.y * SIZE + VILLAGE.x] = Tile.VILLAGE


func tile_at(cell: Vector2i) -> int:
	if not BOUNDS.has_point(cell):
		return -1
	return _tiles[cell.y * SIZE + cell.x]
