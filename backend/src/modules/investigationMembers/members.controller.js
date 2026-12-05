const service = require('./members.service');

const ctx = (req) => [req.investigation, req.investigationAccess, req.user];

const listMembers = async (req, res, next) => {
    try {
        const members = await service.listMembers(req.investigation);
        res.status(200).json({ status: 'success', members });
    } catch (error) {
        next(error);
    }
};

const addMember = async (req, res, next) => {
    try {
        const member = await service.addMember(...ctx(req), req.body);
        res.status(201).json({ status: 'success', message: 'Member added successfully', member });
    } catch (error) {
        next(error);
    }
};

const changeRole = async (req, res, next) => {
    try {
        const member = await service.changeRole(...ctx(req), req.params.userId, req.body);
        res.status(200).json({ status: 'success', message: 'Role updated successfully', member });
    } catch (error) {
        next(error);
    }
};

const removeMember = async (req, res, next) => {
    try {
        await service.removeMember(...ctx(req), req.params.userId);
        res.status(200).json({ status: 'success', message: 'Member removed successfully' });
    } catch (error) {
        next(error);
    }
};

module.exports = { listMembers, addMember, changeRole, removeMember };