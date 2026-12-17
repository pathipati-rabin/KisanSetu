import { loginUser, signupUser } from '../services/api.js';
import { getAuthToken, saveAuthSession } from '../services/authStorage.js';
import { detectIndianDistrict } from '../services/location.js';

function showFeedback(el, message, isError = true) {
    el.textContent = message;
    el.className = `auth-feedback ${isError ? 'error' : 'success'}`;
}

function initLoginPage() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    const feedback = document.getElementById('authFeedback');
    const submitBtn = document.getElementById('authSubmitBtn');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const phone = document.getElementById('phoneInput').value.trim();
        const password = document.getElementById('passwordInput').value;

        submitBtn.disabled = true;
        try {
            const data = await loginUser({ phone, password });
            saveAuthSession(data.token, data.user);
            showFeedback(feedback, 'Signed in successfully! Redirecting...', false);
            setTimeout(() => {
                window.location.href = '/';
            }, 400);
        } catch (error) {
            showFeedback(feedback, error.message || 'Sign in failed.', true);
            submitBtn.disabled = false;
        }
    });
}

function initSignupPage() {
    const form = document.getElementById('signupForm');
    if (!form) return;

    const feedback = document.getElementById('authFeedback');
    const submitBtn = document.getElementById('authSubmitBtn');
    const detectBtn = document.getElementById('detectLocationBtn');
    const locationInput = document.getElementById('locationInput');

    if (detectBtn) {
        detectBtn.addEventListener('click', async () => {
            detectBtn.disabled = true;
            detectBtn.textContent = 'Detecting...';
            try {
                const detected = await detectIndianDistrict();
                locationInput.value = detected.location;
            } catch (error) {
                showFeedback(feedback, error.message, true);
            } finally {
                detectBtn.disabled = false;
                detectBtn.textContent = 'Auto-Detect';
            }
        });
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const payload = {
            name: document.getElementById('nameInput').value.trim(),
            phone: document.getElementById('phoneInput').value.trim(),
            password: document.getElementById('passwordInput').value,
            language: document.getElementById('languageInput').value,
            location: locationInput.value.trim(),
            soilType: document.getElementById('soilTypeInput').value
        };

        submitBtn.disabled = true;
        try {
            const data = await signupUser(payload);
            saveAuthSession(data.token, data.user);
            showFeedback(feedback, 'Account created! Redirecting to Kisan Setu...', false);
            setTimeout(() => {
                window.location.href = '/';
            }, 400);
        } catch (error) {
            showFeedback(feedback, error.message || 'Sign up failed.', true);
            submitBtn.disabled = false;
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    if (getAuthToken()) {
        // Allow user to switch accounts if they explicitly opened login/signup, no forced redirect.
    }
    initLoginPage();
    initSignupPage();
});
