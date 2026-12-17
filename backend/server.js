const { PORT } = require('./config/env');
const app = require('./app');

if (require.main === module) {
    app.listen(PORT, () => console.log(`Kisan Setu running at http://localhost:${PORT}`));
}

module.exports = app;
