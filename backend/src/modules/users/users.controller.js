
const usersService = require('./users.service');

const getProfile = async (req, res, next) => {
    try {
        const profile = await usersService.getProfile(req.user.id);

        res.status(200).json({
            status: 'success',
            profile
        });
    } catch (error) {
        next(error);
    }
};

const updateProfile = async (req, res, next) => {
    try {
        const profile = await usersService.updateProfile(
            req.user.id,
            req.body
        );

        res.status(200).json({
            status: 'success',
            message: 'Profile updated successfully',
            profile
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProfile,
    updateProfile
};
