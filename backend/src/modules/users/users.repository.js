
const pool = require('../../config/db');

const findProfileByUserId = async (userId) => {
    const result = await pool.query(
        `SELECT
            u.id,
            u.email,
            u.status,
            p.full_name,
            p.avatar_url,
            p.bio,
            p.created_at
         FROM users u
         JOIN user_profiles p ON p.user_id = u.id
         WHERE u.id = $1`,
        [userId]
    );

    return result.rows[0];
};

const updateProfile = async (userId, { fullName, bio }) => {
    const result = await pool.query(
        `UPDATE user_profiles
         SET full_name = $1,
             bio = $2,
             updated_at = NOW()
         WHERE user_id = $3
         RETURNING full_name, avatar_url, bio, updated_at`,
        [fullName, bio, userId]
    );

    return result.rows[0];
};

module.exports = {
    findProfileByUserId,
    updateProfile
};
