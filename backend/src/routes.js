
const express = require('express');
const authRoutes = require('./modules/auth/auth.routes');
const usersRoutes = require('./modules/users/users.routes');
const organizationsRoutes = require('./modules/organizations/organizations.routes');
const investigationsRoutes = require('./modules/investigations/investigations.routes');
const sourcesRoutes = require('./modules/sources/sources.routes');
const evidenceRoutes = require('./modules/evidence/evidence.routes');
const timelineRoutes = require('./modules/timeline/timeline.routes');
const connectionsRoutes = require('./modules/connections/connections.routes');
const reportsRoutes = require('./modules/reports/reports.routes');
const thinktankRoutes = require('./modules/thinktank/thinktank.routes');
const investigationMembersRoutes = require('./modules/investigationMembers/members.routes');
const reviewsRoutes = require('./modules/reviews/reviews.routes');
const insightsRoutes = require('./modules/insights/insights.routes');
const forensicsRoutes = require('./modules/forensics/forensics.routes');

const router = express.Router();

router.get('/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'UNDERNET API is healthy'
    });
});

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/organizations', organizationsRoutes);
router.use(investigationsRoutes);
router.use(sourcesRoutes);
router.use(evidenceRoutes);
router.use(timelineRoutes);
router.use(connectionsRoutes);
router.use(reportsRoutes);
router.use(thinktankRoutes);
router.use(investigationMembersRoutes);
router.use(reviewsRoutes);
router.use(insightsRoutes);
router.use(forensicsRoutes);

module.exports = router;
