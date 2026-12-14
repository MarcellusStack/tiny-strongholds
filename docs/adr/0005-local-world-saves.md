# Save each world in versioned Godot files

The mobile demo needs multiple persistent worlds and an autosave after each completed turn. Use Godot FileAccess in the app’s user data directory. Write each completed turn to a temporary snapshot, validate it, and retain the last valid snapshot during replacement so interruption recovery can restore a complete turn. Saves belong to the app installation, so file export and import provide backup and transfer between devices.
