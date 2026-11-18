document.addEventListener("DOMContentLoaded", async function () {
  const mapElement = document.getElementById("drainageMap");
  const statusElement = document.getElementById("drainage-map-status");

  const searchInput = document.getElementById("drainageSearchInput");
  const searchButton = document.getElementById("drainageSearchButton");
  const clearButton = document.getElementById("drainageSearchClear");
  const resetButton = document.getElementById("resetDrainageMap");
  const searchResult = document.getElementById("drainageSearchResult");

  if (!mapElement || !statusElement) return;

  if (typeof L === "undefined") {
    statusElement.textContent = "Leaflet failed to load. Refresh the page.";
    return;
  }

  const map = L.map("drainageMap", {
    preferCanvas: true
  }).setView([13.0827, 80.2707], 11);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  let drainageLayer = null;
  let originalBounds = null;
  let localityZonesLayer = null;
  let localityMarkersLayer = null;
  let localityLegend = null;
  let localityLayerControl = null;

  const localities = {
    "Velachery": [12.9815, 80.2180],
    "Chennai Central": [13.0827, 80.2756],
    "Adyar": [13.0067, 80.2570],
    "Pallikaranai": [12.9381, 80.2150],
    "Sholinganallur": [12.9010, 80.2279],
    "Tambaram": [12.9249, 80.1000],
    "Perungudi": [12.9600, 80.2420],
    "Guindy": [13.0067, 80.2206],
    "Anna Nagar": [13.0850, 80.2101],
    "T. Nagar": [13.0418, 80.2341],
    "Mylapore": [13.0339, 80.2619],
    "Ambattur": [13.1143, 80.1548],
    "Porur": [13.0358, 80.1561],
    "Thiruvanmiyur": [12.9830, 80.2594]
  };

  const annualRainfall = {
    2017: 1571.592,
    2018: 607.0303,
    2019: 1183.238,
    2020: 1310.849,
    2021: 2157.371
  };

  const maximumRainfall = Math.max(
    ...Object.values(annualRainfall)
  );

  function safeText(value) {
    return String(value ?? "Not available").replace(
      /[&<>"']/g,
      function (character) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        }[character];
      }
    );
  }

  function getProperty(properties, name) {
    const key = Object.keys(properties || {}).find(
      key => key.toLowerCase() === name.toLowerCase()
    );

    return key ? properties[key] : null;
  }

  function displayValue(value, suffix = "") {
    if (value === null || value === undefined || value === "") {
      return "Not available";
    }

    return safeText(value) + suffix;
  }

  function lineStyle(feature) {
    const status = String(
      getProperty(feature.properties, "status") || ""
    ).trim().toLowerCase();

    let color = "#8796a8";

    if (status === "good") {
      color = "#17aaa3";
    } else if (
      status === "bad" ||
      status.includes("poor") ||
      status.includes("damaged")
    ) {
      color = "#d94b4b";
    }

    return {
      color: color,
      weight: 2,
      opacity: 0.85
    };
  }

  function createPopup(properties) {
    const zone = getProperty(properties, "zone");
    const ward = getProperty(properties, "ward");
    const location = getProperty(properties, "location");
    const type = getProperty(properties, "drain_type");
    const length = getProperty(properties, "drain_len");
    const lengthKm = getProperty(properties, "dlen_km");
    const width = getProperty(properties, "drain_wid");
    const depth = getProperty(properties, "drain_dep");
    const flow = getProperty(properties, "water_flow");
    const condition = getProperty(properties, "status");
    const obstacles = getProperty(properties, "obstacles");

    const lengthText =
      lengthKm !== null && lengthKm !== undefined && lengthKm !== ""
        ? displayValue(lengthKm, " km")
        : displayValue(length, " m");

    return `
      <div class="drainage-popup">
        <h3>${displayValue(location || type || "Drainage record")}</h3>
        <p><strong>Zone:</strong> ${displayValue(zone)}</p>
        <p><strong>Ward:</strong> ${displayValue(ward)}</p>
        <p><strong>Drain type:</strong> ${displayValue(type)}</p>
        <p><strong>Length:</strong> ${lengthText}</p>
        <p><strong>Width:</strong> ${displayValue(width, " m")}</p>
        <p><strong>Depth:</strong> ${displayValue(depth, " m")}</p>
        <p><strong>Water flow:</strong> ${displayValue(flow)}</p>
        <p><strong>Reported condition:</strong> ${displayValue(condition)}</p>
        <p><strong>Obstacles:</strong> ${displayValue(obstacles)}</p>
      </div>
    `;
  }

  function restoreAllLines() {
    if (!drainageLayer) return;

    drainageLayer.eachLayer(function (layer) {
      drainageLayer.resetStyle(layer);
    });
  }

  function clearDrainageSearch() {
    if (searchInput) searchInput.value = "";

    if (searchResult) {
      searchResult.textContent =
        "Search cleared. Showing all drainage lines.";
    }

    restoreAllLines();

    if (originalBounds && originalBounds.isValid()) {
      map.fitBounds(originalBounds, {
        padding: [20, 20],
        maxZoom: 14
      });
    }
  }

  function searchDrainage() {
    if (!searchInput || !drainageLayer) return;

    const query = searchInput.value.trim().toLowerCase();

    if (!query) {
      if (searchResult) {
        searchResult.textContent =
          "Please enter a zone or ward number.";
      }
      return;
    }

    const zoneMatch = query.match(/^zone\s*[:#-]?\s*(.+)$/i);
    const wardMatch = query.match(/^ward\s*[:#-]?\s*(.+)$/i);

    const searchType = zoneMatch ? "zone" : wardMatch ? "ward" : "both";

    const searchValue = (
      zoneMatch ? zoneMatch[1] :
      wardMatch ? wardMatch[1] :
      query
    ).trim();

    const matchingLayers = [];
    const matchingBounds = L.latLngBounds([]);

    drainageLayer.eachLayer(function (layer) {
      const properties = layer.feature.properties || {};

      const zone = String(
        getProperty(properties, "zone") ?? ""
      ).trim().toLowerCase();

      const ward = String(
        getProperty(properties, "ward") ?? ""
      ).trim().toLowerCase();

      const matchesZone =
        zone === searchValue || zone === "zone " + searchValue;

      const matchesWard =
        ward === searchValue || ward === "ward " + searchValue;

      const matches =
        searchType === "zone" ? matchesZone :
        searchType === "ward" ? matchesWard :
        matchesZone || matchesWard;

      if (matches) {
        matchingLayers.push(layer);

        if (layer.getBounds && layer.getBounds().isValid()) {
          matchingBounds.extend(layer.getBounds());
        }
      }
    });

    if (matchingLayers.length === 0) {
      restoreAllLines();

      if (searchResult) {
        searchResult.textContent =
          "No drainage records found for " + query + ".";
      }
      return;
    }

    drainageLayer.eachLayer(function (layer) {
      layer.setStyle({
        color: "#cbd2dc",
        weight: 1,
        opacity: 0.2
      });
    });

    matchingLayers.forEach(function (layer) {
      layer.setStyle({
        color: "#c88937",
        weight: 5,
        opacity: 1
      });

      layer.bringToFront();
    });

    if (matchingBounds.isValid()) {
      map.fitBounds(matchingBounds, {
        padding: [35, 35],
        maxZoom: 16
      });
    }

    if (searchResult) {
      searchResult.textContent =
        "Found " + matchingLayers.length.toLocaleString() +
        " drainage records matching " + query +
        ". Matching lines are highlighted in amber.";
    }
  }
    function toLocalXY(latitude, longitude, referenceLatitude) {
    const radius = 6371000;

    return {
      x: radius * longitude * Math.PI / 180 *
        Math.cos(referenceLatitude * Math.PI / 180),
      y: radius * latitude * Math.PI / 180
    };
  }

  function pointToSegmentDistance(point, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;

    if (lengthSquared === 0) {
      return Math.hypot(point.x - start.x, point.y - start.y);
    }

    let t = (
      (point.x - start.x) * dx +
      (point.y - start.y) * dy
    ) / lengthSquared;

    t = Math.max(0, Math.min(1, t));

    return Math.hypot(
      point.x - start.x - t * dx,
      point.y - start.y - t * dy
    );
  }

  function distanceToFeature(latitude, longitude, feature) {
    if (!feature.geometry) return Infinity;

    const point = toLocalXY(latitude, longitude, latitude);
    const geometry = feature.geometry;

    const lines = geometry.type === "LineString"
      ? [geometry.coordinates]
      : geometry.type === "MultiLineString"
        ? geometry.coordinates
        : [];

    let minimumDistance = Infinity;

    lines.forEach(function (line) {
      for (let i = 0; i < line.length - 1; i++) {
        const start = toLocalXY(
          line[i][1], line[i][0], latitude
        );

        const end = toLocalXY(
          line[i + 1][1], line[i + 1][0], latitude
        );

        minimumDistance = Math.min(
          minimumDistance,
          pointToSegmentDistance(point, start, end)
        );
      }
    });

    return minimumDistance;
  }

  function drainageConditionScore(properties) {
    const keys = Object.keys(properties || {});

    const statusKey = keys.find(key =>
      /status|condition|drainage.*state/i.test(key)
    );

    if (!statusKey) return 50;

    const status = String(properties[statusKey] || "")
      .toLowerCase()
      .trim();

    if (/good|satisfactory|clear|functional/.test(status)) {
      return 0;
    }

    if (/poor|bad|damaged|blocked|clogged|unsatisfactory/.test(status)) {
      return 100;
    }

    return 50;
  }

  function analyseDrainage(latitude, longitude, features) {
    const nearby = [];

    features.forEach(function (feature) {
      if (
        distanceToFeature(latitude, longitude, feature) <= 500
      ) {
        nearby.push(
          drainageConditionScore(feature.properties || {})
        );
      }
    });

    if (nearby.length === 0) {
      return { score: 50, count: 0 };
    }

    return {
      score: nearby.reduce((sum, value) => sum + value, 0) /
        nearby.length,
      count: nearby.length
    };
  }

  async function getElevation(latitude, longitude) {
    const url =
      "https://api.open-meteo.com/v1/elevation" +
      "?latitude=" + encodeURIComponent(latitude) +
      "&longitude=" + encodeURIComponent(longitude);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Elevation service unavailable.");
    }

    const data = await response.json();
    const elevation = Number(data.elevation?.[0]);

    if (!Number.isFinite(elevation)) {
      throw new Error("Invalid elevation data.");
    }

    return elevation;
  }

  function elevationScore(elevation) {
    if (elevation <= 5) return 100;
    if (elevation <= 10) return 75;
    if (elevation <= 20) return 50;
    if (elevation <= 40) return 25;
    return 10;
  }

  async function loadLocalityRiskZones(features) {

    // Remove previously displayed locality layers.
    if (localityZonesLayer) {
      map.removeLayer(localityZonesLayer);
    }

    if (localityMarkersLayer) {
      map.removeLayer(localityMarkersLayer);
    }

    // Remove the previous layer selector and legend.
    if (localityLayerControl) {
      map.removeControl(localityLayerControl);
    }

    if (localityLegend) {
      map.removeControl(localityLegend);
    }

    statusElement.textContent =
      "Preparing locality risk zones...";

    const yearSelect = document.getElementById("yearSelect");

    const selectedYear = yearSelect
      ? Number(yearSelect.value)
      : 2021;

    const year = annualRainfall[selectedYear]
      ? selectedYear
      : 2021;

    const rainfallScore =
      annualRainfall[year] / maximumRainfall * 100;

    const zonesLayer = L.layerGroup();
    const markerLayer = L.layerGroup();

    localityZonesLayer = zonesLayer;
    localityMarkersLayer = markerLayer;

    let successfulLocalities = 0;

    for (const [name, coordinates] of Object.entries(localities)) {
      const latitude = coordinates[0];
      const longitude = coordinates[1];

      try {
        const elevation = await getElevation(latitude, longitude);

        const elevationIndicator = elevationScore(elevation);

        const drainage = analyseDrainage(
          latitude,
          longitude,
          features
        );

        const index = Math.round(
          0.45 * rainfallScore +
          0.25 * elevationIndicator +
          0.30 * drainage.score
        );

        let color = "#17aaa3";
        let category = "Lower preliminary index";

        if (index >= 65) {
          color = "#d94b4b";
          category = "Higher preliminary index";
        } else if (index >= 35) {
          color = "#e5a323";
          category = "Moderate preliminary index";
        }

        const popupContent = `
          <div>
            <h3>${safeText(name)}</h3>
            <p><strong>Preliminary index:</strong> ${index}/100</p>
            <p><strong>Category:</strong> ${category}</p>
            <p><strong>Estimated elevation:</strong> ${elevation.toFixed(1)} m</p>
            <p><strong>Rainfall indicator (${year}):</strong> ${rainfallScore.toFixed(1)}/100</p>
            <p><strong>Elevation indicator:</strong> ${elevationIndicator}/100</p>
            <p><strong>Drainage records within 500 m:</strong> ${drainage.count}</p>
            <p><strong>Drainage indicator:</strong> ${drainage.score.toFixed(1)}/100</p>
            <p><em>Educational prototype indicator, not a flood forecast.</em></p>
          </div>
        `;

        // Draw a separate 350-metre circle around this locality.
        const riskZone = L.circle(
          [latitude, longitude],
          {
            radius: 350,
            color: color,
            weight: 2,
            opacity: 0.9,
            fillColor: color,
            fillOpacity: 0.20
          }
        );

        riskZone.bindPopup(popupContent);
        zonesLayer.addLayer(riskZone);

        // Add a marker at the centre of the locality.
        const marker = L.circleMarker(
          [latitude, longitude],
          {
            radius: 7,
            color: "#ffffff",
            weight: 2,
            fillColor: color,
            fillOpacity: 1
          }
        );

        marker.bindPopup(popupContent);
        markerLayer.addLayer(marker);

        successfulLocalities++;

      } catch (error) {
        console.warn("Could not analyse " + name, error);
      }
    }

    if (successfulLocalities === 0) {
      throw new Error("No locality risk zones could be calculated.");
    }

    // Display both layers on the map by default.
    zonesLayer.addTo(map);
    markerLayer.addTo(map);

    const overlays = {
      "Locality risk zones": zonesLayer,
      "Locality risk markers": markerLayer
    };

    localityLayerControl = L.control.layers(
      null,
      overlays,
      { collapsed: false }
    ).addTo(map);
        // Create the risk index legend.
    const legend = L.control({
      position: "bottomright"
    });

    legend.onAdd = function () {
      const div = L.DomUtil.create("div", "info legend");

      div.style.background = "white";
      div.style.padding = "12px";
      div.style.borderRadius = "8px";
      div.style.boxShadow = "0 1px 5px rgba(0,0,0,0.3)";
      div.style.lineHeight = "1.8";
      div.style.minWidth = "170px";

      div.innerHTML = `
        <strong>Preliminary Risk Index</strong>

        <div style="margin-top:8px;">
          <span style="color:#17aaa3;">●</span>
          Lower (0–34)
        </div>

        <div>
          <span style="color:#e5a323;">●</span>
          Moderate (35–64)
        </div>

        <div>
          <span style="color:#d94b4b;">●</span>
          Higher (65–100)
        </div>

        <hr style="margin:8px 0;">

        <small>
          Each circle represents a 350 m visual area
          around a selected locality.
        </small>
      `;

      return div;
    };

    localityLegend = legend;
    legend.addTo(map);

    statusElement.textContent =
      "Loaded " + features.length.toLocaleString() +
      " drainage lines and " + successfulLocalities +
      " locality risk zones. Click a circle or marker for details.";
  }

  try {
    statusElement.textContent = "Loading Chennai drainage records...";

    const response = await fetch(
      "data/chennai_drains_complete.geojson"
    );

    if (!response.ok) {
      throw new Error("GeoJSON HTTP error: " + response.status);
    }

    const data = await response.json();

    if (
      data.type !== "FeatureCollection" ||
      !Array.isArray(data.features)
    ) {
      throw new Error("Invalid GeoJSON FeatureCollection.");
    }

    const validFeatures = data.features.filter(function (feature) {
      return feature.geometry &&
        (
          feature.geometry.type === "LineString" ||
          feature.geometry.type === "MultiLineString"
        );
    });

    if (validFeatures.length === 0) {
      throw new Error("No valid drainage lines found.");
    }

    // Make drainage features available to other project scripts.
    window.FloodWatchDrainageFeatures = validFeatures;

    drainageLayer = L.geoJSON(
      {
        type: "FeatureCollection",
        features: validFeatures
      },
      {
        style: lineStyle,
        onEachFeature: function (feature, layer) {
          layer.bindPopup(
            createPopup(feature.properties || {}),
            { maxWidth: 320 }
          );

          layer.on("mouseover", function () {
            layer.setStyle({ weight: 4, opacity: 1 });
          });

          layer.on("mouseout", function () {
            drainageLayer.resetStyle(layer);
          });
        }
      }
    ).addTo(map);

    originalBounds = drainageLayer.getBounds();

    if (originalBounds.isValid()) {
      map.fitBounds(originalBounds, {
        padding: [20, 20],
        maxZoom: 14
      });
    }

    // Zone and ward search controls.
    if (searchButton) {
      searchButton.addEventListener("click", searchDrainage);
    }

    if (clearButton) {
      clearButton.addEventListener("click", clearDrainageSearch);
    }

    if (resetButton) {
      resetButton.addEventListener("click", clearDrainageSearch);
    }

    if (searchInput) {
      searchInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") searchDrainage();
      });
    }

    requestAnimationFrame(() => map.invalidateSize());

    // Prepare locality risk zones after the drainage network loads.
    await loadLocalityRiskZones(validFeatures);

    // Recalculate locality risk zones whenever the year changes.
    const yearSelect = document.getElementById("yearSelect");

    if (yearSelect) {
      yearSelect.addEventListener("change", async function () {
        yearSelect.disabled = true;

        try {
          await loadLocalityRiskZones(validFeatures);
        } catch (error) {
          console.error("Risk recalculation error:", error);

          statusElement.textContent =
            "Could not recalculate risk zones: " + error.message;
        } finally {
          yearSelect.disabled = false;
        }
      });
    }

    console.log(
      "FloodWatch drainage map and locality risk zones loaded."
    );

  } catch (error) {
    console.error("FloodWatch map error:", error);

    statusElement.textContent =
      "Map or risk zone error: " + error.message +
      ". Check your internet connection and data folder.";
  }
});
