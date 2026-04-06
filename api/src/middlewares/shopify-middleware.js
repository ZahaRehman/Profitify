import shopifyRepository from '../modules/shopify/shopify.repository.js';
import ApiError from '../errors/api-error.js';
import asyncHandler from '../utils/async-handler.js';

/**
 * Middleware to verify that the authenticated user owns the shop
 * Used on routes like /api/shopify/:shopId/orders
 */
export const verifyShopOwnership = asyncHandler(async (req, res, next) => {
  const { shopId } = req.params;
  const userId = req.user.id;

  if (!shopId) {
    throw new ApiError(400, 'Shop ID is required');
  }

  const shop = await shopifyRepository.getShopByIdAndUserId(shopId, userId);

  if (!shop) {
    throw new ApiError(404, 'Shop not found or you do not have access to this shop');
  }

  // Attach shop to request for use in controller
  req.shop = shop;
  next();
});

