document.addEventListener("DOMContentLoaded", function () {

  // Accessible light/dark theme switch. Defaults to the designed light theme.
  const themeToggle = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("floodwatch-theme");
  if (savedTheme === "dark") document.documentElement.dataset.theme = "dark";
  if (themeToggle) {
    const syncThemeButton = () => {
      const dark = document.documentElement.dataset.theme === "dark";
      themeToggle.setAttribute("aria-pressed", String(dark));
      themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      const label = themeToggle.querySelector(".theme-toggle-label");
      if (label) label.textContent = dark ? "Light mode" : "Dark mode";
    };
    syncThemeButton();
    themeToggle.addEventListener("click", () => {
      const dark = document.documentElement.dataset.theme !== "dark";
      if (dark) document.documentElement.dataset.theme = "dark";
      else delete document.documentElement.dataset.theme;
      localStorage.setItem("floodwatch-theme", dark ? "dark" : "light");
      syncThemeButton();
    });
  }

  // ==========================================
  // FloodWatch Chennai — Complete script.js
  // ==========================================

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const years = [2017, 2018, 2019, 2020, 2021];

  // Monthly rainfall data (mm), using your supplied dataset
  const rainfallData = {
    2017: [3.412927, 0, 0, 0, 14.09181, 68.55056, 110.6493, 322.0586, 121.9962, 330.933, 538.1987, 61.70057],
    2018: [0.541746, 0, 2.730167, 0, 0, 27.99996, 49.58506, 136.171, 26.48911, 171.8234, 167.701, 23.98898],
    2019: [0, 1.052644, 0, 0.829021, 0, 18.96196, 108.3682, 170.4843, 207.4862, 369.6425, 97.74127, 208.6719],
    2020: [44.87891, 0.210529, 0, 16.30894, 0, 24.15142, 87.04974, 75.43734, 162.2499, 253.0013, 438.801, 208.7601],
    2021: [122.1928, 7.437156, 0, 19.37691, 11.4843, 43.40905, 260.4402, 185.4993, 93.65756, 228.6255, 1061.642, 123.6062]
  };

  const annualTotals = {
    2017: 1571.592,
    2018: 607.0303,
    2019: 1183.238,
    2020: 1310.849,
    2021: 2157.371
  };

  // ==========================================
  // Page elements
  // ==========================================

  const yearSelect = document.getElementById("yearSelect");
  const monthSelect = document.getElementById("monthSelect");
  const lookupButton = document.getElementById("lookupButton");
  const lookupResult = document.getElementById("lookupResult");
  const notice = document.getElementById("notice");

  const monthlyCanvas = document.getElementById("rainfallChart");
  const annualCanvas = document.getElementById("annualRainfallChart");

  let monthlyChart = null;
  let annualChart = null;

  // ==========================================
  // Check Chart.js
  // ==========================================

  if (typeof Chart === "undefined") {
    console.error("Chart.js did not load. Check index.html.");

    if (notice) {
      notice.textContent =
        "Graphs could not load. Please check your internet connection.";
    }

    return;
  }

  // ==========================================
  // Statistics cards
  // ==========================================

  function updateStatistics(year) {
    const data = rainfallData[year];
    if (!data) return;

    const wettestValue = Math.max(...data);
    const wettestIndex = data.indexOf(wettestValue);

    const selectedYearStat = document.getElementById("selectedYearStat");
    const annualTotalStat = document.getElementById("annualTotalStat");
    const wettestMonthStat = document.getElementById("wettestMonthStat");
    const wettestMonthValue = document.getElementById("wettestMonthValue");
    const averageRainfallStat = document.getElementById("averageRainfallStat");

    if (selectedYearStat) {
      selectedYearStat.textContent = year;
    }

    if (annualTotalStat) {
      annualTotalStat.textContent =
        annualTotals[year].toLocaleString("en-IN", {
          maximumFractionDigits: 1
        }) + " mm";
    }

    if (wettestMonthStat) {
      wettestMonthStat.textContent = months[wettestIndex];
    }

    if (wettestMonthValue) {
      wettestMonthValue.textContent =
        wettestValue.toLocaleString("en-IN", {
          maximumFractionDigits: 1
        }) + " mm";
    }

    if (averageRainfallStat) {
      averageRainfallStat.textContent =
        (annualTotals[year] / 12).toLocaleString("en-IN", {
          maximumFractionDigits: 1
        }) + " mm";
    }
  }

  // ==========================================
  // Monthly rainfall graph
  // ==========================================

  function drawMonthlyChart(year) {
    if (!monthlyCanvas) {
      console.error('Could not find canvas: rainfallChart');
      return;
    }

    const data = rainfallData[year];
    if (!data) return;

    if (monthlyChart) {
      monthlyChart.destroy();
    }

    monthlyChart = new Chart(monthlyCanvas, {
      type: "bar",
      data: {
        labels: months,
        datasets: [{
          label: "Monthly Rainfall (mm)",
          data: data,
          backgroundColor: "#2f7771",
          borderColor: "#2f7771",
          borderWidth: 1,
          borderRadius: 4,
          maxBarThickness: 28
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 2.2,
        animation: { duration: 300 },
        color: "#53645f",
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (context) {
                return "Rainfall: " +
                  Number(context.raw).toLocaleString("en-IN", {
                    maximumFractionDigits: 2
                  }) + " mm";
              }
            }
          }
        },
        scales: {
          x: {
            ticks: {
              maxRotation: 45,
              minRotation: 0,
              autoSkip: true,
              maxTicksLimit: 12,
              font: { size: 10 }
            },
            grid: { display: false }
          },
          y: {
            beginAtZero: true,
            ticks: {
              maxTicksLimit: 5,
              font: { size: 10 }
            },
            title: {
              display: true,
              text: "Rainfall (mm)"
            }
          }
        }
      }
    });

    updateStatistics(year);
  }

  // ==========================================
  // Annual rainfall comparison graph
  // ==========================================

  function drawAnnualChart() {
    if (!annualCanvas) {
      console.error('Could not find canvas: annualRainfallChart');
      return;
    }

    if (annualChart) {
      annualChart.destroy();
    }

    annualChart = new Chart(annualCanvas, {
      type: "bar",
      data: {
        labels: years.map(String),
        datasets: [{
          label: "Annual Rainfall (mm)",
          data: years.map(function (year) {
            return annualTotals[year];
          }),
          backgroundColor: ["#9bb7ae", "#7e9e94", "#648b80", "#47786f", "#244f49"],
          borderRadius: 4,
          maxBarThickness: 48
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 2.6,
        animation: { duration: 300 },
        color: "#53645f",
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (context) {
                return "Annual rainfall: " +
                  Number(context.raw).toLocaleString("en-IN", {
                    maximumFractionDigits: 1
                  }) + " mm";
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { size: 10 } }
          },
          y: {
            beginAtZero: true,
            ticks: {
              maxTicksLimit: 5,
              font: { size: 10 }
            },
            title: {
              display: true,
              text: "Rainfall (mm)"
            }
          }
        }
      }
    });
  }

  // ==========================================
  // Monthly rainfall lookup
  // ==========================================

  function lookupRainfall() {
    if (!yearSelect || !monthSelect || !lookupResult) return;

    const year = Number(yearSelect.value);
    const monthIndex = Number(monthSelect.value);

    if (
      !rainfallData[year] ||
      !Number.isInteger(monthIndex) ||
      monthIndex < 0 ||
      monthIndex > 11
    ) {
      lookupResult.textContent = "Please select a valid year and month.";
      return;
    }

    const value = rainfallData[year][monthIndex];

    lookupResult.textContent =
      months[monthIndex] + " " + year + ": " +
      value.toLocaleString("en-IN", {
        maximumFractionDigits: 2
      }) + " mm of rainfall.";
  }

  // ==========================================
  // Dashboard card messages
  // ==========================================

  const cardMessages = {
    "Flood Map":
      "Flood Map: This project focuses on flood awareness in Chennai. An interactive map of flood-prone locations can be added as a future feature.",

    "Rainfall Data":
      "Rainfall Data: Explore monthly rainfall from 2017–2021 using the year selector. Compare rainfall patterns across months and years using the graphs below.",

    "Rainfall History":
      "Rainfall History: Use the monthly rainfall graph to explore historical rainfall patterns. Select a year to see how rainfall changed through the months.",

    "Risk Analysis":
      "Risk Analysis: Rainfall history can help identify unusually wet periods. A complete flood-risk assessment would also need information such as elevation, drainage, and flood records.",

    "Flood Alerts":
      "Flood Alerts: This demonstration does not provide live alerts. Check official weather forecasts and local government announcements for current warnings.",

    "Safety Tips":
      "Safety Tips: Follow official warnings, avoid walking or driving through floodwater, keep emergency contacts accessible, and move to safer ground when instructed."
  };

  function showDashboardMessage(button) {
    const card = button.closest(".info-card");
    const heading = card ? card.querySelector("h3") : null;

    const topic = (button.getAttribute("data-message") || "").trim();
    const title = heading ? heading.textContent.trim() : "";

    const noticeElement = document.getElementById("notice");
    if (!noticeElement) {
      console.error('Could not find the element with id="notice".');
      return;
    }

    // Try the button's data-message first, then its card heading.
    const message =
      cardMessages[topic] ||
      cardMessages[title] ||
      cardMessages[topic.toLowerCase()] ||
      "Information for " + (title || topic || "this section") +
      " is being developed. Please explore the rainfall graphs and statistics below.";

    noticeElement.textContent = message;
    noticeElement.style.display = "block";
  }

  document.querySelectorAll(".card-button").forEach(function (button) {
    button.addEventListener("click", function () {
      showDashboardMessage(button);
    });
  });

  // ==========================================
  // Year selector
  // ==========================================

  if (yearSelect) {
    yearSelect.addEventListener("change", function () {
      const year = Number(yearSelect.value);

      if (rainfallData[year]) {
        drawMonthlyChart(year);
        updateStatistics(year);
      }

      if (lookupResult) {
        lookupResult.textContent = "";
      }
    });
  }

  // ==========================================
  // Lookup button
  // ==========================================

  if (lookupButton) {
    lookupButton.addEventListener("click", lookupRainfall);
  }

  // ==========================================
  // Initial page setup
  // ==========================================

  const selectedYear = yearSelect
    ? Number(yearSelect.value)
    : 2021;

  const initialYear = rainfallData[selectedYear]
    ? selectedYear
    : 2021;

  drawMonthlyChart(initialYear);
  drawAnnualChart();

  // Replace the bundled reference values when published database records load.
  window.addEventListener("floodwatch:rainfall-updated", function (event) {
    const records = Array.isArray(event.detail) ? event.detail : [];
    records.forEach(function (record) {
      const year = Number(record.year);
      const monthIndex = Number(record.month) - 1;
      const value = Number(record.rainfall_mm);
      if (!Number.isInteger(year) || monthIndex < 0 || monthIndex > 11 || !Number.isFinite(value)) return;
      if (!rainfallData[year]) rainfallData[year] = Array(12).fill(0);
      rainfallData[year][monthIndex] = value;
      if (!years.includes(year)) years.push(year);
    });
    years.sort((a, b) => a - b);
    Object.keys(rainfallData).forEach(function (yearKey) {
      annualTotals[yearKey] = rainfallData[yearKey].reduce((sum, value) => sum + Number(value || 0), 0);
    });
    if (yearSelect) {
      const existing = new Set(Array.from(yearSelect.options).map(option => Number(option.value)));
      years.forEach(function (year) {
        if (!existing.has(year)) {
          const option = document.createElement("option");
          option.value = String(year);
          option.textContent = String(year);
          yearSelect.appendChild(option);
        }
      });
    }
    const currentYear = yearSelect ? Number(yearSelect.value) : initialYear;
    if (rainfallData[currentYear]) drawMonthlyChart(currentYear);
    drawAnnualChart();
    if (lookupResult) lookupResult.textContent = "Published rainfall records loaded from FloodWatch database.";
  });

  console.log("FloodWatch Chennai loaded successfully.");
});

/* FloodWatch Chennai - Elevation Lookup */

document.addEventListener("DOMContentLoaded", function () {
  const locationSelect = document.getElementById("elevationLocation");
  const lookupButton = document.getElementById("elevationLookupButton");
  const resultBox = document.getElementById("elevationResult");

  // Stop safely if the elevation section is not on the page.
  if (!locationSelect || !lookupButton || !resultBox) {
    return;
  }

  lookupButton.addEventListener("click", async function () {
    const selectedLocation = locationSelect.value.split(",");
    const latitude = selectedLocation[0];
    const longitude = selectedLocation[1];

    const locationName =
      locationSelect.options[locationSelect.selectedIndex].text;

    resultBox.textContent = "Fetching elevation data...";
    lookupButton.disabled = true;

    try {
      const apiUrl =
        "https://api.open-meteo.com/v1/elevation" +
        "?latitude=" + encodeURIComponent(latitude) +
        "&longitude=" + encodeURIComponent(longitude);

      const response = await fetch(apiUrl);

      if (!response.ok) {
        throw new Error("The elevation service returned an error.");
      }

      const data = await response.json();

      if (
        !Array.isArray(data.elevation) ||
        data.elevation.length === 0 ||
        data.elevation[0] === null ||
        !Number.isFinite(Number(data.elevation[0]))
      ) {
        throw new Error("No valid elevation value was returned.");
      }

      const elevation = Number(data.elevation[0]);

      resultBox.replaceChildren();

      const heading = document.createElement("h3");
      heading.textContent = locationName;

      const value = document.createElement("p");
      value.textContent =
        "Estimated elevation: " + elevation.toFixed(1) + " metres";

      const coordinates = document.createElement("p");
      coordinates.textContent =
        "Reference coordinates: " +
        Number(latitude).toFixed(4) + ", " +
        Number(longitude).toFixed(4);

      const source = document.createElement("p");
      source.textContent =
        "Source: Open-Meteo Elevation API (Copernicus DEM GLO-90).";

      resultBox.append(heading, value, coordinates, source);

    } catch (error) {
      resultBox.textContent =
        "Could not load elevation data. Check your internet connection " +
        "and try again. Details: " + error.message;
    } finally {
      lookupButton.disabled = false;
    }
  });
});

/* FloodWatch Chennai - Preliminary Risk Index */

document.addEventListener("DOMContentLoaded", function () {
  const locationSelect = document.getElementById("elevationLocation");
  const calculateButton = document.getElementById("calculateRiskButton");
  const riskResult = document.getElementById("riskResult");

  if (!locationSelect || !calculateButton || !riskResult) {
    return;
  }

  // Annual rainfall totals already used in this project (mm).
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

  calculateButton.addEventListener("click", async function () {
    const coordinates = locationSelect.value.split(",");
    const latitude = coordinates[0];
    const longitude = coordinates[1];

    const locationName =
      locationSelect.options[locationSelect.selectedIndex].text;

    const yearSelect = document.getElementById("yearSelect");
    const selectedYear = yearSelect ? yearSelect.value : "2021";

    riskResult.textContent = "Calculating the preliminary index...";
    calculateButton.disabled = true;

    try {
      const url =
        "https://api.open-meteo.com/v1/elevation" +
        "?latitude=" + encodeURIComponent(latitude) +
        "&longitude=" + encodeURIComponent(longitude);

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Elevation data could not be retrieved.");
      }

      const data = await response.json();
      const elevation = Number(data.elevation?.[0]);

      if (!Number.isFinite(elevation)) {
        throw new Error("The elevation value is invalid.");
      }

      const year = annualRainfall[selectedYear]
        ? selectedYear
        : "2021";

      // Historical annual rainfall indicator, normalised to 0-100.
      const rainfallScore =
        (annualRainfall[year] / maximumRainfall) * 100;

      // Provisional demonstration bands, not validated local thresholds.
      let elevationScore;

      if (elevation <= 5) {
        elevationScore = 100;
      } else if (elevation <= 10) {
        elevationScore = 75;
      } else if (elevation <= 20) {
        elevationScore = 50;
      } else if (elevation <= 40) {
        elevationScore = 25;
      } else {
        elevationScore = 10;
      }

      const riskIndex = Math.round(
        0.60 * rainfallScore + 0.40 * elevationScore
      );

      let category;

      if (riskIndex < 35) {
        category = "Lower prototype index";
      } else if (riskIndex < 65) {
        category = "Moderate prototype index";
      } else {
        category = "Higher prototype index";
      }

      riskResult.replaceChildren();

      const heading = document.createElement("h4");
      heading.textContent = locationName;

      const score = document.createElement("p");
      score.textContent = "Preliminary index: " + riskIndex + " / 100";

      const categoryText = document.createElement("p");
      categoryText.textContent = "Prototype category: " + category;

      const elevationText = document.createElement("p");
      elevationText.textContent =
        "Estimated elevation: " + elevation.toFixed(1) + " metres";

      const rainfallText = document.createElement("p");
      rainfallText.textContent =
        "Historical annual rainfall indicator (" + year + "): " +
        rainfallScore.toFixed(1) + " / 100";

      const elevationScoreText = document.createElement("p");
      elevationScoreText.textContent =
        "Provisional elevation indicator: " +
        elevationScore + " / 100";

      const limitation = document.createElement("p");
      limitation.textContent =
        "Important: This prototype uses Chennai-wide annual rainfall " +
        "figures and unvalidated elevation bands. It does not include " +
        "local flood records or drainage data and must not be treated " +
        "as a prediction or probability of flooding.";

      riskResult.append(
        heading,
        score,
        categoryText,
        elevationText,
        rainfallText,
        elevationScoreText,
        limitation
      );

    } catch (error) {
      riskResult.textContent =
        "Could not calculate the index. Check your internet connection " +
        "and try again. Details: " + error.message;
    } finally {
      calculateButton.disabled = false;
    }
  });
});

/* ==========================================
   FloodWatch Chennai - Compare Locations
   ========================================== */

document.addEventListener("DOMContentLoaded", function () {
  const locationA = document.getElementById("compareLocationA");
  const locationB = document.getElementById("compareLocationB");
  const compareButton = document.getElementById("compareLocationsButton");
  const resultsBox = document.getElementById("comparisonResults");
  const messageBox = document.getElementById("compareMessage");

  if (!locationA || !locationB || !compareButton || !resultsBox) {
    console.warn("Compare Locations section or its controls were not found.");
    return;
  }

  const locations = {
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

  // Populate both dropdowns.
  Object.keys(locations).forEach(function (name) {
    [locationA, locationB].forEach(function (select) {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      select.appendChild(option);
    });
  });

  // Select two different starting locations.
  locationA.value = "Velachery";
  locationB.value = "Adyar";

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

  let comparisonChart = null;

  // Convert coordinates to approximate local metre coordinates.
  function toLocalXY(latitude, longitude, referenceLatitude) {
    const earthRadius = 6371000;

    return {
      x: earthRadius *
        longitude * Math.PI / 180 *
        Math.cos(referenceLatitude * Math.PI / 180),
      y: earthRadius * latitude * Math.PI / 180
    };
  }

  // Calculate the shortest distance from a point to a line segment.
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

    const closestX = start.x + t * dx;
    const closestY = start.y + t * dy;

    return Math.hypot(
      point.x - closestX,
      point.y - closestY
    );
  }

  // Find the closest distance to a drainage feature.
  function distanceToFeature(latitude, longitude, feature) {
    if (!feature.geometry) return Infinity;

    const referenceLatitude = latitude;

    const point = toLocalXY(
      latitude,
      longitude,
      referenceLatitude
    );

    const geometry = feature.geometry;
    let lines = [];

    if (geometry.type === "LineString") {
      lines = [geometry.coordinates];
    } else if (geometry.type === "MultiLineString") {
      lines = geometry.coordinates;
    } else {
      return Infinity;
    }

    let minimumDistance = Infinity;

    lines.forEach(function (line) {
      if (!Array.isArray(line) || line.length < 2) return;

      for (let i = 0; i < line.length - 1; i++) {
        const first = line[i];
        const second = line[i + 1];

        const start = toLocalXY(
          first[1], first[0], referenceLatitude
        );

        const end = toLocalXY(
          second[1], second[0], referenceLatitude
        );

        const distance = pointToSegmentDistance(
          point, start, end
        );

        if (distance < minimumDistance) {
          minimumDistance = distance;
        }

        if (minimumDistance === 0) return;
      }
    });

    return minimumDistance;
  }

  function drainageConditionScore(properties) {
    const keys = Object.keys(properties || {});

    const statusKey = keys.find(function (key) {
      return /status|condition|drainage.*state/i.test(key);
    });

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

  // Calculate drainage information using the loaded map dataset.
  function analyseDrainage(latitude, longitude) {
    const features = window.FloodWatchDrainageFeatures;

    if (!Array.isArray(features)) {
      return {
        score: 50,
        count: 0,
        available: false
      };
    }

    const nearby = [];

    features.forEach(function (feature) {
      const distance = distanceToFeature(
        latitude,
        longitude,
        feature
      );

      if (distance <= 500) {
        nearby.push({
          score: drainageConditionScore(
            feature.properties || {}
          )
        });
      }
    });

    if (nearby.length === 0) {
      return {
        score: 50,
        count: 0,
        available: true
      };
    }

    const averageScore = nearby.reduce(
      function (total, item) {
        return total + item.score;
      },
      0
    ) / nearby.length;

    return {
      score: averageScore,
      count: nearby.length,
      available: true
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

  function calculateElevationScore(elevation) {
    if (elevation <= 5) return 100;
    if (elevation <= 10) return 75;
    if (elevation <= 20) return 50;
    if (elevation <= 40) return 25;
    return 10;
  }

  async function analyseLocation(name, year) {
    const coordinates = locations[name];

    if (!coordinates) {
      throw new Error("Location coordinates are unavailable.");
    }

    const latitude = coordinates[0];
    const longitude = coordinates[1];

    const elevation = await getElevation(
      latitude,
      longitude
    );

    const rainfallScore =
      (annualRainfall[year] / maximumRainfall) * 100;

    const elevationScore =
      calculateElevationScore(elevation);

    const drainage = analyseDrainage(
      latitude,
      longitude
    );

    const index = Math.round(
      0.45 * rainfallScore +
      0.25 * elevationScore +
      0.30 * drainage.score
    );

    let category;

    if (index < 35) {
      category = "Lower prototype index";
    } else if (index < 65) {
      category = "Moderate prototype index";
    } else {
      category = "Higher prototype index";
    }

    return {
      name: name,
      elevation: elevation,
      rainfallScore: rainfallScore,
      elevationScore: elevationScore,
      drainageScore: drainage.score,
      drainageCount: drainage.count,
      drainageAvailable: drainage.available,
      index: index,
      category: category
    };
  }

  function displayResults(first, second, year) {
    resultsBox.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Location Comparison";
    resultsBox.appendChild(heading);

    const description = document.createElement("p");
    description.textContent =
      "Comparison using the historical rainfall data for " +
      year + " and estimated elevation.";
    resultsBox.appendChild(description);

    const grid = document.createElement("div");
    grid.className = "comparison-cards";

    [first, second].forEach(function (item) {
      const card = document.createElement("div");
      card.className = "comparison-card";

      const name = document.createElement("h3");
      name.textContent = item.name;

      const score = document.createElement("h2");
      score.textContent = item.index + " / 100";

      const category = document.createElement("p");
      category.textContent = item.category;

      const elevation = document.createElement("p");
      elevation.textContent =
        "Estimated elevation: " +
        item.elevation.toFixed(1) + " metres";

      const rainfall = document.createElement("p");
      rainfall.textContent =
        "Rainfall indicator: " +
        item.rainfallScore.toFixed(1) + " / 100";

      const elevationIndicator = document.createElement("p");
      elevationIndicator.textContent =
        "Elevation indicator: " +
        item.elevationScore + " / 100";

      const drainage = document.createElement("p");
      drainage.textContent = item.drainageAvailable
        ? "Drainage features within 500 m: " +
          item.drainageCount +
          " (condition indicator: " +
          item.drainageScore.toFixed(1) + " / 100)"
        : "Drainage dataset is not available.";

      card.append(
        name,
        score,
        category,
        elevation,
        rainfall,
        elevationIndicator,
        drainage
      );

      grid.appendChild(card);
    });

    resultsBox.appendChild(grid);

    const comparison = document.createElement("p");

    if (first.index < second.index) {
      comparison.textContent =
        first.name + " has the lower preliminary index.";
    } else if (second.index < first.index) {
      comparison.textContent =
        second.name + " has the lower preliminary index.";
    } else {
      comparison.textContent =
        "Both locations have the same preliminary index.";
    }

    resultsBox.appendChild(comparison);

    const note = document.createElement("p");
    note.textContent =
      "Limitations: This is an educational prototype index, not a " +
      "flood probability or prediction. Rainfall is Chennai-wide, " +
      "elevation bands are provisional, and mapped drainage presence " +
      "does not establish drainage capacity. Areas with no nearby " +
      "drainage records receive a neutral drainage indicator.";

    resultsBox.appendChild(note);

    // Create a chart area.
    const chartHeading = document.createElement("h3");
    chartHeading.textContent = "Risk Indicator Comparison";

    const canvas = document.createElement("canvas");
    canvas.style.width = "100%";
    canvas.style.maxHeight = "320px";

    resultsBox.append(chartHeading, canvas);

    if (typeof Chart !== "undefined") {
      if (comparisonChart) {
        comparisonChart.destroy();
      }

      comparisonChart = new Chart(canvas, {
        type: "bar",
        data: {
          labels: [first.name, second.name],
          datasets: [{
            label: "Preliminary Index",
            data: [first.index, second.index],
            backgroundColor: ["#1769aa", "#17aaa3"],
            borderRadius: 5
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: {
              beginAtZero: true,
              max: 100,
              title: {
                display: true,
                text: "Index (0–100)"
              }
            }
          },
          plugins: {
            legend: {
              display: false
            }
          }
        }
      });
    }
  }

  compareButton.addEventListener("click", async function () {
    const nameA = locationA.value;
    const nameB = locationB.value;

    if (!nameA || !nameB) {
      if (messageBox) {
        messageBox.textContent =
          "Please select both locations.";
      }
      return;
    }

    if (nameA === nameB) {
      if (messageBox) {
        messageBox.textContent =
          "Please select two different locations.";
      }
      return;
    }

    const yearSelect = document.getElementById("yearSelect");
    const selectedYear = yearSelect
      ? Number(yearSelect.value)
      : 2021;

    const year = annualRainfall[selectedYear]
      ? selectedYear
      : 2021;

    compareButton.disabled = true;

    if (messageBox) {
      messageBox.textContent =
        "Comparing locations. Fetching elevation and drainage data...";
    }

    resultsBox.replaceChildren();

    try {
      const results = await Promise.all([
        analyseLocation(nameA, year),
        analyseLocation(nameB, year)
      ]);

      displayResults(results[0], results[1], year);

      if (messageBox) {
        messageBox.textContent =
          "Comparison completed successfully.";
      }

    } catch (error) {
      if (messageBox) {
        messageBox.textContent =
          "Comparison could not be completed: " +
          error.message;
      }

      console.error("FloodWatch comparison error:", error);

    } finally {
      compareButton.disabled = false;
    }
  });

  console.log("FloodWatch location comparison loaded.");
});