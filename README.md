# 🌾 KisanSetu – AI-Powered Smart Farming Assistant

**KisanSetu** is an AI-powered agricultural assistance platform designed to help farmers access farming guidance, crop advisory, weather updates, market price information, and agricultural support through an interactive multilingual chatbot.

The platform combines AI-powered assistance with real-time weather information and a user-friendly interface to make agricultural information more accessible to farmers.

## 🌐 Live Demo

🚀 **[Open KisanSetu – Live Website](https://kisan-setu-n6w33gdtc-pathipatirabin-8348s-projects.vercel.app/)**

## 📌 Project Overview

Farmers often face challenges accessing reliable agricultural information, identifying crop-related problems, understanding weather conditions, and finding market price information.

KisanSetu aims to address these challenges through a centralized digital platform that provides:

- AI-powered agricultural assistance.
- Crop selection and cultivation guidance.
- Pest and disease management advice.
- Fertilizer recommendations.
- Weather updates and agricultural weather advisory.
- Market price information.
- Multilingual chatbot interaction.
- User authentication and chat history management.

## ✨ Key Features

### 🤖 AI-Powered Farming Chatbot
- Provides AI-generated responses to agriculture-related questions.
- Offers crop advisory and farming guidance.
- Supports farming-related image uploads for analysis.
- Helps farmers understand crop-related issues.

### 🌱 Crop Advisory
- Crop selection guidance.
- Pest control recommendations.
- Fertilizer guidance.
- Soil health information.
- General agricultural assistance.

### 🌦️ Weather Information
- Weather information using the OpenWeather API.
- Location-based weather assistance.
- Weather-related farming guidance.

### 💰 Market Price Information
- Provides agricultural market price information through the market prices module.

### 🌍 Multilingual Support

The application supports six languages:

- English
- Hindi
- Gujarati
- Tamil
- Telugu
- Bengali

### 🔐 User Authentication
- User registration and login.
- Authentication and session management.
- User profile and chat history support.
- Supabase-backed data storage.

### 📷 Image-Based Assistance
- Upload farming-related photographs.
- Capture photographs using a device camera.
- Submit images for AI-assisted agricultural analysis.

## 🛠️ Technology Stack

| Component | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| AI Integration | Google Gemini API |
| Database | Supabase |
| Weather API | OpenWeather API |
| Authentication | Express middleware, secure authentication tokens |
| Deployment | Vercel |
| Testing | Node.js Test Runner |
| Version Control | Git and GitHub |

## 🏗️ Project Architecture

```text
KisanSetu/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── app.js
│
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── login.html
│   └── signup.html
│
├── public/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── login.html
│   └── signup.html
│
├── tests/
│
├── app.js
├── package.json
├── package-lock.json
├── vercel.json
├── Dockerfile
├── .env.example
└── README.md
```

## ⚙️ Installation and Setup

Follow these steps to run KisanSetu locally.

### 1. Clone the Repository

```bash
git clone https://github.com/pathipati-rabin/KisanSetu.git
```

### 2. Navigate to the Project Directory

```bash
cd KisanSetu
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root directory using `.env.example` as a reference.

Configure the following variables:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

AUTH_SECRET=your_secure_random_secret

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

OPENWEATHER_API_KEY=your_openweather_api_key
WEATHERAPI_KEY=

PORT=3000
```

**Important:**
- Replace the placeholder values with your own API credentials.
- Never upload your `.env` file or expose secret API keys on GitHub.
- Keep service-role keys and authentication secrets on the server side.
- `.env.example` should contain placeholders only.

### 5. Start the Application

```bash
npm start
```

The application will run locally at:

```text
http://localhost:3000
```

## 🗄️ Database Configuration

KisanSetu uses Supabase for backend data storage.

The application uses the following database tables:

| Table | Purpose |
|---|---|
| `farmer_users` | Stores farmer account information |
| `chat_messages` | Stores chatbot conversation history |

Configure the Supabase project URL and service-role key through environment variables.

Keep database credentials private and never expose service-role keys in frontend code.

## 🔑 API Integrations

### Google Gemini API
Used for AI-powered agricultural conversations and image-assisted farming support.

### OpenWeather API
Used to retrieve weather information for agricultural advisory.

### Supabase
Used for database connectivity and persistent user-related data.

## 🧪 Testing

The project includes automated tests using the built-in Node.js test runner.

Run the tests with:

```bash
npm test
```

The test suite covers application functionality such as authentication, API behavior, chatbot instruction handling, image validation, and conversation history validation.

**Latest local test result: 8/8 tests passed.**

## 🚀 Deployment

KisanSetu is configured for deployment using Vercel.

Deployment setup includes:

1. Source code hosted on GitHub.
2. GitHub repository connected to Vercel.
3. Backend API deployed using Vercel Node.js functions.
4. Frontend static assets served through Vercel.
5. Supabase configured for persistent database storage.
6. Environment variables configured securely in Vercel project settings.

### Live Application

🌐 **[https://kisan-setu-n6w33gdtc-pathipatirabin-8348s-projects.vercel.app/]([https://kisan-setu-n6w33gdtc-pathipatirabin-8348s-projects.vercel.app/](https://kisan-setu-l30ry6n1q-pathipatirabin-8348s-projects.vercel.app/))**

## 🔮 Future Enhancements

- Improved AI-powered crop disease identification.
- More detailed regional agricultural recommendations.
- Expanded agricultural market information.
- Additional language support.
- Enhanced farmer dashboard and analytics.
- Improved mobile user experience.

## 🎯 Project Objective

The main objective of KisanSetu is to make agricultural information more accessible through technology by combining artificial intelligence, weather information, and digital farming assistance in one platform.

## 👨‍💻 Developer

**Rabin Pathipati**

B.Tech – Computer Science and Engineering

GitHub: [@pathipati-rabin](https://github.com/pathipati-rabin)

---

⭐ If you find this project useful, consider giving the repository a star!

**KisanSetu – Connecting Farmers with Smarter Agricultural Solutions. 🌾**
