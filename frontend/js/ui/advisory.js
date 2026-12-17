import { getStrings } from '../i18n/index.js';
import { fetchWeather } from '../services/api.js';
import { addChatMessage, buildOptionsHTML } from './chat.js';

export const COMMON_CROPS = ['Wheat', 'Rice', 'Cotton', 'Potato', 'Onion', 'Soybean'];

export function generateWeatherPrecaution(weatherData, lang) {
    const res = getStrings(lang);
    const temp = weatherData.main.temp;
    const condition = weatherData.weather[0].main.toLowerCase();
    const wind = weatherData.wind.speed;
    const humidity = weatherData.main.humidity;

    if (condition.includes('rain') || condition.includes('thunderstorm') || condition.includes('drizzle')) {
        return res.precaution_rain;
    }
    if (temp > 35) return res.precaution_hot;
    if (wind > 10) return res.precaution_wind;
    if (humidity > 85) return res.precaution_humidity;
    if (condition.includes('clear')) return res.precaution_clear;
    return res.precaution_default;
}

export async function renderWeatherAdvisory({ chatContainer, language, lat, lon, location, onAskAi }) {
    const res = getStrings(language);
    if ((lat == null || lon == null) && !location) {
        addChatMessage(chatContainer, res.weather_error, 'bot');
        return;
    }
    try {
        const data = await fetchWeather(lat, lon, location);
        const temp = Math.round(data.main.temp);
        const description = data.weather[0].description;
        const humidity = data.main.humidity;
        const wind = data.wind.speed;

        const report = res.weather_report
            .replace('{location}', data.name)
            .replace('{temp}', temp)
            .replace('{description}', description)
            .replace('{humidity}', humidity)
            .replace('{wind}', wind);
        addChatMessage(chatContainer, report, 'bot', true);

        const aiPrompt = `Current live weather in ${data.name} is ${temp}°C, ${description}, humidity ${humidity}%, wind ${wind} m/s. Give only 2-3 short farming precautions for today's weather.`;
        const aiSuccess = await onAskAi(aiPrompt, { skipCache: true, historyLabel: `Weather advisory for ${data.name}` });
        if (!aiSuccess) {
            const fallback = generateWeatherPrecaution(data, language);
            if (fallback) {
                addChatMessage(chatContainer, `<b>${res.precaution_title}</b> ${fallback}`, 'bot', true);
            }
        }
    } catch (error) {
        console.error('Error fetching weather data:', error);
        addChatMessage(chatContainer, res.weather_error, 'bot');
    }
}

export function showMarketCropOptions({ chatContainer, language, onAwaitCrop }) {
    const res = getStrings(language);
    onAwaitCrop(true);
    addChatMessage(
        chatContainer,
        buildOptionsHTML({ question: res.ask_crop_price, options: COMMON_CROPS }, 'crop-price-option', 'market-price'),
        'bot',
        true
    );
}

export function buildSoilPrompt(language, type, conversationFlow, location) {
    const res = getStrings(language);
    const options = res['soil-types'].options;
    const matched = options.find(opt => opt.toLowerCase() === type.toLowerCase()) || type;
    const locSuffix = location ? ` in ${location}` : '';

    if (conversationFlow === 'fertilizerGuidance') {
        return {
            matched,
            prompt: `My farm has ${matched} soil${locSuffix}. In 3 short bullet points, what fertilizer and organic manure should I use?`
        };
    }

    return {
        matched,
        prompt: `My farm has ${matched} soil${locSuffix}. In 3 short bullet points, name the best crops to grow and the right season.`
    };
}

export function buildPestPrompt(language, type, location) {
    const res = getStrings(language);
    const options = res['common-pests'].options;
    const matched = options.find(opt => opt.toLowerCase() === type.toLowerCase()) || type;
    const locSuffix = location ? ` in ${location}` : '';

    return {
        matched,
        prompt: `I am dealing with ${matched} on my crops${locSuffix}. In 3 short bullet points, give the best control method.`
    };
}

export function buildSoilHealthPrompt(topic, location) {
    const locSuffix = location ? ` in ${location}` : '';
    return `In 3 short bullet points, explain how to improve "${topic}" in farm soil${locSuffix}.`;
}

export function buildMarketPricePrompt(cropName, location) {
    const locSuffix = location ? ` in ${location}` : ' in India';
    return `In 2-3 short lines, give the typical mandi / MSP price range (in INR per quintal) for ${cropName}${locSuffix} and note that daily mandi rates vary.`;
}
