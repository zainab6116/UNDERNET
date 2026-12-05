const httpError = require('../shared/errors/httpError');

const startsWith = (buffer, bytes) =>
    buffer.length >= bytes.length && bytes.every((b, i) => buffer[i] === b);

const SIGNATURES = {
    '.pdf': [0x25, 0x50, 0x44, 0x46, 0x2d],
    '.png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    '.jpg': [0xff, 0xd8, 0xff],
    '.jpeg': [0xff, 0xd8, 0xff]
};

const validateEvidenceFile = (req, res, next) => {
    try {
        if (!req.file) throw httpError('File is required', 400);

        const buffer = req.file.buffer;

        if (!buffer || buffer.length === 0) {
            throw httpError('File is empty', 400);
        }

        const name = req.file.originalname.toLowerCase();
        const extension = name.slice(name.lastIndexOf('.'));

        if (SIGNATURES[extension]) {
            if (!startsWith(buffer, SIGNATURES[extension])) {
                throw httpError('File contents do not match its type', 400);
            }
        } else if (extension === '.txt' || extension === '.csv') {
            if (buffer.includes(0x00)) {
                throw httpError('Text file contains invalid data', 400);
            }

            try {
                new TextDecoder('utf-8', { fatal: true }).decode(buffer);
            } catch {
                throw httpError('Text file must be valid UTF-8', 400);
            }
        } else {
            throw httpError('Unsupported file type', 400);
        }

        next();
    } catch (error) {
        next(error);
    }
};

module.exports = validateEvidenceFile;