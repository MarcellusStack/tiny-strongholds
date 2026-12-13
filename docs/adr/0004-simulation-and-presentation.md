# Keep the turn simulation independent of Phaser

Travel, sleep, and manual play must produce consistent outcomes across different animation speeds and devices. Plain TypeScript owns the world and resolves actions. Phaser translates input and presents the results. This requires explicit communication between the two layers and lets us test entire journeys without rendering frames.
