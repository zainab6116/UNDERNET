
const authRepository = require('../modules/auth/auth.repository');

const requireAuth = async (req, res, next) => {
    try {
        if (!req.session || !req.session.userId) {
            return res.status(401).json({
                status: 'error',
                message: 'Authentication required'
            });
        }

        const user = await authRepository.findUserById(
            req.session.userId
        );

        if (!user || user.status !== 'active') {
            return req.session.destroy((error) => {
                if (error) return next(error);

                res.clearCookie('connect.sid');

                return res.status(401).json({
                    status: 'error',
                    message: 'Authentication required'
                });
            });
        }

        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = requireAuth;
