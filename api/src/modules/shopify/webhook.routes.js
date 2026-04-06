import express from 'express';
import {
  handleUnifiedWebhook,
  handleShopifyOrderWebhook
} from './webhook.controller.js';
import { handlePrintifyWebhook } from '../integrations/printify-webhook.controller.js';
import { handlePrintfulWebhook } from '../integrations/printful-webhook.controller.js';

const router = express.Router();

router.get('/', handleUnifiedWebhook);
router.post('/', handleUnifiedWebhook);

router.get('/shopify', handleShopifyOrderWebhook);
router.post('/shopify', handleShopifyOrderWebhook);

router.get('/printify', (req, res) => res.status(200).send());
router.post('/printify', handlePrintifyWebhook);

router.get('/printful', (req, res) => res.status(200).send());
router.post('/printful', handlePrintfulWebhook);

export default router;
