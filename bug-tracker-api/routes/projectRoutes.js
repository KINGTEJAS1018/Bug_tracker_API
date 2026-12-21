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

/**
 * @swagger
 * /api/projects:
 *   post:
 *     summary: Create a project (Admin only; creator auto-added as member)
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProjectCreate'
 *     responses:
 *       201:
 *         description: Project created successfully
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
 *         description: Admin role required
 *       409:
 *         description: Duplicate project name
 */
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

/**
 * @swagger
 * /api/projects:
 *   get:
 *     summary: List projects (Admin sees all; Reporter/Developer sees member projects only)
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of projects
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         description: Missing or invalid JWT token
 */
router.get('/', getProjects);

/**
 * @swagger
 * /api/projects/{id}:
 *   get:
 *     summary: Get single project populated with member names
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     responses:
 *       200:
 *         description: Project retrieved successfully
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Not a member of this project
 *       404:
 *         description: Project not found
 */
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid project ID'), validate],
  getProjectById
);

/**
 * @swagger
 * /api/projects/{id}:
 *   patch:
 *     summary: Update project (Admin only)
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProjectUpdate'
 *     responses:
 *       200:
 *         description: Project updated successfully
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Project not found
 *       409:
 *         description: Duplicate project name
 */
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

/**
 * @swagger
 * /api/projects/{id}:
 *   delete:
 *     summary: Delete project, all its bugs, and all their comments (Admin only)
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Project deleted (no response body)
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Project not found
 */
router.delete(
  '/:id',
  authorizeRoles('admin'),
  [param('id').isMongoId().withMessage('Invalid project ID'), validate],
  deleteProject
);

/**
 * @swagger
 * /api/projects/{id}/members:
 *   post:
 *     summary: Add a user to a project (Admin only) [Bonus]
 *     tags: [Project Members]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MemberAdd'
 *     responses:
 *       201:
 *         description: Member added to project
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Project or user not found
 *       409:
 *         description: User is already a member
 */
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

/**
 * @swagger
 * /api/projects/{id}/members:
 *   get:
 *     summary: List all members of a project [Bonus]
 *     tags: [Project Members]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project members retrieved
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Not a member of this project
 *       404:
 *         description: Project not found
 */
router.get(
  '/:id/members',
  [param('id').isMongoId().withMessage('Invalid project ID'), validate],
  getProjectMembers
);

/**
 * @swagger
 * /api/projects/{id}/members/{userId}:
 *   delete:
 *     summary: Remove a member from a project (Admin only) [Bonus]
 *     tags: [Project Members]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Member removed (no response body)
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Project or member not found
 */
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
