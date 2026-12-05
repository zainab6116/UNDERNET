const multer = require('multer');

const errorHandler = (err, req, res, next) => {
    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    let statusCode = err.statusCode || 500;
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
        message = 'Unsupported file type';
    }

    res.status(statusCode).json({
        status: 'error',
        message: statusCode === 500
            ? 'Internal server error'
            : message
    });
};

module.exports = errorHandler;