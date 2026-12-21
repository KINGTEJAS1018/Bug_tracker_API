const express = require('express');
const { body } = require('express-validator');
const { getMyProfile, updateMyProfile } = require('../controllers/profileController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

/**
 * @swagger
 * /api/profile:
 *   get:
 *     summary: Get logged-in user's profile (auto-creates if missing)
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               data:
 *                 _id: 65f1a2b3c4d5e6f7a8b9c0d9
 *                 user:
 *                   _id: 65f1a2b3c4d5e6f7a8b9c0d1
 *                   name: Alice Dev
 *                   email: alice@example.com
 *                   role: developer
 *                 bio: ''
 *                 avatar: ''
 *                 github: ''
 *       401:
 *         description: Missing or invalid JWT token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/', auth, getMyProfile);

/**
 * @swagger
 * /api/profile:
 *   patch:
 *     summary: Update logged-in user's bio, avatar, or github fields
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProfileUpdate'
 *     responses:
 *       200:
 *         description: Profile updated successfully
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
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch(
  '/',
  auth,
  [
    body('bio').optional().isString().trim().withMessage('Bio must be a string'),
    body('avatar').optional().isString().trim().withMessage('Avatar must be a URL string'),
    body('github').optional().isString().trim().withMessage('GitHub must be a URL string'),
    validate
  ],
  updateMyProfile
);

module.exports = router;
