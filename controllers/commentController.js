const Comment = require('../models/Comment');
const Bug = require('../models/Bug');
const Project = require('../models/Project');
const { AppError } = require('../middleware/error');

const isProjectMember = (project, userId) => {
  return project.members.some((member) => {
    const memberId = member._id ? member._id.toString() : member.toString();
    return memberId === userId.toString();
  });
};

const ensureBugAccess = async (bugId, user) => {
  const bug = await Bug.findById(bugId).lean();
  if (!bug) {
    throw new AppError(404, 'Bug not found');
  }

  const project = await Project.findById(bug.project).lean();
  if (!project) {
    throw new AppError(404, 'Project not found');
  }

  if (user.role !== 'admin' && !isProjectMember(project, user._id)) {
    throw new AppError(403, 'Forbidden: you are not a member of this project');
  }

  return { bug, project };
};

/**
 * POST /api/bugs/:bugId/comments
 * Add a comment to a bug (project members or Admin).
 */
const createComment = async (req, res, next) => {
  try {
    const { bug } = await ensureBugAccess(req.params.bugId, req.user);

    const created = await Comment.create({
      content: req.body.content.trim(),
      bug: bug._id,
      author: req.user._id
    });

    const comment = await Comment.findById(created._id)
      .populate('author', 'name email role')
      .lean();

    return res.status(201).json({
      success: true,
      data: comment
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/bugs/:bugId/comments
 * Get all comments for a bug, populated with author name.
 */
const getComments = async (req, res, next) => {
  try {
    const { bug } = await ensureBugAccess(req.params.bugId, req.user);

    const comments = await Comment.find({ bug: bug._id })
      .populate('author', 'name email role')
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: comments
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/bugs/:bugId/comments/:commentId
 * Delete own comment (Reporter/Developer) or any comment (Admin).
 */
const deleteComment = async (req, res, next) => {
  try {
    const { bug } = await ensureBugAccess(req.params.bugId, req.user);

    const comment = await Comment.findOne({
      _id: req.params.commentId,
      bug: bug._id
    }).lean();

    if (!comment) {
      throw new AppError(404, 'Comment not found');
    }

    if (
      req.user.role !== 'admin' &&
      comment.author.toString() !== req.user._id.toString()
    ) {
      throw new AppError(403, 'Forbidden: you can only delete your own comments');
    }

    await Comment.findByIdAndDelete(comment._id);

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createComment,
  getComments,
  deleteComment
};
