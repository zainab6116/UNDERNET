const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const validateUuidParam = (req, res, next, value, name) => {
    if (!UUID_REGEX.test(value)) {
        return res.status(400).json({
            status: 'error',
            message: `Invalid ${name}`
        });
    }

    next();
};

module.exports = validateUuidParam;