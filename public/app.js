const ui = {
  searchForm: document.getElementById("searchForm"),
  searchInput: document.getElementById("searchInput"),
  liveBtn: document.getElementById("liveBtn"),
  locationStatus: document.getElementById("locationStatus"),
  updatedAt: document.getElementById("updatedAt"),
  errorBox: document.getElementById("errorBox"),
  weatherSymbol: document.getElementById("weatherSymbol"),
  temperature: document.getElementById("temperature"),
  condition: document.getElementById("condition"),
  locationName: document.getElementById("locationName"),
  locationMeta: document.getElementById("locationMeta"),
  feelsLike: document.getElementById("feelsLike"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
  precip: document.getElementById("precip")
};

const state = {
  watchId: null,
  lastCoords: null,
  manualMode: false
};

function showError(message) {
  ui.errorBox.textContent = message;
  ui.errorBox.classList.remove("hidden");
}

function clearError() {
  ui.errorBox.classList.add("hidden");
  ui.errorBox.textContent = "";
}

function weatherSymbolFor(description) {
  const text = (description || "").toLowerCase();
  if (text.includes("thunder")) return "\u26C8";
  if (text.includes("rain") || text.includes("drizzle")) return "\u{1F327}";
  if (text.includes("snow") || text.includes("sleet") || text.includes("blizzard")) return "\u2744";
  if (text.includes("fog") || text.includes("mist") || text.includes("haze")) return "\u{1F32B}";
  if (text.includes("cloud")) return "\u2601";
  if (text.includes("clear") || text.includes("sunny")) return "\u2600";
  if (text.includes("wind")) return "\u{1F32C}";
  return "\u{1F324}";
}

async function fetchCurrentWeather(query) {
  const res = await fetch(`/api/current?query=${encodeURIComponent(query)}&units=m`);
  const json = await res.json();
  if (!res.ok || !json.ok) {
    const msg = json?.error?.info || json?.error?.message || "Unable to fetch current weather.";
    throw new Error(msg);
  }
  return json.data;
}

function renderCurrent(data, locationMetaText) {
  const location = data.location || {};
  const current = data.current || {};
  const desc = current.weather_descriptions?.[0] || "Unknown";

  ui.weatherSymbol.textContent = weatherSymbolFor(desc);
  ui.temperature.textContent = `${current.temperature ?? "--"}\u00B0C`;
  ui.condition.textContent = desc;
  ui.locationName.textContent = `${location.name || "Unknown"}, ${location.country || ""}`.trim();
  ui.locationMeta.textContent = `${locationMetaText} | ${location.localtime || "--"}`;
  ui.feelsLike.textContent = `${current.feelslike ?? "--"}\u00B0C`;
  ui.humidity.textContent = `${current.humidity ?? "--"}%`;
  ui.wind.textContent = `${current.wind_speed ?? "--"} km/h`;
  ui.precip.textContent = `${current.precip ?? "--"} mm`;
  ui.updatedAt.textContent = `Updated: ${new Date().toLocaleTimeString()}`;
}

async function loadByCoords(lat, lon) {
  const query = `${lat},${lon}`;
  const data = await fetchCurrentWeather(query);
  renderCurrent(data, `Lat ${lat.toFixed(4)}, Lon ${lon.toFixed(4)}`);
}

async function loadBySearch(text) {
  const value = (text || "").trim();
  if (!value) return;
  const data = await fetchCurrentWeather(value);
  renderCurrent(data, `Search: ${value}`);
}

function hasMovedEnough(lat, lon) {
  if (!state.lastCoords) return true;
  const dLat = Math.abs(lat - state.lastCoords.lat);
  const dLon = Math.abs(lon - state.lastCoords.lon);
  return dLat > 0.002 || dLon > 0.002;
}

async function handlePosition(position) {
  if (state.manualMode) return;
  const lat = position.coords.latitude;
  const lon = position.coords.longitude;
  if (!hasMovedEnough(lat, lon)) return;
  state.lastCoords = { lat, lon };

  ui.locationStatus.textContent = "Location: Live";
  clearError();
  try {
    await loadByCoords(lat, lon);
  } catch (error) {
    showError(error.message);
  }
}

function handleLocationError() {
  if (state.manualMode) return;
  ui.locationStatus.textContent = "Location: Blocked";
  showError("Location access blocked. Use search to check another location.");
}

function startLiveLocation() {
  if (!("geolocation" in navigator)) {
    ui.locationStatus.textContent = "Location: Unsupported";
    showError("This browser does not support location access.");
    return;
  }

  state.manualMode = false;
  state.lastCoords = null;
  ui.locationStatus.textContent = "Location: Requesting...";

  if (state.watchId !== null) navigator.geolocation.clearWatch(state.watchId);
  state.watchId = navigator.geolocation.watchPosition(handlePosition, handleLocationError, {
    enableHighAccuracy: true,
    timeout: 12000,
    maximumAge: 60000
  });

  // Force an immediate refresh instead of waiting for the watch callback cycle.
  navigator.geolocation.getCurrentPosition(handlePosition, handleLocationError, {
    enableHighAccuracy: true,
    timeout: 12000,
    maximumAge: 0
  });
}

ui.searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const value = ui.searchInput.value.trim();
  if (!value) return;
  state.manualMode = true;
  ui.locationStatus.textContent = "Location: Manual Search";
  clearError();
  try {
    await loadBySearch(value);
  } catch (error) {
    showError(error.message);
  }
});

ui.liveBtn.addEventListener("click", () => {
  startLiveLocation();
});

startLiveLocation();
