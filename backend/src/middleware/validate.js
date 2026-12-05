
const validateSignup = (req, res, next) => {
    const { email, password, fullName } = req.body || {};

    if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        typeof fullName !== 'string'
    ) {
        return res.status(400).json({
            status: 'error',
            message: 'Name, email and password are required'
        });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = fullName.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
            status: 'error',
            message: 'Enter a valid email address'
        });
    }

    if (normalizedName.length < 2 || normalizedName.length > 100) {
        return res.status(400).json({
            status: 'error',
            message: 'Name must be between 2 and 100 characters'
        });
    }

    if (
        password.length < 12 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return res.status(400).json({
            status: 'error',
            message: 'Password must be at least 12 characters and no more than 72 bytes'
        });
    }

    req.body.email = normalizedEmail;
    req.body.fullName = normalizedName;

    next();
};

const validateLogin = (req, res, next) => {
    const { email, password } = req.body || {};

    if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !email.trim() ||
        !password
    ) {
        return res.status(400).json({
            status: 'error',
            message: 'Email and password are required'
        });
    }

    req.body.email = email.trim().toLowerCase();

    next();
};

const validateOrganization = (req, res, next) => {
    const { name } = req.body || {};

    if (typeof name !== 'string') {
        return res.status(400).json({
            status: 'error',
            message: 'Organization name is required'
        });
    }

    const normalizedName = name.trim();

    if (normalizedName.length < 2 || normalizedName.length > 100) {
        return res.status(400).json({
            status: 'error',
            message: 'Organization name must be between 2 and 100 characters'
        });
    }

    req.body.name = normalizedName;

    next();
};

module.exports = {
    validateSignup,
    validateLogin,
    validateOrganization
};
