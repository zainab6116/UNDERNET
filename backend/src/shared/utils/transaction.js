const pool = require('../../config/db');

const runTransaction = async (callback) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        // A failed ROLLBACK must not hide the error that caused it.
        await client.query('ROLLBACK').catch((rollbackError) => {
            console.error('Rollback failed:', rollbackError.message);
        });
        throw error;
    } finally {
        client.release();
    }
};

module.exports = runTransaction;
