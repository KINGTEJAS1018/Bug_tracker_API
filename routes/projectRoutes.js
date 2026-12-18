const express = require('express');
const { body, param } = require('express-validator');
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject
} = require('../controllers/projectController');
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

module.exports = router;
