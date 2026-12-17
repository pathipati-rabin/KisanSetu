const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../backend/app');
const { buildSystemInstruction, sanitizeHistory, validateImagePayload } = require('../backend/services/gemini.service');
const { normalizeWeatherApiResponse } = require('../backend/services/weather.service');

function startTestServer() {
    return new Promise((resolve) => {
        const server = http.createServer(app);
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
        });
    });
}

test('buildSystemInstruction includes language, location, and farming-only guardrails', () => {
    const prompt = buildSystemInstruction('hi', 'Nashik, Maharashtra', { name: 'Ramesh', soilType: 'Black' });
    assert.match(prompt, /Always respond in Hindi/);
    assert.match(prompt, /Nashik, Maharashtra/);
    assert.match(prompt, /Farmer name: Ramesh/);
    assert.match(prompt, /Primary soil type: Black/);
    assert.match(prompt, /unrelated to farming or agriculture/);

    const imagePrompt = buildSystemInstruction('en', 'Nashik, Maharashtra', null, true);
    assert.match(imagePrompt, /Photo verification rules/);
    assert.match(imagePrompt, /ask them to send a valid, clear photo/);
});

test('validateImagePayload accepts valid base64 images and rejects invalid ones', () => {
    const valid = validateImagePayload({ mimeType: 'image/jpeg', data: 'data:image/jpeg;base64,AQIDBA==' });
    assert.deepEqual(valid, { mimeType: 'image/jpeg', data: 'AQIDBA==' });

    assert.throws(() => validateImagePayload({ mimeType: 'image/gif', data: 'AQID' }), /Only JPEG, PNG, and WebP/);
    assert.throws(() => validateImagePayload({ mimeType: 'image/png', data: 'not!valid!base64' }), /invalid or too large/);
});

test('sanitizeHistory keeps valid last 6 turns only', () => {
    const raw = Array.from({ length: 10 }, (_, idx) => ({
        role: idx % 2 === 0 ? 'user' : 'model',
        text: `msg-${idx}`
    }));
    const cleaned = sanitizeHistory(raw);
    assert.equal(cleaned.length, 6);
    assert.equal(cleaned[0].parts[0].text, 'msg-4');
    assert.equal(cleaned[5].parts[0].text, 'msg-9');
});

test('normalizeWeatherApiResponse maps WeatherAPI payload into OpenWeather-compatible structure', () => {
    const normalized = normalizeWeatherApiResponse({
        location: { name: 'Nasik', region: 'Maharashtra' },
        current: { temp_c: 29.4, humidity: 52, wind_kph: 10.8, condition: { text: 'Partly cloudy' } }
    });
    assert.equal(normalized.name, 'Nasik, Maharashtra');
    assert.equal(normalized.main.temp, 29.4);
    assert.equal(normalized.main.humidity, 52);
    assert.equal(normalized.weather[0].description, 'partly cloudy');
    assert.equal(normalized.wind.speed, 3);
});

test('HTTP endpoints validate requests and serve market prices & auth protection', async () => {
    const { server, baseUrl } = await startTestServer();
    try {
        const health = await fetch(`${baseUrl}/api/health`).then(r => r.json());
        assert.deepEqual(health, { status: 'ok', service: 'kisan-setu' });

        const priceOk = await fetch(`${baseUrl}/api/market-prices?crop=wheat`).then(r => r.json());
        assert.deepEqual(priceOk, { valid: true, crop: 'Wheat', price: 2250 });

        const priceMissing = await fetch(`${baseUrl}/api/market-prices?crop=dragonfruit`).then(r => r.json());
        assert.deepEqual(priceMissing, { valid: false });

        const weatherBad = await fetch(`${baseUrl}/api/weather`);
        assert.equal(weatherBad.status, 400);

        const chatEmpty = await fetch(`${baseUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: '   ' })
        });
        assert.equal(chatEmpty.status, 400);

        const chatBadImage = await fetch(`${baseUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: 'Check this', image: { mimeType: 'image/gif', data: 'AQID' } })
        });
        assert.equal(chatBadImage.status, 400);

        const meUnauth = await fetch(`${baseUrl}/api/auth/me`);
        assert.equal(meUnauth.status, 401);
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
});
