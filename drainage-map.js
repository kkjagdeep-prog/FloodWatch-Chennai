
document.addEventListener("DOMContentLoaded", async function () {
  const mapElement = document.getElementById("drainageMap");
  const statusElement = document.getElementById("drainage-map-status");

  const searchInput = document.getElementById("drainageSearchInput");
  const searchButton = document.getElementById("drainageSearchButton");
  const clearButton = document.getElementById("drainageSearchClear");
  const resetButton = document.getElementById("resetDrainageMap");
  const searchResult = document.getElementById("drainageSearchResult");

  if (!mapElement || !statusElement) {
    console.error("Drainage map HTML elements were not found.");
    return;
  }

  if (typeof L === "undefined") {
    statusElement.textContent =
      "Map library failed to load. Check your internet connection and refresh.";
    return;
  }

  // Create the map.
  const map = L.map("drainageMap", {
    preferCanvas: true
  }).setView([13.0827, 80.2707], 11);

  // Add OpenStreetMap background.
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  let drainageLayer = null;
  let originalBounds = null;
  let originalFeatureCount = 0;

  // Safely display dataset text.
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

  // Find a property without depending on capitalization.
  function getProperty(properties, name) {
    const key = Object.keys(properties || {}).find(
      function (item) {
        return item.toLowerCase() === name.toLowerCase();
      }
    );

    return key ? properties[key] : null;
  }

  function displayValue(value, suffix = "") {
    if (value === null || value === undefined || value === "") {
      return "Not available";
    }

    return safeText(value) + suffix;
  }

  // Get the normal colour of a drainage line.
  function lineStyle(feature) {
    const properties = feature.properties || {};

    const status = String(
      getProperty(properties, "status") || ""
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

  // Create drainage information popup.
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

    let lengthText = "Not available";

    if (lengthKm !== null && lengthKm !== undefined && lengthKm !== "") {
      lengthText = displayValue(lengthKm, " km");
    } else if (length !== null && length !== undefined && length !== "") {
      lengthText = displayValue(length, " m");
    }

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

  // Restore every drainage line to its original colour and style.
  function restoreAllLines() {
    if (!drainageLayer) return;

    drainageLayer.eachLayer(function (layer) {
      drainageLayer.resetStyle(layer);
    });
  }

  // Clear search and return to the full drainage network.
  function clearDrainageSearch() {
    if (searchInput) {
      searchInput.value = "";
    }

    if (searchResult) {
      searchResult.textContent = "Search cleared. Showing all drainage lines.";
    }

    restoreAllLines();

    if (originalBounds && originalBounds.isValid()) {
      map.fitBounds(originalBounds, {
        padding: [20, 20],
        maxZoom: 14
      });
    }
  }

  // Search by zone or ward.
  function searchDrainage() {
    if (!searchInput || !drainageLayer) return;

    const query = searchInput.value.trim().toLowerCase();

    if (!query) {
      if (searchResult) {
        searchResult.textContent = "Please enter a zone or ward number.";
      }
      return;
    }

    // Accept inputs such as "zone 5", "ward 12", or simply "5".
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
        zone === searchValue ||
        zone === "zone " + searchValue;

      const matchesWard =
        ward === searchValue ||
        ward === "ward " + searchValue;

      const matches =
        searchType === "zone" ? matchesZone :
        searchType === "ward" ? matchesWard :
        (matchesZone || matchesWard);

      if (matches) {
        matchingLayers.push(layer);

        if (layer.getBounds && layer.getBounds().isValid()) {
          matchingBounds.extend(layer.getBounds());
        }
      }
    });

    // No matching records.
    if (matchingLayers.length === 0) {
      restoreAllLines();

      if (searchResult) {
        searchResult.textContent =
          "No drainage records found for " + query +
          ". Check the zone or ward number.";
      }
      return;
    }

    // Dim all lines before highlighting the matches.
    drainageLayer.eachLayer(function (layer) {
      layer.setStyle({
        color: "#cbd2dc",
        weight: 1,
        opacity: 0.2
      });
    });

    // Highlight matching drainage lines.
    matchingLayers.forEach(function (layer) {
      layer.setStyle({
        color: "#ff8c00",
        weight: 5,
        opacity: 1
      });

      if (layer.bringToFront) {
        layer.bringToFront();
      }
    });

    // Zoom to the matching lines.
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

  try {
    statusElement.textContent = "Loading Chennai drainage records...";

    const response = await fetch(
      "data/chennai_drains_complete.geojson"
    );

    if (!response.ok) {
      throw new Error(
        "Could not load GeoJSON. HTTP status: " + response.status
      );
    }

    const data = await response.json();

    if (
      data.type !== "FeatureCollection" ||
      !Array.isArray(data.features)
    ) {
      throw new Error("The file is not a valid GeoJSON FeatureCollection.");
    }

    const validFeatures = data.features.filter(function (feature) {
      const geometry = feature && feature.geometry;

      return (
        geometry &&
        (
          geometry.type === "LineString" ||
          geometry.type === "MultiLineString"
        )
      );
    });

    if (validFeatures.length === 0) {
      throw new Error("No valid drainage lines were found.");
    }

    // Share drainage data with the other project features.
    window.FloodWatchDrainageFeatures = validFeatures;

    originalFeatureCount = validFeatures.length;

    // Draw the drainage network.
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
            layer.setStyle({
              weight: 4,
              opacity: 1
            });
          });

          layer.on("mouseout", function () {
            drainageLayer.resetStyle(layer);
          });
        }
      }
    );

    drainageLayer.addTo(map);

    originalBounds = drainageLayer.getBounds();

    if (originalBounds.isValid()) {
      map.fitBounds(originalBounds, {
        padding: [20, 20],
        maxZoom: 14
      });
    }

    statusElement.textContent =
      "Successfully loaded " +
      originalFeatureCount.toLocaleString() +
      " drainage lines. Click any line to inspect its available details.";

    // Attach search button.
    if (searchButton) {
      searchButton.addEventListener("click", searchDrainage);
    }

    // Attach clear search button.
    if (clearButton) {
      clearButton.addEventListener("click", clearDrainageSearch);
    }

    // Reset Map also clears the search.
    if (resetButton) {
      resetButton.addEventListener("click", clearDrainageSearch);
    }

    // Press Enter to search.
    if (searchInput) {
      searchInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          searchDrainage();
        }
      });
    }

    requestAnimationFrame(function () {
      map.invalidateSize();
    });

    console.log(
      "FloodWatch drainage map loaded:",
      originalFeatureCount,
      "features."
    );

  } catch (error) {
    console.error("FloodWatch drainage map error:", error);

    statusElement.textContent =
      "The drainage map could not load: " +
      error.message +
      " Check the data folder and run the website through a local server.";
  }
});
