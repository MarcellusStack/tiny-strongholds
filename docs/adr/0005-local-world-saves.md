# Store independent worlds in IndexedDB

The browser demo needs multiple persistent worlds and an autosave after each completed turn. Use versioned IndexedDB transactions to keep each turn's changes together. Saves belong to the browser on that device, so file export and import provide backup and transfer between devices.
