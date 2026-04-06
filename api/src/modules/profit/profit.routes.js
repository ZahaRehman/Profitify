import express from 'express';
import {
  getSummary,
  getDaily,
  getByOrder,
  getByProduct
} from './profit.controller.js';
import { authenticate } from '../../middlewares/auth-middleware.js';
import { verifyShopOwnership } from '../../middlewares/shopify-middleware.js';
import { requireActiveSubscription } from '../../middlewares/subscription-middleware.js';

const router = express.Router({ mergeParams: true });

router.get('/summary', authenticate, requireActiveSubscription, verifyShopOwnership, getSummary);
router.get('/daily', authenticate, requireActiveSubscription, verifyShopOwnership, getDaily);
router.get('/by-order', authenticate, requireActiveSubscription, verifyShopOwnership, getByOrder);
router.get('/by-product', authenticate, requireActiveSubscription, verifyShopOwnership, getByProduct);

export default router;
