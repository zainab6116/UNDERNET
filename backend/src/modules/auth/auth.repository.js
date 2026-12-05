
const pool = require('../../config/db');

const findUserByEmail = async (email) => {
    const result = await pool.query(
        'SELECT id, email, password_hash, status FROM users WHERE LOWER(email) = LOWER($1)',
        [email]
    );

    return result.rows[0];
};

const findUserById = async (id) => {
    const result = await pool.query(
        'SELECT id, email, status FROM users WHERE id = $1',
        [id]
    );

    return result.rows[0];
};

const createUser = async (email, passwordHash, fullName) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const userResult = await client.query(
            `INSERT INTO users (email, password_hash)
             VALUES ($1, $2)
             RETURNING id, email, status`,
            [email, passwordHash]
        );

        const user = userResult.rows[0];

        await client.query(
            `INSERT INTO user_profiles (user_id, full_name)
             VALUES ($1, $2)`,
            [user.id, fullName]
        );

        await client.query('COMMIT');

        return user;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

module.exports = {
    findUserByEmail,
    findUserById,
    createUser
};
