# Kisan Setu — Smart Crop Advisory Portal

### Project Structure
- `frontend/index.html` — main chatbot portal (supports signed-in farmers & Guest mode)
- `frontend/login.html` — farmer sign-in page
- `frontend/signup.html` — farmer registration page
- `frontend/css/` — modular stylesheets (`variables.css`, `layout.css`, `chat.css`, `auth.css`, `style.css`)
- `frontend/js/i18n/` — language dictionaries (`en.js`, `hi.js`, `gu.js`, `ta.js`, `te.js`, `bn.js`, `index.js`)
- `frontend/js/services/` — API client, auth session storage, location detection, voice input
- `frontend/js/ui/` — chat rendering & structured Quick Advisory modules
- `frontend/js/pages/authPage.js` — login & signup page handler
- `frontend/js/app.js` — main chat controller
- `backend/config/env.js` — environment configuration
- `backend/routes/` — Express routes (`auth`, `chat`, `weather`, `market`, `location`)
- `backend/controllers/` — request handlers
- `backend/services/` — Gemini AI, OpenWeather, Nominatim, and JSON-backed Auth/Chat services
- `backend/middleware/` — bearer token auth middleware
- `backend/utils/` — password hashing/token crypto and JSON file storage
- `backend/data/prices.json` — regional sample crop prices
- `tests/` — automated `node:test` test suite (`auth.test.js`, `api.test.js`)

### Run
1. Install Node.js.
2. Run `npm install`.
3. Create `.env` using `.env.example` and add your `OPENWEATHER_API_KEY` and `GEMINI_API_KEY`.
4. Run `npm start` (or `npm test` to run tests).
5. Open `http://localhost:3000`.

API keys stay on the backend and are never exposed in frontend JavaScript.
