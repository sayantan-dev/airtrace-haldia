# AIRTRACE — Haldia

AI-assisted environmental monitoring coverage and sensor-placement decision support for Haldia, West Bengal.

## Problem and evidence
A peer-reviewed Haldia study reports monitoring concentrated in industrial centers, leaving a larger surrounding area unmonitored: [Environmental Science and Pollution Research (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9825091/). See the [West Bengal State Environment Plan](https://www.wbpcb.gov.in/files/Mo-12-2021-12-34-40SEP.pdf) and [WBPCB monitoring system](https://aqmsdata.wbpcb.gov.in/) for monitoring initiatives.

## Epistemic honesty
AIRTRACE helps prioritize where observations may be valuable; it does not guess pollution. Unmonitored areas read **Data Insufficient — Recommended for Investigation**. Priority scores are not AQI, concentration, exposure, or interpolated air quality. Candidate attributes are prototype assumptions requiring validation.

## Four platform components
1. Coverage analysis using stations and nominal planning rings.
2. Multi-source integration of planning inputs, Open-Meteo wind and tiles.
3. Observation mapping with Leaflet dark and satellite layers.
4. GIS prioritization with adjustable weights and score breakdown.

## Architecture
Zero-build HTML5, CSS3, ES6, Tailwind Play CDN, Leaflet 1.9.4 and Open-Meteo. The default keyless dark street layer uses OpenStreetMap raster tiles with a grayscale dark treatment; Esri World Imagery remains available in the Leaflet layer switcher. CARTO's Dark Matter raster tiles now require an API key, so the prototype avoids those tiles instead of showing CARTO's API-key watermark.
- index.html: responsive dashboard and CDN assets
- style.css: dark layout, markers, pulse and responsive rules
- data.js: center, industrial core, four stations, six candidates
- app.js: map, live wind fallback, scoring and sensor simulation

Score is a weighted mean from 0–100 of normalized distance gap (min(distance/6 km,1)), population proxy (/10), wind alignment (1 minus angular difference/180), and combined industry/vulnerability (/20). Distances use Leaflet map.distance. Wind alignment is a screening heuristic, not a dispersion model. Population KPI approximates candidate population within 2 km circles; it is not exposure.

## Run locally
Open index.html directly, or serve the folder with python -m http.server 8000 and visit http://localhost:8000. Internet is needed for CDN, tiles and live wind. The map displays OpenStreetMap attribution and uses its standard tile endpoint; keep tile requests to normal interactive use and follow the [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/). Offline wind fallback is 14 km/h, 215° SW. Select a blind spot, tune weights, simulate a sensor, then reset.

## GitHub Pages
Push these files to GitHub. In Settings → Pages select Deploy from a branch, main, /(root), then save and use the published URL.

## Limitations
Coordinates, candidate attributes, population inputs and radii are prototype planning values, not authoritative records or measured service areas. No emissions, terrain, calibrated dispersion, siting feasibility or exposure model is included. Validate data before operational decisions.

