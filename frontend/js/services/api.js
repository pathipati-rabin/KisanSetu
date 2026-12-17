import { getAuthToken } from './authStorage.js';

async function requestJson(url, options = {}) {
    const token = getAuthToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error || 'Request failed.');
    }
    return data;
}

export function signupUser(payload) {
    return requestJson('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload)
    });
}

export function loginUser(payload) {
    return requestJson('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload)
    });
}

export function fetchCurrentUser() {
    return requestJson('/api/auth/me', { method: 'GET' });
}

export function updateProfile(payload) {
    return requestJson('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload)
    });
}

export function fetchSavedChats() {
    return requestJson('/api/auth/chats', { method: 'GET' });
}

export function clearSavedChats() {
    return requestJson('/api/auth/chats', { method: 'DELETE' });
}

export function sendChatMessage(payload) {
    return requestJson('/api/chat', {
        method: 'POST',
        body: JSON.stringify(payload)
    });
}

export function fetchWeather(lat, lon, location = '') {
    if (lat != null && lon != null) {
        return requestJson(`/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
    }
    return requestJson(`/api/weather?location=${encodeURIComponent(location)}`);
}

export function fetchMarketPrice(cropName) {
    return requestJson(`/api/market-prices?crop=${encodeURIComponent(cropName)}`);
}

export function reverseGeocode(lat, lon) {
    return requestJson(`/api/location/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
}
