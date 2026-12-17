
const { generateFarmingReply } = require('../services/gemini.service');
const { appendUserChat } = require('../services/auth.service');

async function postChat(req, res) {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const image = req.body?.image || null;

    const language = typeof req.body?.language === 'string'
        ? req.body.language
        : (req.user?.language || 'en');

    const location = typeof req.body?.location === 'string'
        ? req.body.location.trim().slice(0, 120)
        : (req.user?.location || '');

    const history = req.body?.history;

    if (!message && !image) {
        return res.status(400).json({ error: 'Message or photo is required.' });
    }

    if (message.length > 2000) {
        return res.status(400).json({ error: 'Message is too long (max 2000 characters).' });
    }

    try {
        const reply = await generateFarmingReply({
            message,
            language,
            location,
            history,
            farmerProfile: req.user,
            image
        });

        if (req.user) {
            const storedUserText = image
                ? `[Photo attached] ${message || 'Photo verification report'}`
                : message;

            await appendUserChat(req.user.id, storedUserText, reply);
        }

        return res.json({ reply });
    } catch (error) {
        console.error('Chat request error:', error);

        return res.status(error.statusCode || 502).json({
            error: error.message || 'Could not process your chat request.'
        });
    }
}

module.exports = { postChat };
