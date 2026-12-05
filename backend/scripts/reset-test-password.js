require('../src/config/env');

const bcrypt = require('bcrypt');
const pool = require('../src/config/db');

const resetPassword = async () => {
    const email = process.env.TEST_EMAIL;
    const password = process.env.NEW_TEST_PASSWORD;

    if (!email || !password) {
        throw new Error('TEST_EMAIL or NEW_TEST_PASSWORD is missing');
    }

    if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error('Password must be at least 12 characters and at most 72 bytes');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
        `UPDATE users
         SET password_hash = $1
         WHERE LOWER(email) = LOWER($2)
         RETURNING id, email`,
        [passwordHash, email]
    );

    if (result.rowCount === 0) {
        throw new Error('Test account was not found');
    }

    console.log('Test account password reset successfully.');
    console.log('Account:', result.rows[0].email);
};

resetPassword()
    .catch(error => {
        console.error('Password reset failed:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await pool.end();
    });