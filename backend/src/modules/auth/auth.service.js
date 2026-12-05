
const bcrypt = require('bcrypt');
const authRepository = require('./auth.repository');

const signup = async ({ email, password, fullName }) => {
    const existingUser = await authRepository.findUserByEmail(email);

    if (existingUser) {
        const error = new Error('Email is already registered');
        error.statusCode = 409;
        throw error;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    try {
        return await authRepository.createUser(
            email,
            passwordHash,
            fullName
        );
    } catch (error) {
        if (error.code === '23505') {
            const conflictError = new Error('Email is already registered');
            conflictError.statusCode = 409;
            throw conflictError;
        }

        throw error;
    }
};

const login = async ({ email, password }) => {
    const user = await authRepository.findUserByEmail(email);

    if (!user || user.status !== 'active') {
        const error = new Error('Invalid email or password');
        error.statusCode = 401;
        throw error;
    }

    const passwordMatches = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordMatches) {
        const error = new Error('Invalid email or password');
        error.statusCode = 401;
        throw error;
    }

    return {
        id: user.id,
        email: user.email
    };
};

module.exports = {
    signup,
    login
};
