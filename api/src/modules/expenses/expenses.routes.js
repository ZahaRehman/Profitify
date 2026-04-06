import express from 'express';
import { getExpenses, createExpense, updateExpense, deleteExpense } from './expenses.controller.js';
import { authenticate } from '../../middlewares/auth-middleware.js';
import { verifyShopOwnership } from '../../middlewares/shopify-middleware.js';
import { requireActiveSubscription } from '../../middlewares/subscription-middleware.js';

const router = express.Router({ mergeParams: true });

router.get('/', authenticate, requireActiveSubscription, verifyShopOwnership, getExpenses);
router.post('/', authenticate, requireActiveSubscription, verifyShopOwnership, createExpense);
router.put('/:id', authenticate, requireActiveSubscription, verifyShopOwnership, updateExpense);
router.delete('/:id', authenticate, requireActiveSubscription, verifyShopOwnership, deleteExpense);

export default router;
