
const usersRepository = require('./users.repository');

const getProfile = async (userId) => {
    const profile = await usersRepository.findProfileByUserId(userId);

    if (!profile) {
        const error = new Error('User profile not found');
        error.statusCode = 404;
        throw error;
    }

    return profile;
};

const updateProfile = async (userId, data) => {
    if (!data || typeof data.fullName !== 'string') {
        const error = new Error('Full name is required');
        error.statusCode = 400;
        throw error;
    }

    if (
        data.bio !== undefined &&
        data.bio !== null &&
        typeof data.bio !== 'string'
    ) {
        const error = new Error('Bio must be text');
        error.statusCode = 400;
        throw error;
    }

    const fullName = data.fullName.trim();
    const bio = data.bio?.trim() || null;

    if (fullName.length < 2 || fullName.length > 100) {
        const error = new Error('Name must be between 2 and 100 characters');
        error.statusCode = 400;
        throw error;
    }

    if (bio && bio.length > 500) {
        const error = new Error('Bio cannot exceed 500 characters');
        error.statusCode = 400;
        throw error;
    }

    const updatedProfile = await usersRepository.updateProfile(userId, {
        fullName,
        bio
    });

    if (!updatedProfile) {
        const error = new Error('User profile not found');
        error.statusCode = 404;
        throw error;
    }

    return updatedProfile;
};

module.exports = {
    getProfile,
    updateProfile
};
