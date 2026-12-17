const express = require('express');
const path = require('path');
const { FRONTEND_DIR } = require('./config/env');

const authRoutes = require('./routes/auth.routes');
const chatRoutes = require('./routes/chat.routes');
const weatherRoutes = require('./routes/weather.routes');
const marketRoutes = require('./routes/market.routes');
const locationRoutes = require('./routes/location.routes');

const app = express();

app.use(express.json({ limit: '6mb' }));

if (process.env.VERCEL !== '1') {
    app.use(express.static(FRONTEND_DIR));
}

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/market-prices', marketRoutes);
app.use('/api/location', locationRoutes);

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'kisan-setu' });
});

// Local frontend fallback must come after API routes.
if (process.env.VERCEL !== '1') {
    app.get('*', (req, res) => {
        res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
    });
}

module.exports = app;
