const User = require('../models/User');

/**
 * GET /api/users
 * List all users (name, email, role) for assigning bugs and managing project members.
 */
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .select('name email role createdAt')
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: users
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getUsers };
