const express = require('express');
const { body, param, query } = require('express-validator');
const {
  createBug,
  getBugs,
  getBugById,
  updateBug,
  deleteBug
} = require('../controllers/bugController');
const auth = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router({ mergeParams: true });

router.use(auth);

router.post(
  '/',
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    body('title')
      .trim()
      .isLength({ min: 5 })
      .withMessage('Bug title must be at least 5 characters long'),
    body('description').optional().isString().trim().withMessage('Description must be a string'),
    body('status')
      .optional()
      .isIn(['open', 'in-progress', 'resolved', 'closed'])
      .withMessage('Invalid bug status'),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'critical'])
      .withMessage('Invalid bug priority'),
    body('assignedTo')
      .optional({ nullable: true })
      .isMongoId()
      .withMessage('assignedTo must be a valid user ID'),
    body('tags').optional().isArray().withMessage('tags must be an array of tag IDs'),
    body('tags.*').optional().isMongoId().withMessage('Each tag must be a valid tag ID'),
    validate
  ],
  createBug
);

router.get(
  '/',
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    query('status')
      .optional()
      .isIn(['open', 'in-progress', 'resolved', 'closed'])
      .withMessage('Invalid status filter'),
    query('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'critical'])
      .withMessage('Invalid priority filter'),
    query('assignee').optional().isMongoId().withMessage('Invalid assignee filter'),
    query('tag').optional().isMongoId().withMessage('Invalid tag filter'),
    query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
    query('limit').optional().isInt({ min: 1 }).withMessage('limit must be a positive integer'),
    validate
  ],
  getBugs
);

router.get(
  '/:bugId',
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    param('bugId').isMongoId().withMessage('Invalid bug ID'),
    validate
  ],
  getBugById
);

router.patch(
  '/:bugId',
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    param('bugId').isMongoId().withMessage('Invalid bug ID'),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 5 })
      .withMessage('Bug title must be at least 5 characters long'),
    body('description').optional().isString().trim().withMessage('Description must be a string'),
    body('status')
      .optional()
      .isIn(['open', 'in-progress', 'resolved', 'closed'])
      .withMessage('Invalid bug status'),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'critical'])
      .withMessage('Invalid bug priority'),
    body('assignedTo')
      .optional({ nullable: true })
      .isMongoId()
      .withMessage('assignedTo must be a valid user ID'),
    body('tags').optional().isArray().withMessage('tags must be an array of tag IDs'),
    body('tags.*').optional().isMongoId().withMessage('Each tag must be a valid tag ID'),
    validate
  ],
  updateBug
);

router.delete(
  '/:bugId',
  authorizeRoles('admin'),
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    param('bugId').isMongoId().withMessage('Invalid bug ID'),
    validate
  ],
  deleteBug
);

module.exports = router;
