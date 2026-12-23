# FloodWatch Chennai

**An educational web project for exploring Chennai rainfall records and mapped drainage infrastructure.**

FloodWatch Chennai brings historical rainfall charts, drainage-network records and basic location indicators into one browser-based interface. It is a learning and exploration tool—not an operational flood-monitoring system.

## What the project currently does

- **Rainfall dashboard:** displays monthly and annual rainfall summaries from the bundled reference values (2017–2021).
- **Drainage map:** renders the bundled GeoJSON network with Leaflet, searchable by zone or ward where those attributes exist.
- **Map inspection:** opens a popup with the available attributes for an individual drainage feature.
- **Location indicators:** compares selected localities using rainfall, elevation and nearby drainage-record attributes.
- **Public reports:** can submit observations for administrator review when the optional Supabase project is configured.
- **Admin pages:** provide a browser interface for configured administrative workflows.

Some interface sections are educational placeholders. For example, the dashboard does not provide a live flood map or official flood alerts.

## How the main page works

1. `index.html` loads Leaflet, Chart.js and the project scripts.
2. `script.js` manages the rainfall charts, historical lookup and location-comparison interactions.
3. `drainage-map.js` loads `data/chennai_drains_complete.geojson`, keeps line geometries, and displays the records on a Leaflet map.
4. `public-data.js` connects to Supabase when the browser configuration is present. It loads published rainfall records and handles public report submissions.
5. `supabase-config.js` contains the browser-side Supabase configuration hook.

The project is built with plain HTML, CSS and JavaScript rather than a frontend framework.

## Technology

- HTML, CSS and vanilla JavaScript
- [Leaflet](https://leafletjs.com/) for interactive maps
- [Chart.js](https://www.chartjs.org/) for charts
- [Supabase](https://supabase.com/) for optional database and authentication features
- GeoJSON and CSV files for bundled data
- [OpenStreetMap](https://www.openstreetmap.org/copyright) map tiles

## Run locally

From the repository root, start a local web server:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

Use a local server rather than opening `index.html` directly so browser data requests can work.

## Optional Supabase setup

The public reporting and administrator features require a Supabase project.

1. Follow `README-ADMIN-SETUP.txt`.
2. Run the SQL in `supabase-setup.sql` in the Supabase SQL editor.
3. Configure the project URL and anon/public key in `supabase-config.js`.
4. Follow the setup guide to configure the administrator account.

**Security:** never place a Supabase `service_role` key in browser-side code or commit it to this repository. Use only the anon/public key in the browser, with access controlled by Row Level Security policies.

## Data and methodology notes

The `data/` directory contains multiple rainfall CSVs and drainage GeoJSON files. The interactive drainage map currently loads `chennai_drains_complete.geojson`. The repository also contains other drainage extracts and rainfall files; their presence does not mean every file is currently used by the interface.

Before using a dataset analytically, check its source, collection date, coordinate reference system, spatial coverage, field definitions and licence. Those details are not consistently documented alongside every bundled file yet.

The location indicators are **prototype calculations**, not validated flood-risk estimates:

- Rainfall is normalised against the largest value in the bundled 2017–2021 annual series.
- Elevation is converted into a score using fixed demonstration bands.
- Nearby drainage records are considered within 500 metres and mapped condition labels are converted to simple indicator values.
- The locality comparison and the separate elevation/risk tool currently use different weighting formulas. Their scores should not be compared as if they were one calibrated model.

These calculations do not account for all relevant factors such as rainfall intensity and duration, stormwater capacity, tide and backwater effects, soil infiltration, current drain obstruction, observed flood extent or validated historical flood outcomes. A score is not a probability of flooding.

## Known limitations

- The main drainage GeoJSON is approximately 14.6 MB, which can make the initial map load slow on weaker connections or devices.
- Locality coordinates and the 350 m visual circles are manually configured reference points, not surveyed administrative boundaries.
- Drainage condition values reflect the bundled records and may be missing, old or inconsistently labelled.
- Elevation values are requested from the external Open-Meteo elevation endpoint, so that feature requires an internet connection.
- Supabase-backed reporting and admin features work only after the project is configured; they are not enabled by the static files alone.
- This repository has not yet completed a documented end-to-end test pass across desktop and mobile browsers.

## Safety and scope

FloodWatch Chennai is an educational and informational project. It is **not** a live flood-warning, emergency-response or official government monitoring service. Map records and historical rainfall do not establish current on-ground conditions. For emergencies, follow official weather and disaster-management advisories.

## Repository

[kkjagdeep-prog/FloodWatch-Chennai](https://github.com/kkjagdeep-prog/FloodWatch-Chennai)
