# FloodWatch Chennai

**Urban water intelligence and flood-awareness project focused on Chennai, India.**

FloodWatch Chennai brings together historical rainfall information, mapped drainage records and educational flood-awareness resources in a single web interface. The project is intended to help users explore available information about urban water infrastructure and rainfall patterns.

## What it includes

- **Rainfall dashboard** — monthly rainfall charts, annual comparisons and summary statistics for the bundled 2017–2021 reference dataset.
- **Interactive drainage map** — Leaflet map with searchable drainage records, map popups and condition-based styling.
- **Location context** — Chennai locality markers and map layers for exploring the supplied geographic data.
- **Flood-awareness content** — educational information about rainfall-related risks and preparedness.
- **Public reporting workflow** — optional Supabase integration for submitting flood observations for administrator review.
- **Admin portal** — optional single-admin tools for managing published rainfall records, reviewing reports and maintaining inspection records.
- **Responsive interface** — light/dark theme support and mobile-friendly layouts.

## Technology

- HTML, CSS and vanilla JavaScript
- [Leaflet](https://leafletjs.com/) for interactive maps
- [Chart.js](https://www.chartjs.org/) for rainfall charts
- [Supabase](https://supabase.com/) for optional authentication and database-backed reporting
- GeoJSON and CSV datasets stored in the repository
- OpenStreetMap tiles for map display

## Run locally

This is a static web project. From the repository root, start a local web server:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

Opening the HTML file directly may prevent some browser features or data requests from working correctly.

## Supabase configuration (optional)

The public reporting and administrator features require a Supabase project.

1. Follow the detailed instructions in [README-ADMIN-SETUP.txt](README-ADMIN-SETUP.txt).
2. Run the SQL in `supabase-setup.sql` in the Supabase SQL editor.
3. Configure the project URL and anon/public key in `supabase-config.js`.
4. Create the administrator account and configure its authorised user ID as described in the setup guide.

**Security:** never put a Supabase `service_role` key in browser-side code or commit it to this repository. The browser configuration should use only the anon/public key, with access controlled by the database's Row Level Security policies.

## Data and limitations

The repository contains rainfall CSV files and Chennai drainage GeoJSON datasets under `data/`. The interface displays the supplied project datasets; their completeness, collection methods, coordinate accuracy and update frequency should be checked before using them for analysis.

FloodWatch Chennai is an educational and informational project. It is **not** a live flood-warning, emergency-response or official government monitoring service. Map records and historical rainfall do not establish current on-ground conditions. For emergencies, follow official weather and disaster-management advisories.

## Project

Repository: [kkjagdeep-prog/FloodWatch-Chennai](https://github.com/kkjagdeep-prog/FloodWatch-Chennai)
