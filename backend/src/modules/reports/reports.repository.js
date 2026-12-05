const pool = require('../../config/db');

const createReport = async (investigationId, userId, title, content) => {
    const result = await pool.query(
        `INSERT INTO reports (investigation_id, title, content, created_by)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [investigationId, title, content, userId]
    );

    return result.rows[0];
};

const listReports = async (investigationId) => {
    const result = await pool.query(
        `SELECT id, title, status, created_by, finalized_at, created_at, updated_at
         FROM reports
         WHERE investigation_id = $1
         ORDER BY created_at DESC`,
        [investigationId]
    );

    return result.rows;
};

const findReport = async (investigationId, reportId) => {
    const result = await pool.query(
        `SELECT * FROM reports
         WHERE id = $1 AND investigation_id = $2`,
        [reportId, investigationId]
    );

    return result.rows[0];
};

const updateReport = async (reportId, title, content) => {
    const result = await pool.query(
        `UPDATE reports
         SET title = $1, content = $2, updated_at = NOW()
         WHERE id = $3 AND status = 'draft'
         RETURNING *`,
        [title, content, reportId]
    );

    return result.rows[0];
};

const finalizeReport = async (reportId) => {
    const result = await pool.query(
        `UPDATE reports
         SET status = 'finalized', finalized_at = NOW(), updated_at = NOW()
         WHERE id = $1 AND status = 'draft'
         RETURNING *`,
        [reportId]
    );

    return result.rows[0];
};

module.exports = {
    createReport,
    listReports,
    findReport,
    updateReport,
    finalizeReport
};