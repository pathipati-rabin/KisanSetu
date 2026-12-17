function normalizeWeatherApiResponse(data) {
    const conditionText = data?.current?.condition?.text || 'Clear';
    const windKph = Number(data?.current?.wind_kph || 0);
    return {
        name: [data?.location?.name, data?.location?.region].filter(Boolean).join(', ') || 'Your Location',
        main: {
            temp: Number(data?.current?.temp_c ?? 0),
            humidity: Number(data?.current?.humidity ?? 0)
        },
        weather: [
            {
                main: conditionText,
                description: conditionText.toLowerCase()
            }
        ],
        wind: {
            speed: Number((windKph / 3.6).toFixed(1))
        }
    };
}

async function fetchFromOpenWeather({ lat, lon, location }, apiKey) {
    const query = (lat != null && lon != null && lat !== '' && lon !== '')
        ? `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
        : `q=${encodeURIComponent(location)}`;
    const url = `https://api.openweathermap.org/data/2.5/weather?${query}&appid=${encodeURIComponent(apiKey)}&units=metric`;
    return fetch(url);
}

async function fetchFromWeatherApi({ lat, lon, location }, apiKey) {
    const q = (lat != null && lon != null && lat !== '' && lon !== '')
        ? `${lat},${lon}`
        : location;
    const url = `https://api.weatherapi.com/v1/current.json?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(q)}`;
    return fetch(url);
}

async function fetchWeather({ lat, lon, location }) {
    const apiKey = process.env.WEATHERAPI_KEY || process.env.OPENWEATHER_API_KEY;
    if (!apiKey) {
        const err = new Error('Weather API key is not configured.');
        err.statusCode = 500;
        throw err;
    }

    const owResponse = await fetchFromOpenWeather({ lat, lon, location }, apiKey);
    if (owResponse.ok) {
        return owResponse.json();
    }

    // If the configured key belongs to WeatherAPI.com (OpenWeather returns 401), use WeatherAPI.com transparently.
    if (owResponse.status === 401 || process.env.WEATHERAPI_KEY) {
        const waResponse = await fetchFromWeatherApi({ lat, lon, location }, apiKey);
        if (waResponse.ok) {
            const waData = await waResponse.json();
            return normalizeWeatherApiResponse(waData);
        }
    }

    const err = new Error('Weather API request failed.');
    err.statusCode = 502;
    throw err;
}

module.exports = { fetchWeather, normalizeWeatherApiResponse };
