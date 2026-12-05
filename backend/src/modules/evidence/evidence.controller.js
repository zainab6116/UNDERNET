const service = require('./evidence.service');
const uploadService = require('./evidenceUpload.service');
const downloadService = require('./evidenceDownload.service');

const createEvidence = async (req, res, next) => {
    try {
        const evidence = await service.createEvidence(
            req.investigation,
            req.investigationAccess,
            req.user,
            req.body
        );

        res.status(201).json({
            status: 'success',
            message: 'Evidence created successfully',
            evidence
        });
    } catch (error) {
        next(error);
    }
};

const listEvidence = async (req, res, next) => {
    try {
        const evidence = await service.listEvidence(req.investigation);

        res.status(200).json({
            status: 'success',
            evidence
        });
    } catch (error) {
        next(error);
    }
};

const getEvidence = async (req, res, next) => {
    try {
        const evidence = await service.getEvidence(
            req.investigation,
            req.params.evidenceId
        );

        res.status(200).json({
            status: 'success',
            evidence
        });
    } catch (error) {
        next(error);
    }
};

const archiveEvidence = async (req, res, next) => {
    try {
        const evidence = await service.archiveEvidence(
            req.investigation,
            req.investigationAccess,
            req.params.evidenceId,
            req.user
        );

        res.status(200).json({
            status: 'success',
            message: 'Evidence archived successfully',
            evidence
        });
    } catch (error) {
        next(error);
    }
};

const uploadEvidenceFile = async (req, res, next) => {
    try {
        if (!req.investigationAccess.canContribute) {
            const error = new Error('You do not have permission to upload evidence');
            error.statusCode = 403;
            throw error;
        }

        const evidence = await service.getEvidence(
            req.investigation,
            req.params.evidenceId
        );

        const version = await uploadService.uploadEvidenceFile(
            {
                ...evidence,
                organization_id: req.investigation.organization_id
            },
            req.user,
            req.file
        );

        res.status(201).json({
            status: 'success',
            message: 'Evidence file uploaded successfully',
            version
        });
    } catch (error) {
        next(error);
    }
};

const listEvidenceVersions = async (req, res, next) => {
    try {
        const evidence = await service.getEvidence(
            req.investigation,
            req.params.evidenceId
        );

        const versions = await uploadService.listEvidenceVersions(evidence.id);

        res.status(200).json({
            status: 'success',
            versions
        });
    } catch (error) {
        next(error);
    }
};

const downloadEvidenceFile = async (req, res, next) => {
    try {
        const link = await downloadService.getDownloadLink(
            req.investigation,
            req.params.evidenceId,
            req.params.versionId,
            req.user
        );

        res.status(200).json({
            status: 'success',
            download: link
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createEvidence,
    listEvidence,
    getEvidence,
    archiveEvidence,
    uploadEvidenceFile,
    listEvidenceVersions,
    downloadEvidenceFile
};