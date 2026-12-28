import { body } from 'express-validator';

import { rejectUnknownFields } from './shared.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const registerRules = [
  body().custom(rejectUnknownFields(['name', 'email', 'password'])),
  body('name')
    .exists({ values: 'falsy' })
    .withMessage('Name is required.')
    .bail()
    .isString()
    .withMessage('Name must be text.')
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters.'),
  body('email')
    .exists({ values: 'falsy' })
    .withMessage('Email is required.')
    .bail()
    .isString()
    .withMessage('Email must be text.')
    .bail()
    .trim()
    .toLowerCase()
    .isLength({ max: 254 })
    .withMessage('Email cannot exceed 254 characters.')
    .bail()
    .matches(EMAIL_PATTERN)
    .withMessage('Please enter a valid email address.'),
  body('password')
    .exists({ values: 'falsy' })
    .withMessage('Password is required.')
    .bail()
    .isString()
    .withMessage('Password must be text.')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters.')
    .bail()
    .matches(/[a-z]/)
    .withMessage('Password must include a lowercase letter.')
    .bail()
    .matches(/[A-Z]/)
    .withMessage('Password must include an uppercase letter.')
    .bail()
    .matches(/\d/)
    .withMessage('Password must include a number.'),
];

export const loginRules = [
  body().custom(rejectUnknownFields(['email', 'password'])),
  body('email')
    .exists({ values: 'falsy' })
    .withMessage('Email is required.')
    .bail()
    .isString()
    .withMessage('Email must be text.')
    .bail()
    .trim()
    .toLowerCase()
    .matches(EMAIL_PATTERN)
    .withMessage('Please enter a valid email address.'),
  body('password')
    .exists({ values: 'falsy' })
    .withMessage('Password is required.')
    .bail()
    .isString()
    .withMessage('Password must be text.')
    .bail()
    .isLength({ max: 72 })
    .withMessage('Password cannot exceed 72 characters.'),
];
