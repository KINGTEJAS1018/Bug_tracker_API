const Project = require('../models/Project');
const Bug = require('../models/Bug');
const Comment = require('../models/Comment');
const { AppError } = require('../middleware/error');

const isProjectMember = (project, userId) => {
  return project.members.some((member) => {
    const memberId = member._id ? member._id.toString() : member.toString();
    return memberId === userId.toString();
  });
};

/**
 * POST /api/projects
 * Create a new project (Admin only). Creator is automatically added as a member.
 */
const createProject = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    const existingProject = await Project.findOne({ name: name.trim() }).lean();
    if (existingProject) {
      throw new AppError(409, 'Project with this name already exists');
    }

    const created = await Project.create({
      name: name.trim(),
      description: description !== undefined ? description : '',
      createdBy: req.user._id,
      members: [req.user._id]
    });

    const project = await Project.findById(created._id)
      .populate('createdBy', 'name email role')
      .populate('members', 'name email role')
      .lean();

    return res.status(201).json({
      success: true,
      data: project
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/projects
 * List all projects for Admin, or only member projects for Reporter/Developer.
 */
const getProjects = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { members: req.user._id };

    const projects = await Project.find(filter)
      .populate('createdBy', 'name email role')
      .populate('members', 'name email role')
      .sort({ createdAt: -1 })
      .lean();

    const projectIds = projects.map((project) => project._id);
    const stats = projectIds.length
      ? await Bug.aggregate([
          { $match: { project: { $in: projectIds } } },
          {
            $group: {
              _id: '$project',
              totalBugs: { $sum: 1 },
              openBugs: {
                $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] }
              }
            }
          }
        ])
      : [];

    const statsMap = new Map(
      stats.map((item) => [item._id.toString(), { totalBugs: item.totalBugs, openBugs: item.openBugs }])
    );

    const projectsWithStats = projects.map((project) => {
      const counts = statsMap.get(project._id.toString()) || { totalBugs: 0, openBugs: 0 };
      return {
        ...project,
        openBugsCount: counts.openBugs,
        totalBugsCount: counts.totalBugs
      };
    });

    return res.status(200).json({
      success: true,
      data: projectsWithStats
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/projects/:id
 * Get a single project populated with member names (Admin or project member only).
 */
const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('createdBy', 'name email role')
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
      data: project
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/projects/:id
 * Update project details (Admin only).
 */
const updateProject = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) {
      updates.name = req.body.name.trim();
    }
    if (req.body.description !== undefined) {
      updates.description = req.body.description;
    }

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    )
      .populate('createdBy', 'name email role')
      .populate('members', 'name email role')
      .lean();

    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    return res.status(200).json({
      success: true,
      data: project
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/projects/:id
 * Delete project, all its bugs, and all their comments (full cascade, Admin only).
 */
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    const bugs = await Bug.find({ project: project._id }).select('_id').lean();
    const bugIds = bugs.map((bug) => bug._id);

    if (bugIds.length > 0) {
      await Comment.deleteMany({ bug: { $in: bugIds } });
    }

    await Bug.deleteMany({ project: project._id });
    await Project.findByIdAndDelete(project._id);

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject
};
