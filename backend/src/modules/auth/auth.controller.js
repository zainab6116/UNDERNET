const authService = require('./auth.service');
const { logEvent } = require('../audit/audit.repository');

const signup = async (req, res, next) => {
    try {
        const user = await authService.signup(req.body);

        await logEvent({
            actorId: user.id,
            actorLabel: user.email,
            eventType: 'auth.signup',
            details: { ip: req.ip }
        });

        res.status(201).json({
            status: 'success',
            message: 'Account created successfully',
            user
        });
    } catch (error) {
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const user = await authService.login(req.body);

        req.session.regenerate((error) => {
            if (error) return next(error);

            req.session.userId = user.id;

            req.session.save((error) => {
                if (error) return next(error);

                logEvent({
                    actorId: user.id,
                    actorLabel: user.email,
                    eventType: 'auth.login_success',
                    details: { ip: req.ip }
                });

                res.status(200).json({
                    status: 'success',
                    message: 'Login successful',
                    user
                });
            });
        });
    } catch (error) {
        if (error.statusCode === 401) {
            await logEvent({
                actorLabel: req.body.email,
                eventType: 'auth.login_failed',
                details: { ip: req.ip }
            });
        }

        next(error);
    }
};

const logout = async (req, res, next) => {
    await logEvent({
        actorId: req.user.id,
        actorLabel: req.user.email,
        eventType: 'auth.logout',
        details: { ip: req.ip }
    });

    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie('connect.sid');

        res.status(200).json({
            status: 'success',
            message: 'Logged out successfully'
        });
    });
};

const getMe = (req, res) => {
    res.status(200).json({
        status: 'success',
        user: req.user
    });
};

module.exports = {
    signup,
    login,
    logout,
    getMe
};