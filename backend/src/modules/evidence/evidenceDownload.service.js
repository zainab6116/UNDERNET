const httpError = require('../../shared/errors/httpError');
const repository = require('./evidence.repository');
const { logEvent } = require('../audit/audit.repository');
const storage = require('../../config/storage');

const BUCKET = 'evidence';
const LINK_SECONDS = 60;

const getDownloadLink = async (investigation, evidenceId, versionId, user) => {
    const version = await repository.findVersionForDownload(
        investigation.id,
        evidenceId,
        versionId
    );

    if (!version) throw httpError('File version not found', 404);

    if (version.scan_status === 'infected') {
        throw httpError('This file is blocked', 403);
    }

    const { data, error } = await storage.storage
        .from(BUCKET)
        .createSignedUrl(version.storage_key, LINK_SECONDS, {
            download: version.original_filename
        });

    if (error || !data) {
        console.error('Signed URL failed:', error);
        throw httpError('Could not create download link', 500);
    }

    await logEvent({
        actorId: user.id,
        actorLabel: user.email,
        organizationId: investigation.organization_id,
        investigationId: investigation.id,
        eventType: 'evidence.file_downloaded',
        details: { evidenceId, versionId }
    });

    return {
        url: data.signedUrl,
        expiresInSeconds: LINK_SECONDS,
        filename: version.original_filename
    };
};

module.exports = { getDownloadLink };