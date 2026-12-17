async function reverseGeocodeCoords(lat, lon) {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;
    const response = await fetch(url, {
        headers: { 'User-Agent': 'KisanSetu/1.0' }
    });
    if (!response.ok) {
        const err = new Error('Reverse geocoding failed.');
        err.statusCode = 502;
        throw err;
    }
    return response.json();
}

module.exports = { reverseGeocodeCoords };
