# AIRTRACE — Haldia

**An interactive decision-support prototype for exploring where additional air-quality monitoring could be useful in Haldia, West Bengal.**

AIRTRACE helps users inspect existing monitoring anchors, compare candidate locations without a station in this prototype, and try hypothetical sensor placements. It is a planning and demonstration tool: it does not measure air quality, estimate AQI, or predict pollutant concentrations.

## Start here

Open the [live AIRTRACE dashboard](https://sayantan-dev.github.io/airtrace-haldia/). The map and controls run in your browser. The default map, Open-Meteo wind data, and the JavaScript/CSS libraries need an internet connection.

A quick first tour:

1. Look at existing station markers and their coverage rings on the map.
2. Choose a blind-spot candidate in the ranked list on the left.
3. Read its Information Value score and spatial context in the Zone Inspector on the right.
4. Adjust a model weight to see how the ranking changes.
5. Select **Simulate New Sensor Here** to explore the effect of a hypothetical sensor.
6. Select **Reset Simulation** in the top bar to return to the baseline.

## Why AIRTRACE exists

Air-quality monitors provide observations at their locations. Places without a monitor do not have a measured AQI from that monitor, and filling gaps with invented or interpolated numbers could mislead people. AIRTRACE therefore focuses on the **monitoring network**: it highlights candidate places where gathering additional observations may be informative.

A peer-reviewed spatial study of Haldia discusses the distribution of air-quality observations and spatial patterns in the region: [PMC article](https://pmc.ncbi.nlm.nih.gov/articles/PMC9825091/). Policy and monitoring context is available in the [West Bengal State Environment Plan](https://www.wbpcb.gov.in/files/Mo-12-2021-12-34-40SEP.pdf) and the [WBPCB air-quality monitoring portal](https://aqmsdata.wbpcb.gov.in/).

The station coordinates and candidate attributes in this hackathon prototype are planning inputs. Check them against current official records and field conditions before operational use.

## Important: what labels and scores mean

- **Unmonitored** means this prototype has no station observation assigned to that candidate location.
- **Information Value / Monitoring priority (0–100)** ranks candidate locations using the selected spatial criteria. It is not an AQI, pollution level, health-risk score, exposure estimate, or official siting decision.
- **Simulated sensor** means a hypothetical sensor added by the user. It changes the planning calculation; it does not create observations or make local air-quality data available.
- **Coverage rings** are nominal planning radii around stations. They are not validated service areas, dispersion boundaries, or proof that residents inside the ring are represented.
- The population figure is a prototype proxy used in planning calculations. It is not a census estimate of exposed people.

## How to navigate the dashboard

### 1. Header and wind badge

The **AIRTRACE** title identifies the project. The badge shows wind speed and meteorological wind direction fetched for Haldia from Open-Meteo. Meteorological direction indicates where wind is coming **from**; the model reverses that direction when it estimates the bearing toward which wind flows for a simple alignment comparison.

If the request is unavailable, the badge switches to the built-in fallback of **14 km/h from 215° (southwest)**. The dashboard still works with this fallback, though wind-based ranking then reflects the fallback rather than live conditions. **Reset Simulation** removes all virtual sensors and clears the current selection.

### 2. Coverage overview

- **Population Covered** is an approximate share of candidate population proxies whose nearest existing or simulated sensor falls within 2 km. It is a prototype coverage indicator, not measured exposure or proof of service.
- **Active + Simulated Sensors** counts the four configured station anchors plus any virtual sensors currently added.
- Simulating a sensor can change this percentage and the rankings because nearest-station distances are recalculated.

### 3. GIS prioritization weights

There are four sliders, each from 0 to 100:

- **Coverage Gap (Distance):** gives more weight to candidates farther from an active or simulated station. The distance contribution reaches its maximum at 6 km.
- **Population Exposure:** gives more weight to the candidate's population-density proxy. This is a planning proxy, not a measured exposure estimate.
- **Downwind Alignment:** gives more weight when the candidate direction from the industrial core is more aligned with estimated current wind flow.
- **Land-Use & Vulnerability:** combines the candidate's industrial-activity and vulnerability attributes.

The slider values are relative model weights. Changing a slider immediately recalculates the Information Value scores and reorders the candidate list. If every slider is set to zero, the calculation is protected from division by zero; use positive values to express priorities.

### 4. Ranked priority blind spots

The left-hand list contains candidate locations not currently marked as simulated sensors. It sorts them from highest to lowest score under the current model weights.

Each row shows rank, candidate name, Information Value score, unmonitored status, and distance to the nearest active station. Select a row to focus the map and open its details in the Zone Inspector. A higher score means the selected criteria make that location more informative to investigate in this model; it does not mean pollution is higher there.

### 5. Map

The map displays:

- **Green markers:** configured existing monitoring station anchors.
- **Red or amber markers:** high or moderate priority candidates under current scoring thresholds; lower-priority candidates use a muted marker.
- **Cyan markers:** simulated sensors placed during the session.
- **Circles:** nominal planning radii around existing stations and simulated sensors.

Select a candidate marker or a row in the ranked list to inspect it. Use the **Layers** control at the upper-right to switch between the default dark-styled OpenStreetMap street layer and Esri World Imagery. Standard zoom controls are at the lower-right.

The OpenStreetMap raster tiles are styled in the browser to create a dark theme; they are not CARTO Dark Matter tiles. Attribution appears on the map. Follow the [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/) when using the public tile service.

### 6. Zone Inspector

Selecting a candidate opens details in the right-hand inspector:

- **Status:** distinguishes an unmonitored candidate from a simulated sensor location. Both can lack observation data.
- **Information Value:** the current comparative priority score out of 100.
- **Spatial context:** distance to the nearest station, wind relation and direction, wind speed, land-use label, and population proxy.
- **Sensitive landmarks:** example schools, hostels, hospitals, or other sensitive places associated with the candidate input.
- **Score breakdown:** normalized values for the four model dimensions used in the score.
- **Simulate New Sensor Here:** adds or removes a hypothetical sensor at this location.

The score breakdown is relative to the input value for each dimension. It is not a share of measured pollutant concentration.

### 7. Simulating a sensor

1. Select a candidate in the list or on the map.
2. In the inspector, choose **Simulate New Sensor Here**.
3. AIRTRACE adds a cyan marker and a 2 km planning ring at the selected coordinates.
4. The candidate is removed from the unmonitored ranking, and distances, scores, the coverage KPI, and sensor count update.
5. The inspector remains available for that location. Choose **Remove Simulated Sensor** to undo that placement, or use **Reset Simulation** to clear all placements.

Simulation is reversible and only affects the current browser session. It does not save a sensor deployment or send data anywhere.

## How the score is calculated

The model uses a weighted mean of four normalized inputs. With weights `w_d, w_p, w_w, w_v`, the score is:

`score = 100 × (w_d × d + w_p × p + w_w × a + w_v × v) / (w_d + w_p + w_w + w_v)`

where:

- `d = min(nearest-station distance / 6, 1)` with distance in kilometres;
- `p = populationDensityScore / 10`;
- `a = 1 − angularDifference(candidate bearing, wind-flow bearing) / 180`;
- `v = (industrialActivityScore + vulnerabilityScore) / 20`.

Distances are calculated geodesically with Leaflet's `map.distance()`. The wind bearing from the industrial core to the candidate is compared with wind **flow-to** bearing (meteorological direction-from plus 180°). This is a screening heuristic. It does not account for wind variability, terrain, emissions, atmospheric chemistry, or plume dispersion.

## Data and limitations

The prototype configures four station anchors and six candidate locations around Haldia. Each candidate has a population-density proxy, industrial-activity score, vulnerability score, land-use description, sensitive-landmark examples, and estimated-population input. These attributes are illustrative planning inputs and need independent validation. The application does not connect to a live WBPCB station-observation feed.

AIRTRACE does not include an emissions inventory, calibrated dispersion model, current official sensor status, land ownership, installation feasibility, power/network availability, or a formal public-health risk model. Use the interface for demonstration and discussion, not regulatory, medical, emergency, or investment decisions. A real deployment should validate coordinates and attributes with responsible agencies, local communities, and field surveys.

## Project files and technical architecture

This is a no-build frontend: no package installation, bundler, server-side application, or API key is required.

- `index.html` defines the dashboard panels and loads Tailwind Play CDN, Leaflet CSS/JS, local data, styles, and the application.
- `style.css` provides the dark dashboard, responsive layout, map markers, tooltips, inspector styling, and animations.
- `data.js` contains the Haldia map center, industrial-core coordinate, four station anchors, and six candidate-zone records.
- `app.js` creates the Leaflet map and layers, fetches wind from Open-Meteo with an offline fallback, calculates scores, renders the ranking and inspector, and handles simulations.
- `README.md` explains context, use, formula, and limitations.

External services: [Leaflet](https://leafletjs.com/) for interactive maps; [Open-Meteo](https://open-meteo.com/) for keyless wind conditions; OpenStreetMap standard raster tiles for the default map; and Esri World Imagery as an optional basemap. Tailwind is loaded through its Play CDN for prototype convenience.

## Run locally

### Option A: open the file

Download or clone the repository and open `index.html` in a modern browser. Some browsers restrict network requests from local files, so the live wind request may fall back to the offline value.

### Option B: serve the folder locally

From the project folder, run:

```sh
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Stop the local server with Ctrl+C in its terminal window.

Internet access is required to load CDN assets, wind API, and map tiles. If the basemap is blank, check the connection or try the other basemap; if wind cannot load, the dashboard should display the fallback.

## Deploy with GitHub Pages

1. Push the five project files to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Choose **Deploy from a branch**, select `main` and the `/(root)` folder, then save.
4. Wait for the Pages deployment workflow to finish successfully.
5. Open the site URL shown in the Pages settings. After asset changes, a hard refresh may be needed if the browser has cached old files.

## References

- Haldia spatial air-quality research: [PubMed Central](https://pmc.ncbi.nlm.nih.gov/articles/PMC9825091/)
- West Bengal State Environment Plan: [WBPCB PDF](https://www.wbpcb.gov.in/files/Mo-12-2021-12-34-40SEP.pdf)
- West Bengal monitoring portal: [WBPCB AQMS](https://aqmsdata.wbpcb.gov.in/)
- OpenStreetMap tile usage: [Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/)
