const service = require('./timeline.service');

const createEvent = async (req, res, next) => {
    try {
        const event = await service.createEvent(
            req.investigation,
            req.investigationAccess,
            req.user,
            req.body
        );

        res.status(201).json({
            status: 'success',
            message: 'Timeline event created successfully',
            event
        });
    } catch (error) {
        next(error);
    }
};

const listEvents = async (req, res, next) => {
    try {
        const events = await service.listEvents(req.investigation);

        res.status(200).json({
            status: 'success',
            events
        });
    } catch (error) {
        next(error);
    }
};

const deleteEvent = async (req, res, next) => {
    try {
        await service.deleteEvent(
            req.investigation,
            req.investigationAccess,
            req.user,
            req.params.eventId
        );

        res.status(200).json({
            status: 'success',
            message: 'Timeline event deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { createEvent, listEvents, deleteEvent };