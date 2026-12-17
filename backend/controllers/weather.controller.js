const { fetchWeather } = require('../services/weather.service');

async function getWeather(req, res) {
    const { lat, lon, location } = req.query;
    const hasCoords = lat !== undefined && lon !== undefined && lat !== '' && lon !== '';
    const cleanLocation = typeof location === 'string' ? location.trim() : '';

    if (!hasCoords && !cleanLocation) {
        return res.status(400).json({ error: 'Latitude and longitude or location name are required.' });
    }

    try {
        const data = await fetchWeather({
            lat: hasCoords ? lat : null,
            lon: hasCoords ? lon : null,
            location: cleanLocation
        });
        res.json(data);
    } catch (error) {
        console.error('Weather error:', error);
        res.status(error.statusCode || 502).json({ error: error.message || 'Weather data is not available.' });
    }
}

module.exports = { getWeather };
