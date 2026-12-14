# Keep the turn simulation independent of rendering

Travel, sleep, and manual play must produce consistent outcomes across different animation speeds and devices. Typed GDScript objects own world state and resolve actions independently of the scene tree. Godot scenes translate touch input and present the resulting state. This requires explicit communication between the two layers and lets us test entire journeys without rendering frames.
