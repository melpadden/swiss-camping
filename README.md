# Wildpitch (working title)

Prototype of a "where can I legally camp tonight?" tool. Starts in Switzerland, designed to extend across Europe and beyond.

## What it does today

- Map of Switzerland with swisstopo basemap.
- Toggleable overlays for federal protected zones: national parks of national importance, federal hunting reserves, wildlife rest zones (Wildruhezonen), BLN landscape inventory, water/migratory bird reserves.
- Click anywhere on the map → "risk check" calls the swisstopo identify API and shows which protected zones overlap, with severity (prohibited / restricted / caution / ok), seasonal restrictions, legal basis, canton, and a deep link to the cantonal map portal.

## Stack

- Vite + React + TypeScript
- MapLibre GL JS (open, no API keys)
- swisstopo WMS/WMTS for tiles & overlays
- BAFU MapServer identify API for point-in-polygon checks
- proj4 for WGS84 ↔ LV95 coordinate transform

## Run it

```
cd app
npm install
npm run dev
```

## Architecture (extensibility-first)

The country/region logic is behind a single interface — `CampingProvider` in [app/src/providers/types.ts](app/src/providers/types.ts). Switzerland is implemented as `swissProvider` in [app/src/providers/swiss.ts](app/src/providers/swiss.ts). To add a new region:

1. Implement `CampingProvider`:
   - `overlays`: the map layers to show (WMS today; WMTS/vector tiles trivial to add).
   - `riskCheck(lng, lat)`: query whatever local API gives you "is this point inside a protected polygon?" and map results to the common `ProtectedZoneHit` shape with a `severity` value.
2. Register it in [app/src/providers/index.ts](app/src/providers/index.ts).

The UI is provider-agnostic — switching the region dropdown re-bounds the map, swaps overlays, and re-routes risk checks.

## Candidate next regions

| Region | Authoritative source for protected areas |
|---|---|
| France | IGN Géoportail / data.gouv.fr (Natura 2000, parcs nationaux/régionaux) |
| Germany | BfN Schutzgebiete (federal), Länder geoportals for state-level rules |
| Austria | basemap.at + Natura 2000 / Naturschutzgebiete per Bundesland |
| Italy | Geoportale Nazionale + parchi nazionali/regionali |
| EU-wide baseline | European Environment Agency CDDA / Natura 2000 WMS |
| Norway/Sweden/Finland | National geoportals — also where *allemansrätten* (right to roam) matters most |

For most of Europe, a single EEA-backed provider gives a workable baseline, with country-specific providers layered on top for the local nuances (e.g. cantonal Wildruhezonen in CH, *zone B* park boundaries in IT, etc.).

## Known gaps / next obvious work

- **Cantonal/communal rules are not modelled.** The federal overlay tells you if you're in a no-go zone; it does not tell you whether a specific commune bans wild camping below the treeline. A second pass needs to ingest per-canton text or contact info.
- **No habitat/treeline awareness.** SAC's rule of thumb is "above treeline" — we should overlay forest/habitat layers (WSL habitat map) and show treeline as a soft signal.
- **No routing or campsite directory** yet. Add official campsites (camping.info, Nomady) as a separate overlay.
- **Identify tolerance.** Currently 10 px — fine at country scale, may over-trigger on dense polygons. Probably want zoom-adaptive tolerance.
- **No mobile layout.** The sidebar collapses to nothing on small screens.

## Sources / attribution

- swisstopo (basemap + WMTS)
- BAFU / Federal Office for the Environment (protected zone layers)
- api3.geo.admin.ch (identify API)
