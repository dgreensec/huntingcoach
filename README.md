# HuntingCoach

An offline hunting coach that runs in the phone's browser (PWA). Open the site once, then use Add to Home Screen; after that it works with no signal.

- **Today**: your level and next gate, open Arizona seasons, first and last light, homework
- **Learn**: lessons 1 to 6, cottontail, quail and rabbit-cleaning lessons with quizzes, quick field cards, the level path with gates
- **Routes**: plan a walk on a USGS topo or satellite map, see distance, time and first light, save the map offline, then follow it live
- **Field**: pin the truck and other spots, distance and bearing back with a compass arrow, light times from GPS, red night mode
- **Log**: one-tap hunt log with time and GPS, a daily bag counter, and a meat log that tracks weight, cuts and meals
- **Kit**: trip plan you can text, gear and survival checklists, backup and restore
- **SOS**: big coordinates, call 911, whistle, strobe, first aid cards

Data stays on the phone (localStorage). Regulations are for Arizona 2026-27. The current AZGFD booklet is always the final word.

When you change files, bump `CACHE` in `sw.js` so phones pick up the update.
