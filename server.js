require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const WEATHERSTACK_API_KEY = process.env.WEATHERSTACK_API_KEY || "da1ea98450282ec17d9dc96d98f15d91";
const WEATHERSTACK_BASE_URL = "http://api.weatherstack.com";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function buildWeatherstackUrl(endpoint, queryParams = {}) {
  const params = new URLSearchParams({
    access_key: WEATHERSTACK_API_KEY,
    ...queryParams
  });
  return `${WEATHERSTACK_BASE_URL}/${endpoint}?${params.toString()}`;
}

async function fetchWeatherstack(endpoint, queryParams, res) {
  try {
    const url = buildWeatherstackUrl(endpoint, queryParams);
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      return res.status(400).json({
        ok: false,
        source: "weatherstack",
        error: data.error
      });
    }

    return res.json({
      ok: true,
      endpoint,
      data
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: { message: "Failed to fetch Weatherstack data." },
      details: error.message
    });
  }
}

app.get("/api/current", async (req, res) => {
  const { query, units = "m", language } = req.query;
  if (!query) {
    return res.status(400).json({ ok: false, error: { message: "Missing query parameter." } });
  }
  const payload = { query, units };
  if (typeof language === "string" && /^[a-z]{2}$/i.test(language.trim())) {
    payload.language = language.trim().toLowerCase();
  }
  return fetchWeatherstack("current", payload, res);
});

app.get("/api/historical", async (req, res) => {
  const { query, historical_date, units = "m", language = "en" } = req.query;
  if (!query || !historical_date) {
    return res.status(400).json({
      ok: false,
      error: { message: "Missing query or historical_date parameter." }
    });
  }
  return fetchWeatherstack("historical", { query, historical_date, units, language }, res);
});

app.get("/api/forecast", async (req, res) => {
  const {
    query,
    forecast_days = "7",
    hourly = "0",
    units = "m",
    language = "en"
  } = req.query;
  if (!query) {
    return res.status(400).json({ ok: false, error: { message: "Missing query parameter." } });
  }
  return fetchWeatherstack("forecast", { query, forecast_days, hourly, units, language }, res);
});

app.get("/api/marine", async (req, res) => {
  const { query, units = "m", language = "en" } = req.query;
  if (!query) {
    return res.status(400).json({ ok: false, error: { message: "Missing query parameter." } });
  }
  return fetchWeatherstack("marine", { query, units, language }, res);
});

app.get("/api/locations", async (req, res) => {
  const { query, limit = "8" } = req.query;
  if (!query) {
    return res.status(400).json({ ok: false, error: { message: "Missing query parameter." } });
  }
  return fetchWeatherstack("autocomplete", { query, limit }, res);
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Weather app running on http://localhost:${PORT}`);
});
