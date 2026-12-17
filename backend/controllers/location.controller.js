const { reverseGeocodeCoords } = require('../services/location.service');

async function getReverseLocation(req, res) {
    const { lat, lon } = req.query;
    if (!lat || !lon) {
        return res.status(400).json({ error: 'Latitude and longitude are required.' });
    }

    try {
        const data = await reverseGeocodeCoords(lat, lon);
        res.json(data);
    } catch (error) {
        console.error('Reverse geocoding error:', error);
        res.status(error.statusCode || 502).json({ error: 'Could not determine location.' });
    }
}

module.exports = { getReverseLocation };
