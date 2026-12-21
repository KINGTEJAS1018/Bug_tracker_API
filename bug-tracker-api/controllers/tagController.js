const Tag = require('../models/Tag');
const { AppError } = require('../middleware/error');

/**
 * POST /api/tags
 * Create a new tag (Admin only).
 */
const createTag = async (req, res, next) => {
  try {
    const { name, color } = req.body;
    const trimmedName = name.trim();

    const existingTag = await Tag.findOne({ name: trimmedName }).lean();
    if (existingTag) {
      throw new AppError(409, 'Tag with this name already exists');
    }

    const created = await Tag.create({
      name: trimmedName,
      ...(color !== undefined ? { color } : {})
    });

    const tag = await Tag.findById(created._id).lean();

    return res.status(201).json({
      success: true,
      data: tag
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/tags
 * List all available tags.
 */
const getTags = async (req, res, next) => {
  try {
    const tags = await Tag.find().sort({ name: 1 }).lean();

    return res.status(200).json({
      success: true,
      data: tags
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { createTag, getTags };
