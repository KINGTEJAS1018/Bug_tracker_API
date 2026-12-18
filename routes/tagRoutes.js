const express = require('express');
const { body } = require('express-validator');
const { createTag, getTags } = require('../controllers/tagController');
const auth = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(auth);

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

router.get('/', getTags);

module.exports = router;
