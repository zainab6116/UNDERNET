
const pool = require('../../config/db');
const runTransaction = require('../../shared/utils/transaction');
const createEvidence = async (investigationId, userId, data) => {
    const result = await pool.query(
        `INSERT INTO evidence
         (investigation_id, source_id, title, description, created_by)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
            investigationId,
            data.sourceId || null,
            data.title,
            data.description || null,
            userId
        ]
    );

    return result.rows[0];
};

const listEvidence = async (investigationId) => {
    const result = await pool.query(
        `SELECT * FROM evidence
         WHERE investigation_id = $1
         ORDER BY created_at DESC`,
        [investigationId]
    );

    return result.rows;
};

const findEvidenceById = async (investigationId, evidenceId) => {
    const result = await pool.query(
        `SELECT * FROM evidence
         WHERE investigation_id = $1 AND id = $2`,
        [investigationId, evidenceId]
    );

    return result.rows[0] || null;
};

const archiveEvidence = async (investigationId, evidenceId) => {
    const result = await pool.query(
        `UPDATE evidence
         SET status = 'archived', updated_at = NOW()
         WHERE investigation_id = $1 AND id = $2
         RETURNING *`,
        [investigationId, evidenceId]
    );

    return result.rows[0] || null;
};
const createEvidenceVersion = async (evidenceId, userId, data) => {
    return runTransaction(async (client) => {
        await client.query(
            `SELECT id FROM evidence WHERE id = $1 FOR UPDATE`,
            [evidenceId]
        );

        const versionResult = await client.query(
            `SELECT COALESCE(MAX(version_number), 0) + 1 AS next_version
             FROM evidence_versions
             WHERE evidence_id = $1`,
            [evidenceId]
        );

        const versionNumber = versionResult.rows[0].next_version;

        const result = await client.query(
            `INSERT INTO evidence_versions
             (evidence_id, version_number, storage_key, original_filename,
              mime_type, file_size, sha256_hash, uploaded_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                evidenceId,
                versionNumber,
                data.storageKey,
                data.originalFilename,
                data.mimeType,
                data.fileSize,
                data.sha256Hash,
                userId
            ]
        );

        return result.rows[0];
    });
};

const listEvidenceVersions = async (evidenceId) => {
    const result = await pool.query(
        `SELECT * FROM evidence_versions
         WHERE evidence_id = $1
         ORDER BY version_number DESC`,
        [evidenceId]
    );

    return result.rows;
};

const findVersionForDownload = async (investigationId, evidenceId, versionId) => {
    const result = await pool.query(
        `SELECT ev.id, ev.storage_key, ev.original_filename,
                ev.version_number, ev.scan_status
         FROM evidence_versions ev
         JOIN evidence e ON e.id = ev.evidence_id
         WHERE ev.id = $1
           AND e.id = $2
           AND e.investigation_id = $3`,
        [versionId, evidenceId, investigationId]
    );

    return result.rows[0];
};

module.exports = {
    createEvidence,
    listEvidence,
    findEvidenceById,
    archiveEvidence,
    createEvidenceVersion,
    listEvidenceVersions,
    findVersionForDownload
};

