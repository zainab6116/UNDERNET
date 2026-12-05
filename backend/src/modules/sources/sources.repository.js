
const pool = require('../../config/db');

const createSource = async (investigationId, userId, data) => {
    const result = await pool.query(
        `INSERT INTO sources
         (investigation_id, title, source_type, url, publisher,
          published_at, notes, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
            investigationId,
            data.title,
            data.sourceType,
            data.url,
            data.publisher,
            data.publishedAt,
            data.notes,
            userId
        ]
    );

    return result.rows[0];
};

const listSources = async (investigationId) => {
    const result = await pool.query(
        `SELECT * FROM sources
         WHERE investigation_id = $1
         ORDER BY created_at DESC`,
        [investigationId]
    );

    return result.rows;
};

const findSourceById = async (investigationId, sourceId) => {
    const result = await pool.query(
        `SELECT * FROM sources
         WHERE investigation_id = $1 AND id = $2`,
        [investigationId, sourceId]
    );

    return result.rows[0] || null;
};

module.exports = {
    createSource,
    listSources,
    findSourceById
};
