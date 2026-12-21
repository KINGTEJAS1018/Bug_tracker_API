const express = require('express');
const { body, param } = require('express-validator');
const {
  createComment,
  getComments,
  deleteComment
} = require('../controllers/commentController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router({ mergeParams: true });

router.use(auth);

/**
 * @swagger
 * /api/bugs/{bugId}/comments:
 *   post:
 *     summary: Add a comment to a bug [Bonus]
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *             $ref: '#/components/schemas/CommentCreate'
 *     responses:
 *       201:
 *         description: Comment added successfully
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Not a member of this project
 *       404:
 *         description: Bug not found
 */
router.post(
  '/',
  [
    param('bugId').isMongoId().withMessage('Invalid bug ID'),
    body('content').trim().notEmpty().withMessage('Comment content cannot be empty'),
    validate
  ],
  createComment
);

/**
 * @swagger
 * /api/bugs/{bugId}/comments:
 *   get:
 *     summary: Get all comments for a bug populated with author name [Bonus]
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bugId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of comments
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Not a member of this project
 *       404:
 *         description: Bug not found
 */
router.get(
  '/',
  [param('bugId').isMongoId().withMessage('Invalid bug ID'), validate],
  getComments
);

/**
 * @swagger
 * /api/bugs/{bugId}/comments/{commentId}:
 *   delete:
 *     summary: Delete own comment (Admin can delete any) [Bonus]
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bugId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Comment deleted (no response body)
 *       401:
 *         description: Missing or invalid JWT token
 *       403:
 *         description: Cannot delete another user's comment
 *       404:
 *         description: Bug or comment not found
 */
router.delete(
  '/:commentId',
  [
    param('bugId').isMongoId().withMessage('Invalid bug ID'),
    param('commentId').isMongoId().withMessage('Invalid comment ID'),
    validate
  ],
  deleteComment
);

module.exports = router;
