# Naamakaran

An interactive atlas of Indian city names. Open `index.html` in a browser or serve this directory with any static file server. The map, city data, and Leaflet library are stored locally; the map works without an internet connection. Google Fonts are optional and fall back to system fonts when offline.

## What is covered

The India edition includes **150 curated city stories** across all six map regions. This is **not an exhaustive inventory of every Indian city**. Each record has a location, name timeline, explanation, language trail, change type, and source links. Some histories contain parallel names or traditions rather than a linear official rename; the text labels those distinctions.

The original entries are in `data.js`. Regional research is in `research/*.json`; run `node scripts/build-expanded-data.mjs` to validate and bundle it into `assets/expanded-data.js`. The generator rejects duplicate IDs, missing sources, malformed timelines, and coordinates outside India. This structure can be extended to other countries in a later edition with country-specific map data and validation bounds.

## Controls

- Click a map marker or a featured city to open its story. Click a numbered cluster to zoom into dense areas.
- Search current or former names; use region and story filters to narrow the atlas.
- Use **Browse all city stories** for an alphabetical index.
- Press `/` to focus search, copy a city's deep link with the share button, or use Reset view to return to the India overview.

## Verification

Run `node scripts/build-expanded-data.mjs` to rebuild the researched entries, then `node --check data.js && node --check app.js && node --check assets/expanded-data.js` to check JavaScript syntax.

## Map data

State and union territory boundaries were derived from [geoBoundaries India ADM1](https://www.geoboundaries.org/), sourced from the DataMeet India community and the Election Commission of India. The underlying boundary data is licensed [CC BY 2.5 IN](https://creativecommons.org/licenses/by/2.5/in/). The coordinates in `assets/india-states.js` are simplified for display. Leaflet 1.9.4 and Leaflet.markercluster 1.5.3 are included locally under their respective BSD 2-Clause and MIT licenses. Their full notices are in `assets/licenses/leaflet.txt` and `assets/licenses/markercluster.txt`.
