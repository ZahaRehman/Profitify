import express from 'express';
import {
  initiateAuth,
  handleCallback,
  listShops,
  disconnectShop,
  getOrders,
  getOrderDetails,
  getProducts,
  getCustomers,
  getProductWeights,
  getProductCosts,
  putProductCosts,
  updateMissingOrderCost,
  bulkUpdateMissingOrderCosts,
  getShopSettings,
  updateShopSettings
} from './shopify.controller.js';
import {
  connectPrintify,
  getPrintifyStatus,
  disconnectPrintify,
  syncPrintify,
  validatePrintifyToken
} from '../integrations/printify.controller.js';
import {
  connectPrintful,
  getPrintfulStatus,
  disconnectPrintful,
  syncPrintful,
  validatePrintfulToken
} from '../integrations/printful.controller.js';
import { getSingleOrderProfit, exportOrdersCsv, exportProductsCsv } from '../profit/profit.controller.js';
import { getPnl } from '../expenses/expenses.controller.js';
import expensesRoutes from '../expenses/expenses.routes.js';
import profitRoutes from '../profit/profit.routes.js';
import { authenticate } from '../../middlewares/auth-middleware.js';
import { verifyShopOwnership } from '../../middlewares/shopify-middleware.js';
import { requireActiveSubscription } from '../../middlewares/subscription-middleware.js';

const router = express.Router();

router.get('/auth', authenticate, requireActiveSubscription, initiateAuth);
router.get('/callback', handleCallback);
router.get('/oauth/callback', handleCallback);

router.get('/shops', authenticate, requireActiveSubscription, listShops);
router.delete('/shops/:shopId', authenticate, requireActiveSubscription, disconnectShop);

router.get('/:shopId/orders', authenticate, requireActiveSubscription, verifyShopOwnership, getOrders);
router.get('/:shopId/orders/:shopifyOrderId/details', authenticate, requireActiveSubscription, verifyShopOwnership, getOrderDetails);
router.get('/:shopId/orders/:shopifyOrderId/profit', authenticate, requireActiveSubscription, verifyShopOwnership, getSingleOrderProfit);
router.get('/:shopId/pnl/:month', authenticate, requireActiveSubscription, verifyShopOwnership, getPnl);
router.use('/:shopId/expenses', expensesRoutes);
router.get('/:shopId/export/orders.csv', authenticate, requireActiveSubscription, verifyShopOwnership, exportOrdersCsv);
router.get('/:shopId/export/products.csv', authenticate, requireActiveSubscription, verifyShopOwnership, exportProductsCsv);
router.use('/:shopId/profit', profitRoutes);
router.post('/:shopId/product-weights', authenticate, requireActiveSubscription, verifyShopOwnership, getProductWeights);
router.get('/:shopId/products', authenticate, requireActiveSubscription, verifyShopOwnership, getProducts);
router.get('/:shopId/customers', authenticate, requireActiveSubscription, verifyShopOwnership, getCustomers);
router.get('/:shopId/product-costs', authenticate, requireActiveSubscription, verifyShopOwnership, getProductCosts);
router.put('/:shopId/product-costs', authenticate, requireActiveSubscription, verifyShopOwnership, putProductCosts);

// Manual cost completion for orders missing POD-synced data (COGS + shipping)
router.put(
  '/:shopId/order-costs/missing/:shopifyOrderId',
  authenticate,
  requireActiveSubscription,
  verifyShopOwnership,
  updateMissingOrderCost
);
router.post(
  '/:shopId/order-costs/missing/bulk',
  authenticate,
  requireActiveSubscription,
  verifyShopOwnership,
  bulkUpdateMissingOrderCosts
);

// Shop fee/plan settings
router.get('/:shopId/settings', authenticate, requireActiveSubscription, verifyShopOwnership, getShopSettings);
router.put('/:shopId/settings', authenticate, requireActiveSubscription, verifyShopOwnership, updateShopSettings);

// Printify integration (shop-scoped)
router.post('/:shopId/integrations/printify/connect', authenticate, requireActiveSubscription, verifyShopOwnership, connectPrintify);
router.post('/:shopId/integrations/printify/sync', authenticate, requireActiveSubscription, verifyShopOwnership, syncPrintify);
router.post('/:shopId/integrations/printify/validate', authenticate, requireActiveSubscription, verifyShopOwnership, validatePrintifyToken);
router.get('/:shopId/integrations/printify', authenticate, requireActiveSubscription, verifyShopOwnership, getPrintifyStatus);
router.delete('/:shopId/integrations/printify', authenticate, requireActiveSubscription, verifyShopOwnership, disconnectPrintify);

// Printful integration (shop-scoped)
router.post('/:shopId/integrations/printful/connect', authenticate, requireActiveSubscription, verifyShopOwnership, connectPrintful);
router.post('/:shopId/integrations/printful/sync', authenticate, requireActiveSubscription, verifyShopOwnership, syncPrintful);
router.post('/:shopId/integrations/printful/validate', authenticate, requireActiveSubscription, verifyShopOwnership, validatePrintfulToken);
router.get('/:shopId/integrations/printful', authenticate, requireActiveSubscription, verifyShopOwnership, getPrintfulStatus);
router.delete('/:shopId/integrations/printful', authenticate, requireActiveSubscription, verifyShopOwnership, disconnectPrintful);

export default router;

