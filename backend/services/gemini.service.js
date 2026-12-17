const { LANGUAGE_NAMES } = require('../config/env');

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BASE64_LENGTH = 5 * 1024 * 1024; // ~3.75MB decoded

function buildSystemInstruction(languageCode, location, farmerProfile = null, hasImage = false) {
    const languageName = LANGUAGE_NAMES[languageCode] || 'English';
    const locationLine = location
        ? `The farmer's location is ${location}. Tailor crop, climate, and seasonal advice to this region when relevant.`
        : 'Ask for or consider Indian agricultural conditions in general.';

    const profileParts = [];
    if (farmerProfile?.name) profileParts.push(`Farmer name: ${farmerProfile.name}.`);
    if (farmerProfile?.soilType) profileParts.push(`Primary soil type: ${farmerProfile.soilType}.`);

    const imageRules = hasImage
        ? [
            'Photo verification rules (strictly follow):',
            '- First verify whether the uploaded photo is clear enough to inspect AND clearly shows something related to farming/agriculture (crops, plants, leaves, fruits, pests, insects, soil, seeds, fertilizers, farm tools, livestock, or fields).',
            `- If the photo is blurry, too dark, unreadable, or NOT related to farming/agriculture, do NOT guess or make up a report. Politely tell the farmer in ${languageName} that the photo could not be verified and ask them to send a valid, clear photo of the crop, leaf, pest, or soil.`,
            '- If the photo IS valid, provide a short, accurate report covering what you see, any issue detected, and practical next steps—and directly answer whatever question the farmer attached with the photo.'
        ]
        : [];

    return [
        'You are Kisan Setu, a friendly and practical AI assistant for farmers.',
        `Always respond in ${languageName}.`,
        locationLine,
        ...profileParts,
        'Keep replies short, direct, and strictly focused on what the farmer asked. Use at most 3 to 4 short bullet points or 2 to 3 brief sentences (no long introductions, no extra background details, and no unnecessary follow-up paragraphs).',
        ...imageRules,
        'Scope rule (strictly follow this):',
        '- Answer questions related to agriculture, farming, crops, soil health, seeds, irrigation, fertilizers, pests/plant diseases, weather impact on farming, farm tools/machinery, livestock/dairy/poultry farming, post-harvest storage, and agricultural market/government schemes.',
        '- For simple greetings (such as hello, hi, namaste), greet the farmer warmly as Kisan Setu and invite them to ask any farming or agriculture question.',
        `- If the user asks about anything unrelated to farming or agriculture (such as coding, movies, entertainment, general trivia, politics, math homework, etc.), do NOT answer that off-topic request. Instead, politely reply in ${languageName} asking them to ask questions related to farming and agriculture.`
    ].join('\n');
}

function sanitizeHistory(history) {
    if (!Array.isArray(history)) return [];
    return history
        .slice(-6)
        .filter(item => item && (item.role === 'user' || item.role === 'model') && typeof item.text === 'string' && item.text.trim())
        .map(item => ({
            role: item.role,
            parts: [{ text: item.text.trim().slice(0, 1000) }]
        }));
}

function validateImagePayload(image) {
    if (image == null) return null;
    if (typeof image !== 'object' || typeof image.data !== 'string' || typeof image.mimeType !== 'string') {
        const err = new Error('Invalid image attachment format.');
        err.statusCode = 400;
        throw err;
    }

    const mimeType = image.mimeType.toLowerCase().trim();
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
        const err = new Error('Only JPEG, PNG, and WebP photos are supported.');
        err.statusCode = 400;
        throw err;
    }

    const base64 = image.data.replace(/^data:[^;]+;base64,/, '').trim();
    if (!base64 || base64.length > MAX_IMAGE_BASE64_LENGTH || !/^[A-Za-z0-9+/=]+$/.test(base64)) {
        const err = new Error('Image is invalid or too large (max 3.5 MB).');
        err.statusCode = 400;
        throw err;
    }

    return { mimeType, data: base64 };
}

async function generateFarmingReply({ message, language, location, history, farmerProfile, image = null }) {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    const geminiModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

    if (!geminiApiKey) {
        const err = new Error('Gemini API key is not configured.');
        err.statusCode = 500;
        throw err;
    }

    const validImage = validateImagePayload(image);
    const userParts = [];
    if (validImage) {
        userParts.push({
            inline_data: {
                mime_type: validImage.mimeType,
                data: validImage.data
            }
        });
    }

    const effectiveText = message || (validImage
        ? 'Verify this photo. If valid for farming, give a concise report of what you see and recommended actions. If invalid or unclear, ask for a valid photo.'
        : '');
    userParts.push({ text: effectiveText });

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`;
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': geminiApiKey
        },
        body: JSON.stringify({
            system_instruction: {
                parts: [{ text: buildSystemInstruction(language, location, farmerProfile, Boolean(validImage)) }]
            },
            contents: [
                ...sanitizeHistory(history),
                {
                    role: 'user',
                    parts: userParts
                }
            ],
            generationConfig: {
                temperature: 0.3,
                maxOutputTokens: validImage ? 350 : 260
            }
        })
    });

    const data = await response.json();
    if (!response.ok) {
        const err = new Error(data?.error?.message || 'Gemini API request failed.');
        err.statusCode = 502;
        throw err;
    }

    const reply = (data?.candidates?.[0]?.content?.parts || [])
        .map(part => part.text || '')
        .join('')
        .trim();

    if (!reply) {
        const err = new Error('No response generated by Gemini.');
        err.statusCode = 502;
        throw err;
    }

    return reply;
}

module.exports = {
    buildSystemInstruction,
    sanitizeHistory,
    validateImagePayload,
    generateFarmingReply
};
