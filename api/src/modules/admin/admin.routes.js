
import express from 'express';
import { authenticate, requireRole } from '../../middlewares/auth-middleware.js';
import * as adminController from './admin.controller.js';

const router = express.Router();

// All admin routes require authentication and ADMIN role
router.use(authenticate, requireRole('ADMIN'));

// Dashboard / Overview
router.get('/dashboard/stats', adminController.getDashboardStats);

// Merchants Management
router.get('/merchants', adminController.listMerchants);
router.get('/merchants/:merchantId', adminController.getMerchantDetails);
router.patch('/merchants/:merchantId/status', adminController.updateMerchantStatus);
router.post('/merchants/:merchantId/disconnect', adminController.forceDisconnectShop);
router.post('/merchants/:merchantId/notes', adminController.addAdminNote);
router.get('/merchants/:merchantId/notes', adminController.getAdminNotes);

// Orders & Shipments (Read-only)
router.get('/orders', adminController.listAllOrders);

// System Health & Errors
router.get('/system/errors', adminController.listSystemErrors);
router.patch('/system/errors/:errorId/resolve', adminController.resolveSystemError);
router.get('/system/logs', adminController.listAdminLogs);

// Periodic jobs (for cron or manual trigger)
router.post('/jobs/recalculate-order-costs', adminController.recalculateOrderCostsJob);

export default router;
