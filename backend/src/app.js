const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const sessionConfig = require('./config/session');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    credentials: true
}));

app.use(express.json());
app.use(sessionConfig);

app.use('/api/v1', routes);

// If the frontend has been built, serve it from this same server.
const distDir = path.join(__dirname, '../../frontend/dist');

if (fs.existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir));
    app.get(/^\/(?!api\/).*/, (req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
    });
} else {
    app.get('/', (req, res) => {
        res.send('UNDERNET server is running!');
    });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;