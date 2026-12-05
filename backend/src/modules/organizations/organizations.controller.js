
const organizationsService = require('./organizations.service');

const createOrganization = async (req, res, next) => {
    try {
        const organization = await organizationsService.createOrganization(
            req.body.name,
            req.user.id
        );

        res.status(201).json({
            status: 'success',
            message: 'Organization created successfully',
            organization
        });
    } catch (error) {
        next(error);
    }
};

const getOrganizations = async (req, res, next) => {
    try {
        const organizations = await organizationsService.getOrganizations(
            req.user.id
        );

        res.status(200).json({
            status: 'success',
            organizations
        });
    } catch (error) {
        next(error);
    }
};

const getOrganization = async (req, res, next) => {
    try {
        const organization = await organizationsService.getOrganization(
            req.params.id,
            req.user.id
        );

        res.status(200).json({
            status: 'success',
            organization
        });
    } catch (error) {
        next(error);
    }
};

const getOrganizationMembers = async (req, res, next) => {
    try {
        const members = await organizationsService.getOrganizationMembers(
            req.params.id,
            req.user.id
        );

        res.status(200).json({
            status: 'success',
            members
        });
    } catch (error) {
        next(error);
    }
};

const addMember = async (req, res, next) => {
    try {
        const member = await organizationsService.addMember(
            req.params.id,
            req.user.id,
            req.body.email,
            req.body.role
        );

        res.status(201).json({
            status: 'success',
            message: 'Member added successfully',
            member
        });
    } catch (error) {
        next(error);
    }
};

const changeMemberRole = async (req, res, next) => {
    try {
        const member = await organizationsService.changeMemberRole(
            req.params.id,
            req.user.id,
            req.params.userId,
            req.body.role
        );

        res.status(200).json({
            status: 'success',
            message: 'Member role updated successfully',
            member
        });
    } catch (error) {
        next(error);
    }
};

const removeMember = async (req, res, next) => {
    try {
        const member = await organizationsService.removeMember(
            req.params.id,
            req.user.id,
            req.params.userId
        );

        res.status(200).json({
            status: 'success',
            message: 'Member removed successfully',
            member
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createOrganization,
    getOrganizations,
    getOrganization,
    getOrganizationMembers,
    addMember,
    changeMemberRole,
    removeMember
};

