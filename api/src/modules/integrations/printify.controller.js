import printifyService from './printify.service.js';
import asyncHandler from '../../utils/async-handler.js';
import ApiError from '../../errors/api-error.js';
import { recordManualIntegrationSyncLog } from '../../db/repositories/sync-log.repository.js';

/**
 * POST /api/shopify/:shopId/integrations/printify/connect
 * Body: { apiKey: string, printifyShopId?: string }
 */
export const connectPrintify = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const { apiKey, printifyShopId } = req.body || {};

  if (!apiKey || typeof apiKey !== 'string') {
    throw new ApiError(400, 'apiKey is required');
  }

  try {
    const status = await printifyService.connect(shopId, apiKey, printifyShopId || null);
    res.json({
      success: true,
      data: status
    });
  } catch (err) {
    if (err.message?.includes('Invalid API key')) {
      throw new ApiError(400, err.message);
    }
    if (err.message?.includes('rate limit')) {
      throw new ApiError(429, err.message);
    }
    throw new ApiError(400, err.message || 'Failed to connect Printify');
  }
});

/**
 * GET /api/shopify/:shopId/integrations/printify
 */
export const getPrintifyStatus = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const status = await printifyService.getStatus(shopId);
  res.json({
    success: true,
    data: status
  });
});

/**
 * DELETE /api/shopify/:shopId/integrations/printify
 */
export const disconnectPrintify = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  await printifyService.disconnect(shopId);
  res.status(200).json({
    success: true,
    data: { connected: false }
  });
});

/**
 * POST /api/shopify/:shopId/integrations/printify/sync
 */
export const syncPrintify = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const startedAt = new Date();

  try {
    const result = await printifyService.syncCosts(shopId);
    await recordManualIntegrationSyncLog({
      provider: 'printify',
      storeId: shopId,
      startedAt,
      status: 'success',
      summary: { matched: result.matched ?? null }
    });
    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    await recordManualIntegrationSyncLog({
      provider: 'printify',
      storeId: shopId,
      startedAt,
      status: 'failed',
      summary: {},
      error_message: err.message || String(err)
    });
    if (err.code === 'RATE_LIMITED') {
      throw new ApiError(429, err.message);
    }
    throw new ApiError(500, err.message || 'Printify sync failed');
  }
});

/**
 * POST /api/shopify/:shopId/integrations/printify/validate
 * Body: { apiKey: string }. Returns list of shops (for "select shop" flow). Does not save.
 */
export const validatePrintifyToken = asyncHandler(async (req, res) => {
  const { apiKey } = req.body || {};
  if (!apiKey || typeof apiKey !== 'string') {
    throw new ApiError(400, 'apiKey is required');
  }

  const shops = await printifyService.listShopsForToken(apiKey);
  res.json({
    success: true,
    data: { shops }
  });
});
