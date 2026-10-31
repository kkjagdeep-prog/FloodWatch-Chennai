document.addEventListener("DOMContentLoaded", function () {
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
          backgroundColor: "rgba(23, 105, 170, 0.8)",
          borderColor: "#1769aa",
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
          backgroundColor: [
            "#1769aa", "#17aaa3", "#5798d0", "#4aafba", "#102d50"
          ],
          borderRadius: 4,
          maxBarThickness: 48
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 2.6,
        animation: { duration: 300 },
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
