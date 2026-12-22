// ===== Clima Agora — script.js =====
// Usa a API gratuita da Open-Meteo (sem necessidade de chave de API).
// Docs: https://open-meteo.com/en/docs

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

const el = {
  form: document.getElementById("search-form"),
  input: document.getElementById("city-input"),
  geoBtn: document.getElementById("geo-btn"),
  suggestions: document.getElementById("suggestions"),
  unitToggle: document.getElementById("unit-toggle"),
  sky: document.getElementById("sky"),
  loading: document.getElementById("loading"),
  error: document.getElementById("error"),
  errorMessage: document.getElementById("error-message"),
  card: document.getElementById("weather-card"),
  emptyState: document.getElementById("empty-state"),
  locationName: document.getElementById("location-name"),
  emoji: document.getElementById("weather-emoji"),
  temperature: document.getElementById("temperature"),
  description: document.getElementById("weather-description"),
  feelsLike: document.getElementById("feels-like"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
  sunrise: document.getElementById("sunrise"),
  sunset: document.getElementById("sunset"),
  forecast: document.getElementById("forecast"),
};

let state = {
  unit: "celsius", // "celsius" | "fahrenheit"
  lastWeatherData: null,
  lastLocationLabel: null,
};

// ---------- Mapeamento de weather codes (WMO) ----------
// https://open-meteo.com/en/docs -> "WMO Weather interpretation codes"
const WEATHER_MAP = {
  0: { emoji: "☀️", desc: "céu limpo", sky: "clear" },
  1: { emoji: "🌤️", desc: "poucas nuvens", sky: "clear" },
  2: { emoji: "⛅", desc: "parcialmente nublado", sky: "cloudy" },
  3: { emoji: "☁️", desc: "nublado", sky: "cloudy" },
  45: { emoji: "🌫️", desc: "névoa", sky: "cloudy" },
  48: { emoji: "🌫️", desc: "névoa com geada", sky: "cloudy" },
  51: { emoji: "🌦️", desc: "garoa leve", sky: "rainy" },
  53: { emoji: "🌦️", desc: "garoa moderada", sky: "rainy" },
  55: { emoji: "🌧️", desc: "garoa forte", sky: "rainy" },
  56: { emoji: "🌧️", desc: "garoa congelante leve", sky: "rainy" },
  57: { emoji: "🌧️", desc: "garoa congelante forte", sky: "rainy" },
  61: { emoji: "🌦️", desc: "chuva leve", sky: "rainy" },
  63: { emoji: "🌧️", desc: "chuva moderada", sky: "rainy" },
  65: { emoji: "🌧️", desc: "chuva forte", sky: "rainy" },
  66: { emoji: "🌧️", desc: "chuva congelante leve", sky: "rainy" },
  67: { emoji: "🌧️", desc: "chuva congelante forte", sky: "rainy" },
  71: { emoji: "🌨️", desc: "neve leve", sky: "snowy" },
  73: { emoji: "🌨️", desc: "neve moderada", sky: "snowy" },
  75: { emoji: "❄️", desc: "neve forte", sky: "snowy" },
  77: { emoji: "🌨️", desc: "grãos de neve", sky: "snowy" },
  80: { emoji: "🌦️", desc: "pancadas de chuva leves", sky: "rainy" },
  81: { emoji: "🌧️", desc: "pancadas de chuva moderadas", sky: "rainy" },
  82: { emoji: "⛈️", desc: "pancadas de chuva fortes", sky: "rainy" },
  85: { emoji: "🌨️", desc: "pancadas de neve leves", sky: "snowy" },
  86: { emoji: "❄️", desc: "pancadas de neve fortes", sky: "snowy" },
  95: { emoji: "⛈️", desc: "trovoada", sky: "rainy" },
  96: { emoji: "⛈️", desc: "trovoada com granizo", sky: "rainy" },
  99: { emoji: "⛈️", desc: "trovoada forte com granizo", sky: "rainy" },
};

function weatherInfo(code) {
  return WEATHER_MAP[code] || { emoji: "🌡️", desc: "condição desconhecida", sky: "cloudy" };
}

// ---------- Utilidades de UI ----------
function showOnly(section) {
  [el.loading, el.error, el.card, el.emptyState].forEach((s) => s.classList.add("hidden"));
  section.classList.remove("hidden");
}

function setSky(condition, isNight) {
  el.sky.className = "sky";
  if (condition === "clear" && isNight) {
    el.sky.classList.add("clear-night");
  } else {
    el.sky.classList.add(condition);
  }
}

function formatTime(isoString) {
  if (!isoString) return "--:--";
  const date = new Date(isoString);
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function celsiusToFahrenheit(c) {
  return (c * 9) / 5 + 32;
}

function formatTemp(celsius) {
  const value = state.unit === "celsius" ? celsius : celsiusToFahrenheit(celsius);
  const unitSymbol = state.unit === "celsius" ? "°C" : "°F";
  return `${Math.round(value)}${unitSymbol}`;
}

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

// ---------- Busca de cidade (geocoding) ----------
async function searchCities(query) {
  if (!query || query.trim().length < 2) return [];
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(query)}&count=5&language=pt&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Falha ao buscar cidades");
  const data = await res.json();
  return data.results || [];
}

function renderSuggestions(cities) {
  el.suggestions.innerHTML = "";
  if (cities.length === 0) {
    el.suggestions.classList.add("hidden");
    return;
  }
  cities.forEach((city) => {
    const li = document.createElement("li");
    const region = city.admin1 ? `, ${city.admin1}` : "";
    li.textContent = `${city.name}${region} — ${city.country}`;
    li.addEventListener("click", () => {
      el.input.value = city.name;
      el.suggestions.classList.add("hidden");
      loadWeather(city.latitude, city.longitude, `${city.name}${region}`);
    });
    el.suggestions.appendChild(li);
  });
  el.suggestions.classList.remove("hidden");
}

let debounceTimer;
let suggestionRequest = 0;

// Descarta sugestões pendentes para a lista não reabrir sobre o resultado
function cancelSuggestions() {
  clearTimeout(debounceTimer);
  suggestionRequest++;
  el.suggestions.classList.add("hidden");
}

el.input.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  const request = ++suggestionRequest;
  const query = el.input.value;
  debounceTimer = setTimeout(async () => {
    try {
      const cities = await searchCities(query);
      if (request === suggestionRequest) renderSuggestions(cities);
    } catch {
      el.suggestions.classList.add("hidden");
    }
  }, 350);
});

document.addEventListener("click", (e) => {
  if (!el.suggestions.contains(e.target) && e.target !== el.input) {
    el.suggestions.classList.add("hidden");
  }
});

// ---------- Busca do clima ----------
async function loadWeather(lat, lon, label) {
  showOnly(el.loading);
  cancelSuggestions();

  try {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset",
      timezone: "auto",
      forecast_days: "6",
    });
    const res = await fetch(`${FORECAST_URL}?${params.toString()}`);
    if (!res.ok) throw new Error("Falha ao buscar o clima");
    const data = await res.json();

    state.lastWeatherData = data;
    state.lastLocationLabel = label;
    renderWeather(data, label);
  } catch (err) {
    console.error(err);
    el.errorMessage.textContent = "Não foi possível carregar o clima agora. Tente novamente.";
    showOnly(el.error);
  }
}

function renderWeather(data, label) {
  const current = data.current;
  const info = weatherInfo(current.weather_code);
  const isNight = current.is_day === 0;

  setSky(info.sky, isNight);

  el.locationName.textContent = label;
  el.emoji.textContent = info.emoji;
  el.temperature.textContent = formatTemp(current.temperature_2m);
  el.description.textContent = info.desc;
  el.feelsLike.textContent = `Sensação térmica: ${formatTemp(current.apparent_temperature)}`;
  el.humidity.textContent = `${current.relative_humidity_2m}%`;
  el.wind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  el.sunrise.textContent = formatTime(data.daily.sunrise[0]);
  el.sunset.textContent = formatTime(data.daily.sunset[0]);

  renderForecast(data.daily);
  showOnly(el.card);
}

function renderForecast(daily) {
  el.forecast.innerHTML = "";
  // pula o dia 0 (hoje) e mostra os próximos 5
  for (let i = 1; i < daily.time.length; i++) {
    // "AAAA-MM-DD" puro é lido como UTC e, no Brasil, cairia no dia anterior
    const date = new Date(`${daily.time[i]}T00:00`);
    const info = weatherInfo(daily.weather_code[i]);
    const dayEl = document.createElement("div");
    dayEl.className = "forecast-day";
    dayEl.style.animationDelay = `${i * 0.06}s`;
    dayEl.innerHTML = `
      <span class="forecast-day-name">${WEEKDAYS[date.getDay()]}</span>
      <span class="forecast-day-emoji">${info.emoji}</span>
      <span class="forecast-day-temp">${Math.round(
        state.unit === "celsius" ? daily.temperature_2m_max[i] : celsiusToFahrenheit(daily.temperature_2m_max[i])
      )}° <span class="min">${Math.round(
        state.unit === "celsius" ? daily.temperature_2m_min[i] : celsiusToFahrenheit(daily.temperature_2m_min[i])
      )}°</span></span>
    `;
    el.forecast.appendChild(dayEl);
  }
}

// ---------- Handlers ----------
el.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const query = el.input.value.trim();
  if (!query) return;
  cancelSuggestions();

  showOnly(el.loading);
  try {
    const cities = await searchCities(query);
    if (cities.length === 0) {
      el.errorMessage.textContent = `Não encontramos "${query}". Tente outro nome de cidade.`;
      showOnly(el.error);
      return;
    }
    const city = cities[0];
    const region = city.admin1 ? `, ${city.admin1}` : "";
    await loadWeather(city.latitude, city.longitude, `${city.name}${region}`);
  } catch (err) {
    console.error(err);
    el.errorMessage.textContent = "Erro ao buscar a cidade. Verifique sua conexão.";
    showOnly(el.error);
  }
});

el.geoBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    el.errorMessage.textContent = "Seu navegador não suporta geolocalização.";
    showOnly(el.error);
    return;
  }
  showOnly(el.loading);
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      loadWeather(latitude, longitude, "Sua localização");
    },
    () => {
      el.errorMessage.textContent = "Não conseguimos acessar sua localização. Verifique as permissões do navegador.";
      showOnly(el.error);
    }
  );
});

el.unitToggle.addEventListener("click", () => {
  state.unit = state.unit === "celsius" ? "fahrenheit" : "celsius";
  el.unitToggle.textContent = state.unit === "celsius" ? "°C" : "°F";
  if (state.lastWeatherData) {
    renderWeather(state.lastWeatherData, state.lastLocationLabel);
  }
});

// Estado inicial
showOnly(el.emptyState);
