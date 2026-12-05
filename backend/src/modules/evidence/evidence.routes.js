const express = require('express');
const controller = require('./evidence.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');
const upload = require('../../middleware/upload');
const validateEvidenceFile = require('../../middleware/validateEvidenceFile');


const requireContribute = (req, res, next) => {
    if (!req.investigationAccess.canContribute) {
        return res.status(403).json({
            status: 'error',
            message: 'You do not have permission to upload evidence'
        });
    }

    if (req.investigation.status !== 'active') {
        return res.status(400).json({
            status: 'error',
            message: 'This investigation is not active'
        });
    }

    next();
};

const router = express.Router();

router.use(requireAuth);

router.param('investigationId', validateUuidParam);
router.param('evidenceId', validateUuidParam);
router.param('versionId', validateUuidParam);

router.get(
    '/investigations/:investigationId/evidence/:evidenceId/versions/:versionId/download',
    requireInvestigationAccess,
    controller.downloadEvidenceFile
);

router.post(
    '/investigations/:investigationId/evidence',
    requireInvestigationAccess,
    controller.createEvidence
);

router.get(
    '/investigations/:investigationId/evidence',
    requireInvestigationAccess,
    controller.listEvidence
);

router.get(
    '/investigations/:investigationId/evidence/:evidenceId',
    requireInvestigationAccess,
    controller.getEvidence
);

router.patch(
    '/investigations/:investigationId/evidence/:evidenceId/archive',
    requireInvestigationAccess,
    controller.archiveEvidence
);

// Upload a file to an evidence record
router.post(
    '/investigations/:investigationId/evidence/:evidenceId/files',
    requireInvestigationAccess,
    requireContribute,
    upload.single('file'),
    validateEvidenceFile,
    controller.uploadEvidenceFile
);
// Get all versions of an evidence record
router.get(
    '/investigations/:investigationId/evidence/:evidenceId/versions',
    requireInvestigationAccess,
    controller.listEvidenceVersions
);

module.exports = router;