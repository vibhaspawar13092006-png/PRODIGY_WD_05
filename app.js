/**
 * SkyPulse — Weather Dashboard
 * Uses Open-Meteo API (free, no API key)
 * Features: geolocation, city search with suggestions, 7-day forecast
 */

(function () {
    'use strict';

    // ==========================================
    // DOM
    // ==========================================
    const searchInput = document.getElementById('search-input');
    const btnClear = document.getElementById('btn-clear');
    const btnLocation = document.getElementById('btn-location');
    const suggestionsEl = document.getElementById('suggestions');
    const loadingEl = document.getElementById('loading');
    const errorEl = document.getElementById('error-msg');
    const errorText = document.getElementById('error-text');
    const weatherContent = document.getElementById('weather-content');

    const cityNameEl = document.getElementById('city-name');
    const countryEl = document.getElementById('country');
    const datetimeEl = document.getElementById('datetime');
    const tempValueEl = document.getElementById('temp-value');
    const weatherDescEl = document.getElementById('weather-desc');
    const feelsLikeEl = document.getElementById('feels-like');
    const weatherIconEl = document.getElementById('weather-icon-large');

    const humidityEl = document.getElementById('humidity');
    const windEl = document.getElementById('wind');
    const pressureEl = document.getElementById('pressure');
    const visibilityEl = document.getElementById('visibility');
    const uvIndexEl = document.getElementById('uv-index');
    const cloudCoverEl = document.getElementById('cloud-cover');
    const forecastGrid = document.getElementById('forecast-grid');

    // ==========================================
    // Weather Code Mapping
    // ==========================================
    const WEATHER_CODES = {
        0: { desc: 'Clear Sky', icon: '☀️' },
        1: { desc: 'Mainly Clear', icon: '🌤️' },
        2: { desc: 'Partly Cloudy', icon: '⛅' },
        3: { desc: 'Overcast', icon: '☁️' },
        45: { desc: 'Foggy', icon: '🌫️' },
        48: { desc: 'Rime Fog', icon: '🌫️' },
        51: { desc: 'Light Drizzle', icon: '🌦️' },
        53: { desc: 'Moderate Drizzle', icon: '🌦️' },
        55: { desc: 'Dense Drizzle', icon: '🌧️' },
        56: { desc: 'Freezing Drizzle', icon: '🌧️' },
        57: { desc: 'Heavy Freezing Drizzle', icon: '🌧️' },
        61: { desc: 'Slight Rain', icon: '🌦️' },
        63: { desc: 'Moderate Rain', icon: '🌧️' },
        65: { desc: 'Heavy Rain', icon: '🌧️' },
        66: { desc: 'Freezing Rain', icon: '🧊' },
        67: { desc: 'Heavy Freezing Rain', icon: '🧊' },
        71: { desc: 'Slight Snow', icon: '🌨️' },
        73: { desc: 'Moderate Snow', icon: '❄️' },
        75: { desc: 'Heavy Snow', icon: '❄️' },
        77: { desc: 'Snow Grains', icon: '🌨️' },
        80: { desc: 'Slight Showers', icon: '🌦️' },
        81: { desc: 'Moderate Showers', icon: '🌧️' },
        82: { desc: 'Violent Showers', icon: '⛈️' },
        85: { desc: 'Slight Snow Showers', icon: '🌨️' },
        86: { desc: 'Heavy Snow Showers', icon: '❄️' },
        95: { desc: 'Thunderstorm', icon: '⛈️' },
        96: { desc: 'Thunderstorm with Hail', icon: '⛈️' },
        99: { desc: 'Severe Thunderstorm', icon: '⛈️' },
    };

    function getWeatherInfo(code) {
        return WEATHER_CODES[code] || { desc: 'Unknown', icon: '🌡️' };
    }

    // ==========================================
    // API URLs
    // ==========================================
    const GEO_API = 'https://geocoding-api.open-meteo.com/v1/search';
    const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

    // ==========================================
    // State
    // ==========================================
    let searchTimeout = null;

    // ==========================================
    // UI Helpers
    // ==========================================
    function showLoading() {
        loadingEl.style.display = 'flex';
        weatherContent.style.display = 'none';
        errorEl.style.display = 'none';
    }

    function showError(msg) {
        errorText.textContent = msg;
        errorEl.style.display = 'flex';
        loadingEl.style.display = 'none';
        weatherContent.style.display = 'none';
    }

    function showWeather() {
        weatherContent.style.display = 'flex';
        loadingEl.style.display = 'none';
        errorEl.style.display = 'none';
        // Re-trigger animation
        weatherContent.style.animation = 'none';
        weatherContent.offsetHeight; // reflow
        weatherContent.style.animation = '';
    }

    // ==========================================
    // Fetch Weather
    // ==========================================
    async function fetchWeather(lat, lon, cityName, countryCode) {
        showLoading();

        try {
            const params = new URLSearchParams({
                latitude: lat,
                longitude: lon,
                current: [
                    'temperature_2m', 'relative_humidity_2m', 'apparent_temperature',
                    'weather_code', 'wind_speed_10m', 'pressure_msl',
                    'uv_index', 'visibility', 'cloud_cover'
                ].join(','),
                daily: [
                    'weather_code', 'temperature_2m_max', 'temperature_2m_min'
                ].join(','),
                timezone: 'auto',
                forecast_days: 7,
            });

            const res = await fetch(`${WEATHER_API}?${params}`);
            if (!res.ok) throw new Error('Failed to fetch weather data');

            const data = await res.json();
            renderWeather(data, cityName, countryCode);
        } catch (err) {
            showError(err.message || 'Unable to fetch weather data. Please try again.');
        }
    }

    // ==========================================
    // Render Weather
    // ==========================================
    function renderWeather(data, cityName, countryCode) {
        const current = data.current;
        const daily = data.daily;

        // Location & Time
        cityNameEl.textContent = cityName || 'Unknown';
        countryEl.textContent = countryCode || '';

        const now = new Date();
        datetimeEl.textContent = now.toLocaleDateString('en-US', {
            weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
        }) + ' • ' + now.toLocaleTimeString('en-US', {
            hour: '2-digit', minute: '2-digit'
        });

        // Main
        const weatherInfo = getWeatherInfo(current.weather_code);
        tempValueEl.textContent = Math.round(current.temperature_2m);
        weatherDescEl.textContent = weatherInfo.desc;
        weatherIconEl.textContent = weatherInfo.icon;
        feelsLikeEl.textContent = `Feels like ${Math.round(current.apparent_temperature)}°C`;

        // Details
        humidityEl.textContent = `${current.relative_humidity_2m}%`;
        windEl.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
        pressureEl.textContent = `${Math.round(current.pressure_msl)} hPa`;
        visibilityEl.textContent = `${(current.visibility / 1000).toFixed(1)} km`;
        uvIndexEl.textContent = getUVLabel(current.uv_index);
        cloudCoverEl.textContent = `${current.cloud_cover}%`;

        // Forecast
        renderForecast(daily);

        showWeather();
    }

    function getUVLabel(uv) {
        const val = Math.round(uv);
        if (val <= 2) return `${val} Low`;
        if (val <= 5) return `${val} Moderate`;
        if (val <= 7) return `${val} High`;
        if (val <= 10) return `${val} Very High`;
        return `${val} Extreme`;
    }

    // ==========================================
    // Render Forecast
    // ==========================================
    function renderForecast(daily) {
        forecastGrid.innerHTML = '';

        // Find min/max across all days for bar scaling
        const allTemps = [...daily.temperature_2m_max, ...daily.temperature_2m_min];
        const globalMin = Math.min(...allTemps);
        const globalMax = Math.max(...allTemps);
        const range = globalMax - globalMin || 1;

        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        for (let i = 0; i < daily.time.length; i++) {
            const date = new Date(daily.time[i] + 'T00:00:00');
            const dayName = i === 0 ? 'Today' : dayNames[date.getDay()];
            const weatherInfo = getWeatherInfo(daily.weather_code[i]);
            const high = Math.round(daily.temperature_2m_max[i]);
            const low = Math.round(daily.temperature_2m_min[i]);

            // Bar width based on temp range relative to global
            const barLeft = ((low - globalMin) / range) * 100;
            const barWidth = ((high - low) / range) * 100;

            const el = document.createElement('div');
            el.className = 'forecast-day';
            el.innerHTML = `
                <span class="forecast-day-name">${dayName}</span>
                <span class="forecast-icon">${weatherInfo.icon}</span>
                <span class="forecast-desc">${weatherInfo.desc}</span>
                <span class="forecast-temps">
                    <span class="forecast-low">${low}°</span>
                    <span class="temp-bar-container">
                        <div class="temp-bar-fill" style="width: ${Math.max(barWidth, 10)}%; margin-left: ${barLeft}%;"></div>
                    </span>
                    <span class="forecast-high">${high}°</span>
                </span>
            `;

            forecastGrid.appendChild(el);
        }
    }

    // ==========================================
    // Geolocation
    // ==========================================
    function getLocationWeather() {
        if (!navigator.geolocation) {
            showError('Geolocation is not supported by your browser.');
            return;
        }

        showLoading();

        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const { latitude, longitude } = pos.coords;

                // Reverse geocode to get city name
                try {
                    const res = await fetch(`${GEO_API}?latitude=${latitude}&longitude=${longitude}&count=1`);
                    const data = await res.json();

                    let cityName = 'Your Location';
                    let countryCode = '';

                    if (data.results && data.results.length > 0) {
                        cityName = data.results[0].name;
                        countryCode = data.results[0].country_code || '';
                    }

                    // Try reverse geocoding approach
                    const geoRes = await fetch(`${GEO_API}?name=${encodeURIComponent(cityName)}&count=1`);
                    const geoData = await geoRes.json();

                    if (geoData.results && geoData.results.length > 0) {
                        cityName = geoData.results[0].name;
                        countryCode = geoData.results[0].country_code || '';
                    }

                    fetchWeather(latitude, longitude, cityName, countryCode);
                } catch {
                    fetchWeather(latitude, longitude, 'Your Location', '');
                }
            },
            (err) => {
                const msgs = {
                    1: 'Location access denied. Please allow location or search manually.',
                    2: 'Position unavailable. Please search for a city.',
                    3: 'Location request timed out. Please try again.',
                };
                showError(msgs[err.code] || 'Unable to get your location.');
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }

    // ==========================================
    // City Search & Suggestions
    // ==========================================
    function handleSearchInput() {
        const query = searchInput.value.trim();
        btnClear.style.display = query ? 'flex' : 'none';

        clearTimeout(searchTimeout);

        if (query.length < 2) {
            closeSuggestions();
            return;
        }

        searchTimeout = setTimeout(() => fetchSuggestions(query), 300);
    }

    async function fetchSuggestions(query) {
        try {
            const res = await fetch(`${GEO_API}?name=${encodeURIComponent(query)}&count=5&language=en`);
            const data = await res.json();

            if (!data.results || data.results.length === 0) {
                closeSuggestions();
                return;
            }

            renderSuggestions(data.results);
        } catch {
            closeSuggestions();
        }
    }

    function renderSuggestions(results) {
        suggestionsEl.innerHTML = '';

        results.forEach(r => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                    <circle cx="12" cy="10" r="3"/>
                </svg>
                <span>${r.name}${r.admin1 ? ', ' + r.admin1 : ''}</span>
                <span class="suggestion-country">${r.country_code || ''}</span>
            `;

            item.addEventListener('click', () => {
                searchInput.value = r.name;
                closeSuggestions();
                fetchWeather(r.latitude, r.longitude, r.name, r.country_code || '');
            });

            suggestionsEl.appendChild(item);
        });

        suggestionsEl.classList.add('open');
    }

    function closeSuggestions() {
        suggestionsEl.classList.remove('open');
        suggestionsEl.innerHTML = '';
    }

    // ==========================================
    // Events
    // ==========================================
    searchInput.addEventListener('input', handleSearchInput);

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const query = searchInput.value.trim();
            if (query.length >= 2) {
                closeSuggestions();
                searchByName(query);
            }
        }
        if (e.key === 'Escape') closeSuggestions();
    });

    btnClear.addEventListener('click', () => {
        searchInput.value = '';
        btnClear.style.display = 'none';
        closeSuggestions();
        searchInput.focus();
    });

    btnLocation.addEventListener('click', getLocationWeather);

    // Close suggestions on click outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-bar')) closeSuggestions();
    });

    async function searchByName(name) {
        showLoading();
        try {
            const res = await fetch(`${GEO_API}?name=${encodeURIComponent(name)}&count=1&language=en`);
            const data = await res.json();

            if (!data.results || data.results.length === 0) {
                showError(`No results found for "${name}". Please check the city name.`);
                return;
            }

            const r = data.results[0];
            fetchWeather(r.latitude, r.longitude, r.name, r.country_code || '');
        } catch {
            showError('Search failed. Please check your connection.');
        }
    }

    // ==========================================
    // Init: Try geolocation on load
    // ==========================================
    getLocationWeather();

})();
