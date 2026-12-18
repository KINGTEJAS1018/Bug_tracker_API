const express = require('express');
const { body } = require('express-validator');
const { createTag, getTags } = require('../controllers/tagController');
const auth = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(auth);

/**
 * @swagger
 * /api/tags:
 *   post:
 *     summary: Create a tag (Admin only) [Bonus]
 *     tags: [Tags]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TagCreate'
 *     responses:
 *       201:
 *         description: Tag created successfully
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Admin role required
 *       409:
 *         description: Duplicate tag name
 */
router.post(
  '/',
  authorizeRoles('admin'),
  [
    body('name').trim().notEmpty().withMessage('Tag name is required'),
    body('color')
      .optional()
      .trim()
      .matches(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/)
      .withMessage('Color must be a valid hex code (e.g. #ef4444)'),
    validate
  ],
  createTag
);

/**
 * @swagger
 * /api/tags:
 *   get:
 *     summary: List all available tags [Bonus]
 *     tags: [Tags]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of tags
 *       401:
 *         description: Missing or invalid JWT token
 */
router.get('/', getTags);

module.exports = router;
