import printfulService from './printful.service.js';
import asyncHandler from '../../utils/async-handler.js';
import ApiError from '../../errors/api-error.js';
import { recordManualIntegrationSyncLog } from '../../db/repositories/sync-log.repository.js';

/**
 * POST /api/shopify/:shopId/integrations/printful/connect
 * Body: { apiKey: string, printfulStoreId?: string }
 */
export const connectPrintful = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const { apiKey, printfulStoreId } = req.body || {};

  if (!apiKey || typeof apiKey !== 'string') {
    throw new ApiError(400, 'apiKey is required');
  }

  try {
    const status = await printfulService.connect(shopId, apiKey, printfulStoreId || null);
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
    throw new ApiError(400, err.message || 'Failed to connect Printful');
  }
});

/**
 * GET /api/shopify/:shopId/integrations/printful
 */
export const getPrintfulStatus = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const status = await printfulService.getStatus(shopId);
  res.json({
    success: true,
    data: status
  });
});

/**
 * DELETE /api/shopify/:shopId/integrations/printful
 */
export const disconnectPrintful = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  await printfulService.disconnect(shopId);
  res.status(200).json({
    success: true,
    data: { connected: false }
  });
});

/**
 * POST /api/shopify/:shopId/integrations/printful/sync
 */
export const syncPrintful = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const startedAt = new Date();

  try {
    const result = await printfulService.syncCosts(shopId);
    await recordManualIntegrationSyncLog({
      provider: 'printful',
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
      provider: 'printful',
      storeId: shopId,
      startedAt,
      status: 'failed',
      summary: {},
      error_message: err.message || String(err)
    });
    if (err.code === 'RATE_LIMITED') {
      throw new ApiError(429, err.message);
    }
    throw new ApiError(500, err.message || 'Printful sync failed');
  }
});

/**
 * POST /api/shopify/:shopId/integrations/printful/validate
 * Body: { apiKey: string }. Returns list of stores (for "select store" flow). Does not save.
 */
export const validatePrintfulToken = asyncHandler(async (req, res) => {
  const { apiKey } = req.body || {};
  if (!apiKey || typeof apiKey !== 'string') {
    throw new ApiError(400, 'apiKey is required');
  }

  const stores = await printfulService.listStoresForToken(apiKey);
  res.json({
    success: true,
    data: { stores }
  });
});
