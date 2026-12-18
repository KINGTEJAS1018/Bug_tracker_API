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

router.post(
  '/',
  [
    param('bugId').isMongoId().withMessage('Invalid bug ID'),
    body('content').trim().notEmpty().withMessage('Comment content cannot be empty'),
    validate
  ],
  createComment
);

router.get(
  '/',
  [param('bugId').isMongoId().withMessage('Invalid bug ID'), validate],
  getComments
);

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
