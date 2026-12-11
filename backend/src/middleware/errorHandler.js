const multer = require('multer');

// Postgres error codes that are the client's fault, not the server's.
const PG_ERRORS = {
    '22P02': [400, 'Invalid input'],
    '23502': [400, 'A required field is missing'],
    '23503': [400, 'A referenced record does not exist'],
    '23505': [409, 'This record already exists'],
    '23514': [400, 'A value is not allowed']
};

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = err.statusCode || err.status || 500;
    let message = err.message;

    if (err instanceof multer.MulterError) {
        statusCode = 400;

        if (err.code === 'LIMIT_FILE_SIZE') {
            message = 'File cannot exceed 10 MB';
        } else if (err.code === 'LIMIT_FILE_COUNT') {
            message = 'Only one file can be uploaded at a time';
        } else {
            message = 'File upload error';
        }
    } else if (err.message === 'Unsupported file type') {
        statusCode = 400;
    } else if (err.type === 'entity.parse.failed') {
        statusCode = 400;
        message = 'Request body is not valid JSON';
    } else if (err.type === 'entity.too.large') {
        statusCode = 413;
        message = 'Request body is too large';
    } else if (err.code && PG_ERRORS[err.code]) {
        [statusCode, message] = PG_ERRORS[err.code];
    }

    if (statusCode >= 500) {
        console.error(`[${req.method} ${req.originalUrl}]`, err);
    }

    res.status(statusCode).json({
        status: 'error',
        message: statusCode >= 500 ? 'Internal server error' : message
    });
};

module.exports = errorHandler;
