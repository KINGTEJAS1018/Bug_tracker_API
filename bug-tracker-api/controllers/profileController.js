const Profile = require('../models/Profile');

/**
 * GET /api/profile
 * Get the logged-in user's profile; create one if it does not exist yet.
 */
const getMyProfile = async (req, res, next) => {
  try {
    let profile = await Profile.findOne({ user: req.user._id })
      .populate('user', 'name email role')
      .lean();

    if (!profile) {
      await Profile.create({ user: req.user._id });
      profile = await Profile.findOne({ user: req.user._id })
        .populate('user', 'name email role')
        .lean();
    }

    return res.status(200).json({
      success: true,
      data: profile
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/profile
 * Update bio, avatar, and github fields on the logged-in user's profile.
 */
const updateMyProfile = async (req, res, next) => {
  try {
    const allowedFields = ['bio', 'avatar', 'github'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const profile = await Profile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates, $setOnInsert: { user: req.user._id } },
      { returnDocument: 'after', upsert: true, runValidators: true }
    )
      .populate('user', 'name email role')
      .lean();

    return res.status(200).json({
      success: true,
      data: profile
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getMyProfile, updateMyProfile };
