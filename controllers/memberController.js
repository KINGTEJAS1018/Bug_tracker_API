const Project = require('../models/Project');
const User = require('../models/User');
const { AppError } = require('../middleware/error');

const isProjectMember = (project, userId) => {
  return project.members.some((member) => {
    const memberId = member._id ? member._id.toString() : member.toString();
    return memberId === userId.toString();
  });
};

/**
 * POST /api/projects/:id/members
 * Add a user to the project (Admin only).
 */
const addProjectMember = async (req, res, next) => {
  try {
    const { userId } = req.body;

    const [project, user] = await Promise.all([
      Project.findById(req.params.id).lean(),
      User.findById(userId).select('name email role').lean()
    ]);

    if (!project) {
      throw new AppError(404, 'Project not found');
    }
    if (!user) {
      throw new AppError(404, 'User not found');
    }
    if (isProjectMember(project, userId)) {
      throw new AppError(409, 'User is already a member of this project');
    }

    const updatedProject = await Project.findByIdAndUpdate(
      project._id,
      { $addToSet: { members: userId } },
      { returnDocument: 'after' }
    )
      .populate('members', 'name email role')
      .lean();

    return res.status(201).json({
      success: true,
      data: updatedProject.members
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/projects/:id/members
 * List all members of a project (Admin or project member).
 */
const getProjectMembers = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('members', 'name email role')
      .lean();

    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    if (req.user.role !== 'admin' && !isProjectMember(project, req.user._id)) {
      throw new AppError(403, 'Forbidden: you are not a member of this project');
    }

    return res.status(200).json({
      success: true,
      data: project.members
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/projects/:id/members/:userId
 * Remove a member from a project (Admin only).
 */
const removeProjectMember = async (req, res, next) => {
  try {
    const { id, userId } = req.params;

    const project = await Project.findById(id).lean();
    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    if (!isProjectMember(project, userId)) {
      throw new AppError(404, 'User is not a member of this project');
    }

    await Project.findByIdAndUpdate(id, { $pull: { members: userId } });

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  addProjectMember,
  getProjectMembers,
  removeProjectMember
};
