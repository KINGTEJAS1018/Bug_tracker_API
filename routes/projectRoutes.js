const express = require('express');
const { body, param } = require('express-validator');
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject
} = require('../controllers/projectController');
const {
  addProjectMember,
  getProjectMembers,
  removeProjectMember
} = require('../controllers/memberController');
const auth = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(auth);

router.post(
  '/',
  authorizeRoles('admin'),
  [
    body('name')
      .trim()
      .isLength({ min: 3 })
      .withMessage('Project name must be at least 3 characters long'),
    body('description')
      .optional()
      .isString()
      .trim()
      .withMessage('Description must be a string'),
    validate
  ],
  createProject
);

router.get('/', getProjects);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid project ID'), validate],
  getProjectById
);

router.patch(
  '/:id',
  authorizeRoles('admin'),
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 3 })
      .withMessage('Project name must be at least 3 characters long'),
    body('description')
      .optional()
      .isString()
      .trim()
      .withMessage('Description must be a string'),
    validate
  ],
  updateProject
);

router.delete(
  '/:id',
  authorizeRoles('admin'),
  [param('id').isMongoId().withMessage('Invalid project ID'), validate],
  deleteProject
);

router.post(
  '/:id/members',
  authorizeRoles('admin'),
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    body('userId').isMongoId().withMessage('Valid userId is required'),
    validate
  ],
  addProjectMember
);

router.get(
  '/:id/members',
  [param('id').isMongoId().withMessage('Invalid project ID'), validate],
  getProjectMembers
);

router.delete(
  '/:id/members/:userId',
  authorizeRoles('admin'),
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    param('userId').isMongoId().withMessage('Invalid user ID'),
    validate
  ],
  removeProjectMember
);

module.exports = router;
