const pool = require('../../config/db');

const TARGET_TABLES = {
    evidence: 'evidence',
    report: 'reports',
    timeline_event: 'timeline_events',
    relationship: 'relationships'
};

const targetExists = async (investigationId, targetType, targetId) => {
    const table = TARGET_TABLES[targetType];

    const result = await pool.query(
        `SELECT 1 FROM ${table} WHERE id = $1 AND investigation_id = $2`,
        [targetId, investigationId]
    );

    return result.rowCount > 0;
};

const findReviewerMember = async (investigationId, userId) => {
    const result = await pool.query(
        `SELECT role, status FROM investigation_members
         WHERE investigation_id = $1 AND user_id = $2`,
        [investigationId, userId]
    );

    return result.rows[0];
};

const findPending = async (investigationId, targetType, targetId, reviewerId) => {
    const result = await pool.query(
        `SELECT id FROM reviews
         WHERE investigation_id = $1 AND target_type = $2
           AND target_id = $3 AND reviewer_id = $4 AND status = 'pending'`,
        [investigationId, targetType, targetId, reviewerId]
    );

    return result.rows[0];
};

const createReview = async (investigationId, targetType, targetId, reviewerId) => {
    const result = await pool.query(
        `INSERT INTO reviews (investigation_id, target_type, target_id, reviewer_id)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [investigationId, targetType, targetId, reviewerId]
    );

    return result.rows[0];
};

const listReviews = async (investigationId, status) => {
    const result = await pool.query(
        `SELECT r.id, r.target_type, r.target_id, r.status, r.comments,
                r.reviewed_at, r.created_at, r.reviewer_id,
                u.email AS reviewer_email
         FROM reviews r
         JOIN users u ON u.id = r.reviewer_id
         WHERE r.investigation_id = $1
           AND ($2::text IS NULL OR r.status = $2)
         ORDER BY r.created_at DESC`,
        [investigationId, status]
    );

    return result.rows;
};

const findReview = async (investigationId, reviewId) => {
    const result = await pool.query(
        `SELECT r.*, u.email AS reviewer_email
         FROM reviews r
         JOIN users u ON u.id = r.reviewer_id
         WHERE r.id = $1 AND r.investigation_id = $2`,
        [reviewId, investigationId]
    );

    return result.rows[0];
};

const decideReview = async (reviewId, status, comments) => {
    const result = await pool.query(
        `UPDATE reviews
         SET status = $1, comments = $2, reviewed_at = NOW()
         WHERE id = $3 AND status = 'pending'
         RETURNING *`,
        [status, comments, reviewId]
    );

    return result.rows[0];
};

module.exports = {
    TARGET_TABLES,
    targetExists,
    findReviewerMember,
    findPending,
    createReview,
    listReviews,
    findReview,
    decideReview
};