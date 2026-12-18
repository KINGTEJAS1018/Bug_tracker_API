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

/**
 * @swagger
 * /api/projects/{id}/bugs:
 *   post:
 *     summary: Report a new bug in a project (any project member)
 *     tags: [Bugs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/BugCreate'
 *     responses:
 *       201:
 *         description: Bug created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationErrorResponse'
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Not authorized or not a project member
 *       404:
 *         description: Project not found
 */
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

/**
 * @swagger
 * /api/projects/{id}/bugs:
 *   get:
 *     summary: List bugs in a project with filters, title search, and pagination
 *     tags: [Bugs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [open, in-progress, resolved, closed]
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *       - in: query
 *         name: assignee
 *         schema:
 *           type: string
 *         description: Developer user ID
 *       - in: query
 *         name: tag
 *         schema:
 *           type: string
 *         description: Tag ID
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Case-insensitive partial match on bug title
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Paginated list of bugs
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               data:
 *                 bugs: []
 *                 pagination:
 *                   total: 0
 *                   page: 1
 *                   limit: 10
 *                   pages: 0
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Not a member of this project
 *       404:
 *         description: Project not found
 */
router.get(
  '/',
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    query('status')
      .optional({ values: 'falsy' })
      .isIn(['open', 'in-progress', 'resolved', 'closed'])
      .withMessage('Invalid status filter'),
    query('priority')
      .optional({ values: 'falsy' })
      .isIn(['low', 'medium', 'high', 'critical'])
      .withMessage('Invalid priority filter'),
    query('assignee')
      .optional({ values: 'falsy' })
      .isMongoId()
      .withMessage('Invalid assignee filter'),
    query('tag')
      .optional({ values: 'falsy' })
      .isMongoId()
      .withMessage('Invalid tag filter'),
    query('page')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('page must be a positive integer'),
    query('limit')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('limit must be a positive integer'),
    validate
  ],
  getBugs
);

/**
 * @swagger
 * /api/projects/{id}/bugs/{bugId}:
 *   get:
 *     summary: Get single bug populated with reporter, assignee, and tags
 *     tags: [Bugs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: bugId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Bug details retrieved
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Not a member of this project
 *       404:
 *         description: Project or bug not found
 */
router.get(
  '/:bugId',
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    param('bugId').isMongoId().withMessage('Invalid bug ID'),
    validate
  ],
  getBugById
);

/**
 * @swagger
 * /api/projects/{id}/bugs/{bugId}:
 *   patch:
 *     summary: Partial bug update with role-based field permissions
 *     description: >
 *       Reporter: title, description, priority (own bugs only).
 *       Developer: status (any bug in their project).
 *       Admin: title, description, priority, status, assignedTo (developer only), tags.
 *     tags: [Bugs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: bugId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/BugUpdate'
 *     responses:
 *       200:
 *         description: Bug updated successfully
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Forbidden field or insufficient ownership/role
 *       404:
 *         description: Project or bug not found
 */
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

/**
 * @swagger
 * /api/projects/{id}/bugs/{bugId}:
 *   delete:
 *     summary: Delete a bug (Admin only)
 *     tags: [Bugs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: bugId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Bug deleted (no response body)
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Project or bug not found
 */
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
