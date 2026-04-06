import express from 'express';
import * as stripeWebhookController from './stripe-webhook.controller.js';

const router = express.Router();

router.post('/', stripeWebhookController.handleStripeWebhook);

export default router;
