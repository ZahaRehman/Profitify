import express from 'express';
import { register, login, getProfile } from './auth.controller.js';
import validate from '../../validators/validation-middleware.js';
import { registerSchema, loginSchema } from '../../validators/auth-validator.js';
import { authenticate } from '../../middlewares/auth-middleware.js';

const router = express.Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/profile', authenticate, getProfile);

export default router;

