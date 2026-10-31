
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
  let heatLayer = null;
  let heatControl = null;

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
        color: "#ff8c00",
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
        ". Matching lines are highlighted in orange.";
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

  async function loadHeatmap(features) {
    statusElement.textContent =
      "Drainage map loaded. Preparing locality risk heatmap...";

    // Load Leaflet.heat extension.
    if (typeof L.heatLayer !== "function") {
      await new Promise(function (resolve, reject) {
        const script = document.createElement("script");

        script.src =
          "https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js";

        script.onload = resolve;

        script.onerror = () =>
          reject(new Error("Heatmap extension could not load."));

        document.head.appendChild(script);
      });
    }

    const yearSelect = document.getElementById("yearSelect");

    const selectedYear = yearSelect
      ? Number(yearSelect.value)
      : 2021;

    const year = annualRainfall[selectedYear]
      ? selectedYear
      : 2021;

    const rainfallScore =
      annualRainfall[year] / maximumRainfall * 100;

    const heatPoints = [];
    const markerLayer = L.layerGroup();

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

        const intensity = index / 100;

        heatPoints.push([
          latitude,
          longitude,
          intensity
        ]);

        let color = "#17aaa3";
        let category = "Lower prototype index";

        if (index >= 65) {
          color = "#d94b4b";
          category = "Higher prototype index";
        } else if (index >= 35) {
          color = "#e5a323";
          category = "Moderate prototype index";
        }

        const marker = L.circleMarker(
          [latitude, longitude],
          {
            radius: 7,
            color: "#ffffff",
            weight: 2,
            fillColor: color,
            fillOpacity: 0.95
          }
        );

        marker.bindPopup(`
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
        `);

        markerLayer.addLayer(marker);

      } catch (error) {
        console.warn("Could not analyse " + name, error);
      }
    }

    if (heatPoints.length === 0) {
      throw new Error("No locality heatmap points could be calculated.");
    }

    // Green-yellow-orange-red heatmap gradient.
    heatLayer = L.heatLayer(heatPoints, {
      radius: 48,
      blur: 40,
      maxZoom: 14,
      minOpacity: 0.35,
      max: 1,
      gradient: {
        0.20: "#2ecc71",
        0.40: "#a3d977",
        0.60: "#f1c40f",
        0.80: "#ff8c00",
        1.00: "#e53935"
      }
    });

    // Show the heatmap automatically.
    heatLayer.addTo(map);

    const overlays = {
      "Locality risk heatmap": heatLayer,
      "Locality risk markers": markerLayer
    };

    heatControl = L.control.layers(
      null,
      overlays,
      { collapsed: false }
    ).addTo(map);

    // Heatmap legend.
    const legend = L.control({ position: "bottomright" });

    legend.onAdd = function () {
      const div = L.DomUtil.create("div", "info legend");

      div.style.background = "white";
      div.style.padding = "12px";
      div.style.borderRadius = "8px";
      div.style.boxShadow = "0 1px 5px rgba(0,0,0,0.3)";
      div.style.lineHeight = "1.6";
      div.style.minWidth = "170px";

      div.innerHTML = `
        <strong>Preliminary Risk Index</strong>

        <div style="
          width: 160px;
          height: 13px;
          margin: 9px 0 5px;
          border-radius: 7px;
          background: linear-gradient(
            to right,
            #2ecc71,
            #a3d977,
            #f1c40f,
            #ff8c00,
            #e53935
          );
        "></div>

        <div style="
          display: flex;
          justify-content: space-between;
          font-size: 11px;
        ">
          <span>Lower</span>
          <span>Higher</span>
        </div>
      `;

      return div;
    };

    legend.addTo(map);

    statusElement.textContent =
      "Loaded " + features.length.toLocaleString() +
      " drainage lines and " + heatPoints.length +
      " locality heatmap points. The heatmap is displayed by default.";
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

    // Prepare the heatmap after the drainage network loads.
    await loadHeatmap(validFeatures);

    console.log(
      "FloodWatch drainage map and locality heatmap loaded."
    );

  } catch (error) {
    console.error("FloodWatch map error:", error);

    statusElement.textContent =
      "Map or heatmap error: " + error.message +
      ". Check your internet connection and data folder.";
  }
});
