require('./config/env');
const pool = require('./config/db');

const app = require('./app');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
    console.log(`UNDERNET server running on port ${PORT}`);
});

const shutdown = (signal) => {
    console.log(`${signal} received, shutting down…`);
    server.close(() => {
        pool.end().finally(() => process.exit(0));
    });
    // Force exit if connections refuse to close.
    setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
});
