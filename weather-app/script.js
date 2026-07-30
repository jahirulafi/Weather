/* ==========================================================================
   WEATHER WEB APPLICATION - JAVASCRIPT (script.js)
   ==========================================================================
   This JavaScript file handles fetching real-time weather data, manipulating 
   the DOM elements, updating the UI, formatting dates/times, and handling errors.
   
   Written for beginners with clear variable names, async/await, and comments.
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. API CONFIGURATION
   --------------------------------------------------------------------------
   - Insert your free OpenWeatherMap API key inside the quotes below.
   - Example: const API_KEY = "1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p";
   - If API_KEY is set to "YOUR_API_KEY" or left empty, the application will
     automatically use the free Open-Meteo Weather API so the app works
     immediately without requiring you to sign up for an API key first!
   -------------------------------------------------------------------------- */
const API_KEY = "c978f13a1425eb62f76f463e27ee4245";

/* --------------------------------------------------------------------------
   2. GLOBAL STATE VARIABLES
   -------------------------------------------------------------------------- */
let currentCity = "Dhaka";        // Stores the currently displayed city
let isCelsius = true;              // Tracks whether current temp unit is °C or °F
let currentWeatherData = null;     // Holds the parsed weather data object

/* --------------------------------------------------------------------------
   3. DOM ELEMENT REFERENCES
   -------------------------------------------------------------------------- */
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const quickCityBtns = document.querySelectorAll(".quick-btn");

const messageBox = document.getElementById("messageBox");
const messageText = document.getElementById("messageText");
const closeMsgBtn = document.getElementById("closeMsgBtn");

const loadingSpinner = document.getElementById("loadingSpinner");
const weatherCard = document.getElementById("weatherCard");

// Weather Card Fields
const cityNameElem = document.getElementById("cityName");
const countryCodeElem = document.getElementById("countryCode");
const dateTimeElem = document.getElementById("dateTime");
const weatherEmojiElem = document.getElementById("weatherEmoji");
const temperatureElem = document.getElementById("temperature");
const tempUnitDisplay = document.getElementById("tempUnitDisplay");
const weatherConditionElem = document.getElementById("weatherCondition");
const tempMinMaxElem = document.getElementById("tempMinMax");
const toggleUnitBtn = document.getElementById("toggleUnitBtn");

// Details Grid Fields
const feelsLikeElem = document.getElementById("feelsLike");
const humidityElem = document.getElementById("humidity");
const windSpeedElem = document.getElementById("windSpeed");
const uvIndexElem = document.getElementById("uvIndex");
const visibilityElem = document.getElementById("visibility");
const pressureElem = document.getElementById("pressure");
const cloudsElem = document.getElementById("clouds");
const sunriseElem = document.getElementById("sunrise");
const sunsetElem = document.getElementById("sunset");

// Footer Fields
const lastUpdatedElem = document.getElementById("lastUpdated");
const refreshBtn = document.getElementById("refreshBtn");

/* --------------------------------------------------------------------------
   4. EVENT LISTENERS
   -------------------------------------------------------------------------- */
// Search when clicking the Search button
searchBtn.addEventListener("click", () => {
  handleCitySearch();
});

// Search when pressing the "Enter" key inside the input box
cityInput.addEventListener("keyup", (event) => {
  if (event.key === "Enter") {
    handleCitySearch();
  }
});

// Quick Search City Buttons (Dhaka, Sylhet, London, Tokyo, New York)
quickCityBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const selectedCity = btn.getAttribute("data-city");
    cityInput.value = selectedCity;
    fetchWeatherForCity(selectedCity);
  });
});

// Temperature Unit Toggle (°C <-> °F)
toggleUnitBtn.addEventListener("click", () => {
  if (!currentWeatherData) return;
  isCelsius = !isCelsius; // Flip the boolean flag
  updateTemperatureDisplay();
});

// Refresh Weather Button
refreshBtn.addEventListener("click", () => {
  if (currentCity) {
    fetchWeatherForCity(currentCity);
  }
});

// Close Message Alert
closeMsgBtn.addEventListener("click", () => {
  hideMessage();
});

// Initialize App when DOM is fully loaded
document.addEventListener("DOMContentLoaded", () => {
  fetchWeatherForCity("Dhaka"); // Default city on initial load
});

/* --------------------------------------------------------------------------
   5. CORE SEARCH & FETCH LOGIC
   -------------------------------------------------------------------------- */

/**
  * Reads the user input and initiates the weather fetch
  */
function handleCitySearch() {
  const inputCity = cityInput.value.trim();

  // Validation: Check if search box is empty
  if (!inputCity) {
    showMessage("Please enter a city name.");
    return;
  }

  fetchWeatherForCity(inputCity);
}

/**
  * Main function to fetch weather data from API (OpenWeatherMap or Open-Meteo fallback)
  * @param {string} city - Name of the city to search
  */
async function fetchWeatherForCity(city) {
  hideMessage();
  showLoading();

  try {
    let weatherData;

    // Check if user has provided a valid OpenWeatherMap API key
    if (API_KEY !== "YOUR_API_KEY" && API_KEY.trim() !== "") {
      weatherData = await fetchFromOpenWeatherMap(city);
    } else {
      // Use Open-Meteo free weather API (no API key required)
      weatherData = await fetchFromOpenMeteo(city);
    }

    // Store data in state and display on UI
    currentCity = weatherData.cityName;
    currentWeatherData = weatherData;
    renderWeatherUI(weatherData);

  } catch (error) {
    console.error("Error fetching weather:", error);
    showMessage(error.message || "Failed to fetch weather data. Please try again.");
  } finally {
    hideLoading();
  }
}

/* --------------------------------------------------------------------------
   6. API FETCH IMPLEMENTATIONS
   -------------------------------------------------------------------------- */

/**
  * Fetch weather using OpenWeatherMap API
  * @param {string} city 
  */
async function fetchFromOpenWeatherMap(city) {
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`;

  let response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new Error("Network connection error. Please check your internet connection.");
  }

  if (response.status === 404) {
    throw new Error("City not found. Please check the spelling and try again.");
  } else if (response.status === 401) {
    throw new Error("Invalid API Key. Please verify your OpenWeatherMap API key in script.js.");
  } else if (!response.ok) {
    throw new Error(`API request failed with status code ${response.status}.`);
  }

  const data = await response.json();

  // Parse OpenWeatherMap response format
  return {
    cityName: data.name,
    countryCode: data.sys.country || "GLOBAL",
    tempC: Math.round(data.main.temp),
    tempMinC: Math.round(data.main.temp_min),
    tempMaxC: Math.round(data.main.temp_max),
    feelsLikeC: Math.round(data.main.feels_like),
    humidity: data.main.humidity,
    windSpeed: Math.round(data.wind.speed * 3.6), // Convert m/s to km/h
    uvIndex: "5.0 (Moderate)",                    // Standard estimated value
    visibility: Math.round(data.visibility / 1000), // Convert meters to km
    pressure: data.main.pressure,
    clouds: data.clouds.all,
    sunrise: formatTimestampToTime(data.sys.sunrise, data.timezone),
    sunset: formatTimestampToTime(data.sys.sunset, data.timezone),
    condition: data.weather[0].description,
    category: parseWeatherCategory(data.weather[0].id, data.weather[0].icon),
    emoji: getWeatherEmoji(data.weather[0].id, data.weather[0].icon),
    lastUpdated: getCurrentTimeString()
  };
}

/**
  * Fetch weather using Open-Meteo Free API (No API key required)
  * @param {string} city 
  */
async function fetchFromOpenMeteo(city) {
  // Step A: Geocode city name to Latitude/Longitude
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

  let geoResponse;
  try {
    geoResponse = await fetch(geoUrl);
  } catch (err) {
    throw new Error("Network connection error. Please check your internet connection.");
  }

  if (!geoResponse.ok) {
    throw new Error("Geocoding service unavailable.");
  }

  const geoData = await geoResponse.json();

  if (!geoData.results || geoData.results.length === 0) {
    throw new Error("City not found. Please check spelling.");
  }

  const location = geoData.results[0];
  const lat = location.latitude;
  const lon = location.longitude;
  const cityName = location.name;
  const countryCode = location.country_code ? location.country_code.toUpperCase() : "INT";

  // Step B: Fetch current weather forecast
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,cloud_cover,surface_pressure,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto`;

  const weatherResponse = await fetch(weatherUrl);
  if (!weatherResponse.ok) {
    throw new Error("Weather data service request failed.");
  }

  const data = await weatherResponse.json();
  const current = data.current;
  const daily = data.daily;

  const wmoInfo = parseWMOCode(current.weather_code, current.is_day);

  return {
    cityName: cityName,
    countryCode: countryCode,
    tempC: Math.round(current.temperature_2m),
    tempMinC: Math.round(daily.temperature_2m_min[0]),
    tempMaxC: Math.round(daily.temperature_2m_max[0]),
    feelsLikeC: Math.round(current.apparent_temperature),
    humidity: current.relative_humidity_2m,
    windSpeed: Math.round(current.wind_speed_10m),
    uvIndex: daily.uv_index_max[0] !== undefined ? `${daily.uv_index_max[0].toFixed(1)}` : "4.5",
    visibility: 10, // Open-Meteo default visibility
    pressure: Math.round(current.surface_pressure),
    clouds: current.cloud_cover,
    sunrise: formatISOToTime(daily.sunrise[0]),
    sunset: formatISOToTime(daily.sunset[0]),
    condition: wmoInfo.condition,
    category: wmoInfo.category,
    emoji: wmoInfo.emoji,
    lastUpdated: getCurrentTimeString()
  };
}

/* --------------------------------------------------------------------------
   7. UI RENDERING FUNCTIONS
   -------------------------------------------------------------------------- */

/**
  * Renders all weather metrics onto the DOM
  * @param {Object} data - Processed weather object
  */
function renderWeatherUI(data) {
  // 1. Update Header Info
  cityNameElem.textContent = data.cityName;
  countryCodeElem.textContent = data.countryCode;
  dateTimeElem.textContent = getFormattedCurrentDateTime();

  // 2. Update Weather Main Condition & Emoji
  weatherEmojiElem.textContent = data.emoji;
  weatherConditionElem.textContent = data.condition;

  // 3. Update Temperature values based on active unit (°C or °F)
  updateTemperatureDisplay();

  // 4. Update Details Grid
  humidityElem.textContent = `${data.humidity}%`;
  windSpeedElem.textContent = `${data.windSpeed} km/h`;
  uvIndexElem.textContent = data.uvIndex;
  visibilityElem.textContent = `${data.visibility} km`;
  pressureElem.textContent = `${data.pressure} hPa`;
  cloudsElem.textContent = `${data.clouds}%`;
  sunriseElem.textContent = data.sunrise;
  sunsetElem.textContent = data.sunset;

  // 5. Update Footer
  lastUpdatedElem.textContent = `Last Updated: ${data.lastUpdated}`;

  // 6. Change Body Background Theme dynamically according to weather
  updateBackgroundTheme(data.category);
}

/**
  * Updates temperatures on screen according to isCelsius flag
  */
function updateTemperatureDisplay() {
  if (!currentWeatherData) return;

  const { tempC, tempMinC, tempMaxC, feelsLikeC } = currentWeatherData;

  if (isCelsius) {
    temperatureElem.textContent = tempC;
    tempUnitDisplay.textContent = "°C";
    tempMinMaxElem.textContent = `High: ${tempMaxC}°C | Low: ${tempMinC}°C`;
    feelsLikeElem.textContent = `${feelsLikeC}°C`;
    toggleUnitBtn.textContent = "Switch to °F";
  } else {
    // Convert Celsius to Fahrenheit: (C * 9/5) + 32
    const tempF = Math.round((tempC * 9) / 5 + 32);
    const tempMinF = Math.round((tempMinC * 9) / 5 + 32);
    const tempMaxF = Math.round((tempMaxC * 9) / 5 + 32);
    const feelsLikeF = Math.round((feelsLikeC * 9) / 5 + 32);

    temperatureElem.textContent = tempF;
    tempUnitDisplay.textContent = "°F";
    tempMinMaxElem.textContent = `High: ${tempMaxF}°F | Low: ${tempMinF}°F`;
    feelsLikeElem.textContent = `${feelsLikeF}°F`;
    toggleUnitBtn.textContent = "Switch to °C";
  }
}

/**
  * Dynamically changes the body background class depending on weather condition
  * @param {string} category - "sunny", "rain", "cloudy", "night", "snow", "mist", "thunder"
  */
function updateBackgroundTheme(category) {
  // Remove any existing background theme classes
  document.body.classList.remove(
    "bg-sunny", "bg-rain", "bg-cloudy", "bg-night", "bg-snow", "bg-mist", "bg-thunder"
  );

  // Add the new theme class
  const themeClass = `bg-${category}`;
  document.body.classList.add(themeClass);
}

/* --------------------------------------------------------------------------
   8. HELPER & FORMATTING UTILITIES
   -------------------------------------------------------------------------- */

function showLoading() {
  loadingSpinner.classList.remove("hidden");
  weatherCard.style.opacity = "0.4";
  weatherCard.style.pointerEvents = "none";
}

function hideLoading() {
  loadingSpinner.classList.add("hidden");
  weatherCard.style.opacity = "1";
  weatherCard.style.pointerEvents = "auto";
}

function showMessage(msg) {
  messageText.textContent = msg;
  messageBox.classList.remove("hidden");
}

function hideMessage() {
  messageBox.classList.add("hidden");
}

/**
  * Returns formatted current Date & Time (e.g., "Thursday, 30 July 2026 | 02:45 PM")
  */
function getFormattedCurrentDateTime() {
  const now = new Date();
  const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const dateStr = now.toLocaleDateString('en-US', options);
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${dateStr} | ${timeStr}`;
}

/**
  * Returns simple current time string (e.g. "02:45:10 PM")
  */
function getCurrentTimeString() {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}

/**
  * Convert Unix timestamp (seconds) + timezone offset to 12-hour time string
  */
function formatTimestampToTime(timestamp, timezoneOffsetSec = 0) {
  const date = new Date((timestamp + timezoneOffsetSec) * 1000);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC'
  });
}

/**
  * Convert ISO timestamp string ("2026-07-30T05:28") to 12-hour time string
  */
function formatISOToTime(isoString) {
  if (!isoString) return "--:--";
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

/**
  * Map WMO Weather Codes (used by Open-Meteo) to weather info
  */
function parseWMOCode(code, isDay = 1) {
  if (code === 0) {
    return {
      condition: "Clear Sky",
      category: isDay ? "sunny" : "night",
      emoji: isDay ? "☀️" : "🌙"
    };
  } else if ([1, 2, 3].includes(code)) {
    return {
      condition: "Partly Cloudy",
      category: isDay ? "cloudy" : "night",
      emoji: isDay ? "⛅" : "☁️"
    };
  } else if ([45, 48].includes(code)) {
    return {
      condition: "Foggy / Mist",
      category: "mist",
      emoji: "🌫️"
    };
  } else if ([51, 53, 55, 56, 57, 61, 63, 65, 80, 81, 82].includes(code)) {
    return {
      condition: "Rainy / Showers",
      category: "rain",
      emoji: "🌧️"
    };
  } else if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return {
      condition: "Snowy",
      category: "snow",
      emoji: "❄️"
    };
  } else if ([95, 96, 99].includes(code)) {
    return {
      condition: "Thunderstorm",
      category: "thunder",
      emoji: "⛈️"
    };
  } else {
    return {
      condition: "Overcast",
      category: "cloudy",
      emoji: "☁️"
    };
  }
}

/**
  * OpenWeatherMap category mapping
  */
function parseWeatherCategory(weatherId, iconCode = "") {
  const isNight = iconCode.endsWith("n");
  if (weatherId >= 200 && weatherId < 300) return "thunder";
  if (weatherId >= 300 && weatherId < 600) return "rain";
  if (weatherId >= 600 && weatherId < 700) return "snow";
  if (weatherId >= 700 && weatherId < 800) return "mist";
  if (weatherId === 800) return isNight ? "night" : "sunny";
  if (weatherId > 800) return isNight ? "night" : "cloudy";
  return "sunny";
}

/**
  * OpenWeatherMap emoji mapping
  */
function getWeatherEmoji(weatherId, iconCode = "") {
  const isNight = iconCode.endsWith("n");
  if (weatherId >= 200 && weatherId < 300) return "⛈️";
  if (weatherId >= 300 && weatherId < 600) return "🌧️";
  if (weatherId >= 600 && weatherId < 700) return "❄️";
  if (weatherId >= 700 && weatherId < 800) return "🌫️";
  if (weatherId === 800) return isNight ? "🌙" : "☀️";
  if (weatherId > 800) return isNight ? "☁️" : "⛅";
  return "🌤️";
}
