
const multer = require('multer');

const allowedTypes = {
    'application/pdf': ['.pdf'],
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'text/plain': ['.txt'],
    'text/csv': ['.csv']
};

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    },
    fileFilter: (req, file, callback) => {
        const extensions = allowedTypes[file.mimetype];

        if (!extensions) {
            return callback(new Error('Unsupported file type'));
        }

        const extension = file.originalname
            .slice(file.originalname.lastIndexOf('.'))
            .toLowerCase();

        if (!extensions.includes(extension)) {
            return callback(new Error('Unsupported file type'));
        }

        callback(null, true);
    }
});

module.exports = upload;
