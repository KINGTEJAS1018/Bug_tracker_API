const Bug = require('../models/Bug');
const Project = require('../models/Project');
const User = require('../models/User');
const Tag = require('../models/Tag');
const Comment = require('../models/Comment');
const { AppError } = require('../middleware/error');

const isProjectMember = (project, userId) => {
  return project.members.some((member) => {
    const memberId = member._id ? member._id.toString() : member.toString();
    return memberId === userId.toString();
  });
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureProjectAccess = async (projectId, user) => {
  const project = await Project.findById(projectId).lean();
  if (!project) {
    throw new AppError(404, 'Project not found');
  }
  if (user.role !== 'admin' && !isProjectMember(project, user._id)) {
    throw new AppError(403, 'Forbidden: you are not a member of this project');
  }
  return project;
};

const validateDeveloperAssignee = async (userId) => {
  const assignee = await User.findById(userId).select('role').lean();
  if (!assignee) {
    throw new AppError(404, 'Assigned user not found');
  }
  if (assignee.role !== 'developer') {
    throw new AppError(400, 'assignedTo must refer to a user with the developer role');
  }
};

const validateTagIds = async (tagIds) => {
  if (!Array.isArray(tagIds) || tagIds.length === 0) {
    return [];
  }
  const uniqueIds = [...new Set(tagIds.map((t) => t.toString()))];
  const foundCount = await Tag.countDocuments({ _id: { $in: uniqueIds } });
  if (foundCount !== uniqueIds.length) {
    throw new AppError(400, 'One or more tag IDs do not exist');
  }
  return uniqueIds;
};

const getPopulatedBug = (bugId) => {
  return Bug.findById(bugId)
    .populate('reportedBy', 'name email role')
    .populate('assignedTo', 'name email role')
    .populate('tags', 'name color')
    .lean();
};

/**
 * POST /api/projects/:id/bugs
 * Report a new bug in a project (any project member or Admin).
 */
const createBug = async (req, res, next) => {
  try {
    const project = await ensureProjectAccess(req.params.id, req.user);
    const { title, description, status, priority, assignedTo, tags } = req.body;

    if (assignedTo !== undefined && assignedTo !== null) {
      if (req.user.role !== 'admin') {
        throw new AppError(403, 'Forbidden: only admins can assign bugs');
      }
      await validateDeveloperAssignee(assignedTo);
    }

    const validatedTags = tags ? await validateTagIds(tags) : [];

    const created = await Bug.create({
      title: title.trim(),
      description: description !== undefined ? description : '',
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
      project: project._id,
      reportedBy: req.user._id,
      assignedTo: assignedTo || null,
      tags: validatedTags
    });

    const bug = await getPopulatedBug(created._id);

    return res.status(201).json({
      success: true,
      data: bug
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/projects/:id/bugs
 * List bugs in a project with query filtering (status, priority, assignee, tag, search) and pagination.
 */
const getBugs = async (req, res, next) => {
  try {
    const project = await ensureProjectAccess(req.params.id, req.user);
    const { status, priority, assignee, tag, search } = req.query;

    const filter = { project: project._id };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignee) filter.assignedTo = assignee;
    if (tag) filter.tags = tag;
    if (search && search.trim()) {
      filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
    const skip = (page - 1) * limit;

    const [bugs, total] = await Promise.all([
      Bug.find(filter)
        .populate('reportedBy', 'name email role')
        .populate('assignedTo', 'name email role')
        .populate('tags', 'name color')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Bug.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      data: {
        bugs,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/projects/:id/bugs/:bugId
 * Get a single bug populated with reporter, assignee, and tags.
 */
const getBugById = async (req, res, next) => {
  try {
    const project = await ensureProjectAccess(req.params.id, req.user);

    const bug = await Bug.findOne({ _id: req.params.bugId, project: project._id })
      .populate('reportedBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .populate('tags', 'name color')
      .lean();

    if (!bug) {
      throw new AppError(404, 'Bug not found');
    }

    return res.status(200).json({
      success: true,
      data: bug
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/projects/:id/bugs/:bugId
 * Partial bug update enforcing strict role, ownership, and field-level permissions.
 */
const updateBug = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    const bug = await Bug.findOne({ _id: req.params.bugId, project: project._id }).lean();
    if (!bug) {
      throw new AppError(404, 'Bug not found');
    }

    const updateKeys = Object.keys(req.body);
    let allowedFields = [];

    if (req.user.role === 'reporter') {
      if (bug.reportedBy.toString() !== req.user._id.toString()) {
        throw new AppError(403, 'Forbidden: reporters can only update their own bugs');
      }
      allowedFields = ['title', 'description', 'priority'];
    } else if (req.user.role === 'developer') {
      if (!isProjectMember(project, req.user._id)) {
        throw new AppError(403, 'Forbidden: you are not a member of this project');
      }
      allowedFields = ['status'];
    } else if (req.user.role === 'admin') {
      allowedFields = ['title', 'description', 'priority', 'status', 'assignedTo', 'tags'];
    } else {
      throw new AppError(403, 'Forbidden');
    }

    const hasRestrictedField = updateKeys.some((key) => !allowedFields.includes(key));
    if (hasRestrictedField) {
      throw new AppError(403, 'Forbidden: your role is not permitted to update one or more requested fields');
    }

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = field === 'title' ? req.body[field].trim() : req.body[field];
      }
    }

    if (updates.assignedTo !== undefined && updates.assignedTo !== null) {
      await validateDeveloperAssignee(updates.assignedTo);
    }

    if (updates.tags !== undefined) {
      updates.tags = await validateTagIds(updates.tags);
    }

    await Bug.findByIdAndUpdate(
      bug._id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );

    const updatedBug = await getPopulatedBug(bug._id);

    return res.status(200).json({
      success: true,
      data: updatedBug
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/projects/:id/bugs/:bugId
 * Delete a bug and its comments (Admin only).
 */
const deleteBug = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    const bug = await Bug.findOne({ _id: req.params.bugId, project: project._id }).lean();
    if (!bug) {
      throw new AppError(404, 'Bug not found');
    }

    await Comment.deleteMany({ bug: bug._id });
    await Bug.findByIdAndDelete(bug._id);

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createBug,
  getBugs,
  getBugById,
  updateBug,
  deleteBug
};
