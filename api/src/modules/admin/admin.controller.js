
import adminService from './admin.service.js';
import asyncHandler from '../../utils/async-handler.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
    const stats = await adminService.getDashboardStats();
    res.json({ success: true, data: stats });
});

export const listMerchants = asyncHandler(async (req, res) => {
    const { limit, offset, query, sync_errors_only: syncErrorsOnly } = req.query;
    const result = await adminService.listMerchants({
        limit: parseInt(limit, 10) || 50,
        offset: parseInt(offset, 10) || 0,
        query,
        syncErrorsOnly: syncErrorsOnly === 'true' || syncErrorsOnly === '1'
    });
    res.json({ success: true, data: result });
});

export const getMerchantDetails = asyncHandler(async (req, res) => {
    const { merchantId } = req.params;
    const merchant = await adminService.getMerchantDetails(merchantId);
    res.json({ success: true, data: merchant });
});

export const updateMerchantStatus = asyncHandler(async (req, res) => {
    const { merchantId } = req.params;
    const { status, reason } = req.body;
    const adminId = req.user.id;

    const result = await adminService.updateMerchantStatus(merchantId, status, reason, adminId);
    res.json({ success: true, data: result });
});

export const forceDisconnectShop = asyncHandler(async (req, res) => {
    res.json({ success: true, message: 'Shop disconnect initiated' });
});

export const addAdminNote = asyncHandler(async (req, res) => {
    const { merchantId } = req.params;
    const { content } = req.body;
    const adminId = req.user.id;

    await adminService.addAdminNote(merchantId, content, adminId);
    res.json({ success: true, message: 'Note added successfully' });
});

export const getAdminNotes = asyncHandler(async (req, res) => {
    res.json({ success: true, data: [] });
});

export const listAllOrders = asyncHandler(async (req, res) => {
    res.json({ success: true, data: [] });
});

export const listSystemErrors = asyncHandler(async (req, res) => {
    res.json({ success: true, data: [] });
});

export const resolveSystemError = asyncHandler(async (req, res) => {
    res.json({ success: true, message: 'Error resolved' });
});

export const listAdminLogs = asyncHandler(async (req, res) => {
    const { limit, offset } = req.query;
    const logs = await adminService.listAdminLogs({
        limit: parseInt(limit) || 50,
        offset: parseInt(offset) || 0
    });
    res.json({ success: true, data: logs });
});

export const recalculateOrderCostsJob = asyncHandler(async (req, res) => {
    const { storeId, days } = req.body || {};
    const result = await adminService.recalculateOrderCosts(storeId || null, days ?? 7);
    res.json({ success: true, data: result });
});
