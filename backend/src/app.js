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

app.get('/', (req, res) => {
    res.send('UNDERNET server is running!');
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;