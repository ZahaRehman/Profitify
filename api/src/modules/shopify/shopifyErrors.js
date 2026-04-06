import ApiError from '../../errors/api-error.js';
import shopifyRepository from './shopify.repository.js';

export async function getShopOrThrow(shopId, userId) {
  const shop = await shopifyRepository.getShopWithToken(shopId, userId);
  if (!shop) {
    throw new ApiError(404, 'Shop not found or not connected');
  }
  return shop;
}


export function normalizeShopifyError(error, fallbackMessage = 'Request failed') {
  const msg = error.message || '';
  if (msg.includes('merchant approval')) {
    return new ApiError(403, 'This action requires additional permissions. Please reconnect your store to grant the necessary scopes.');
  }
  if (error.response?.status === 401 || error.response?.status === 403) {
    return new ApiError(403, 'Shop access token is invalid or expired. Please reconnect your store.');
  }
  return new ApiError(500, fallbackMessage);
}
