
document.addEventListener("DOMContentLoaded", async function () {
  const mapElement = document.getElementById("drainageMap");
  const statusElement = document.getElementById("drainage-map-status");

  if (!mapElement || !statusElement) {
    console.error("Drainage map HTML elements were not found.");
    return;
  }

  // Check whether the Leaflet map library loaded.
  if (typeof L === "undefined") {
    statusElement.textContent =
      "Map library failed to load. Check your internet connection and refresh.";
    return;
  }

  // Create the map centered on Chennai.
  const map = L.map("drainageMap", {
    preferCanvas: true
  }).setView([13.0827, 80.2707], 11);

  // Add the OpenStreetMap background.
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  // Safely display text from the dataset.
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

  // Colour routes according to their reported condition.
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

  // Build the information popup for each drainage line.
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

  try {
    statusElement.textContent = "Loading Chennai drainage records...";

    // Load the downloaded GeoJSON file.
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
      throw new Error(
        "The downloaded file is not a valid GeoJSON FeatureCollection."
      );
    }

    // Keep only drainage features with supported line geometry.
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
      throw new Error(
        "No valid drainage lines were found in the GeoJSON file."
      );
    }

    // Draw the drainage network.
    const drainageLayer = L.geoJSON(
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

    // Zoom to the drainage network.
    const bounds = drainageLayer.getBounds();

    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        padding: [20, 20],
        maxZoom: 14
      });
    }

    statusElement.textContent =
      "Successfully loaded " +
      validFeatures.length.toLocaleString() +
      " drainage lines. Click any line to inspect its available details.";

    // Ensure the map renders at the correct size.
    requestAnimationFrame(function () {
      map.invalidateSize();
    });

  } catch (error) {
    console.error("FloodWatch drainage map error:", error);

    statusElement.textContent =
      "The drainage map could not load: " +
      error.message +
      " Check the data folder and run the website through a local server.";
  }
});
