const crypto = require('crypto');
const path = require('path');
const { randomUUID } = require('crypto');

const supabase = require('../../config/storage');
const httpError = require('../../shared/errors/httpError');
const repository = require('./evidence.repository');
const { logEvent } = require('../audit/audit.repository');

const uploadEvidenceFile = async (evidence, user, file) => {
    if (!file) {
        throw httpError('File is required', 400);
    }

    if (evidence.status !== 'active') {
        throw httpError('Cannot upload files to archived evidence', 400);
    }

    const sha256Hash = crypto
        .createHash('sha256')
        .update(file.buffer)
        .digest('hex');

    const extension = path.extname(file.originalname).toLowerCase();
    const storageKey = `${evidence.investigation_id}/${evidence.id}/${randomUUID()}${extension}`;

    const { error: uploadError } = await supabase.storage
        .from('evidence')
        .upload(storageKey, file.buffer, {
            contentType: file.mimetype,
            upsert: false
        });

    if (uploadError) {
        throw httpError('File upload failed', 500);
    }

    try {
        const version = await repository.createEvidenceVersion(
            evidence.id,
            user.id,
            {
                storageKey,
                originalFilename: path.basename(file.originalname),
                mimeType: file.mimetype,
                fileSize: file.size,
                sha256Hash
            }
        );

        await logEvent({
            actorId: user.id,
            actorLabel: user.email,
            organizationId: evidence.organization_id,
            investigationId: evidence.investigation_id,
            eventType: 'evidence.file_uploaded',
            details: {
                evidenceId: evidence.id,
                versionId: version.id,
                versionNumber: version.version_number,
                sha256Hash
            }
        });

        return version;
    } catch (error) {
        await supabase.storage
            .from('evidence')
            .remove([storageKey]);

        throw error;
    }
};

const listEvidenceVersions = async (evidenceId) => {
    return repository.listEvidenceVersions(evidenceId);
};

module.exports = {
    uploadEvidenceFile,
    listEvidenceVersions
};