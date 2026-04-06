import express from 'express';
import { authenticate } from '../../middlewares/auth-middleware.js';
import * as subscriptionController from './subscription.controller.js';

const router = express.Router();

router.post('/checkout', authenticate, subscriptionController.createCheckoutSession);
router.get('/status', authenticate, subscriptionController.getSubscriptionStatus);
router.get('/verify', authenticate, subscriptionController.verifySubscription);
router.post('/portal', authenticate, subscriptionController.createPortalSession);

export default router;
