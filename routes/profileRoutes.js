const express = require('express');
const { body } = require('express-validator');
const { getMyProfile, updateMyProfile } = require('../controllers/profileController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', auth, getMyProfile);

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
