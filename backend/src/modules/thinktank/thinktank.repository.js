const pool = require('../../config/db');
const runTransaction = require('../../shared/utils/transaction');

const createDiscussion = (investigationId, userId, title, body) =>
    runTransaction(async (client) => {
        const result = await client.query(
            `INSERT INTO discussions (investigation_id, title, created_by)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [investigationId, title, userId]
        );

        const discussion = result.rows[0];

        await client.query(
            `INSERT INTO discussion_posts (discussion_id, author_id, body)
             VALUES ($1, $2, $3)`,
            [discussion.id, userId, body]
        );

        return discussion;
    });

const listDiscussions = async (investigationId) => {
    const result = await pool.query(
        `SELECT d.id, d.title, d.created_at, d.updated_at,
                u.email AS created_by_email,
                COUNT(p.id)::int AS post_count,
                MAX(p.created_at) AS last_post_at
         FROM discussions d
         JOIN users u ON u.id = d.created_by
         LEFT JOIN discussion_posts p ON p.discussion_id = d.id
         WHERE d.investigation_id = $1
         GROUP BY d.id, u.email
         ORDER BY COALESCE(MAX(p.created_at), d.created_at) DESC`,
        [investigationId]
    );

    return result.rows;
};

const findDiscussion = async (investigationId, discussionId) => {
    const result = await pool.query(
        `SELECT d.id, d.title, d.created_by, d.created_at, d.updated_at,
                u.email AS created_by_email
         FROM discussions d
         JOIN users u ON u.id = d.created_by
         WHERE d.id = $1 AND d.investigation_id = $2`,
        [discussionId, investigationId]
    );

    return result.rows[0];
};

const listPosts = async (discussionId) => {
    const result = await pool.query(
        `SELECT p.id, p.body, p.author_id, u.email AS author_email, p.created_at
         FROM discussion_posts p
         JOIN users u ON u.id = p.author_id
         WHERE p.discussion_id = $1
         ORDER BY p.created_at ASC`,
        [discussionId]
    );

    return result.rows;
};

const createPost = (discussionId, userId, body) =>
    runTransaction(async (client) => {
        const result = await client.query(
            `INSERT INTO discussion_posts (discussion_id, author_id, body)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [discussionId, userId, body]
        );

        await client.query(
            'UPDATE discussions SET updated_at = NOW() WHERE id = $1',
            [discussionId]
        );

        return result.rows[0];
    });

module.exports = {
    createDiscussion,
    listDiscussions,
    findDiscussion,
    listPosts,
    createPost
};