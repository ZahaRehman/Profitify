import webhookService from './webhook.service.js';
import * as orderWebhookService from './order-webhook.service.js';
import asyncHandler from '../../utils/async-handler.js';
import ApiError from '../../errors/api-error.js';
import logger from '../../utils/logger.js';

const ORDER_TOPICS = ['orders/create', 'orders/updated'];
const REFUND_TOPIC = 'refunds/create';

function validateShopifyWebhookPayload(req) {
  if (req.method === 'GET') return { method: 'GET' };
  const topic = req.get('X-Shopify-Topic');
  const shopDomain = req.get('X-Shopify-Shop-Domain');
  const rawBody = req.body;
  if (!Buffer.isBuffer(rawBody)) {
    throw new ApiError(400, 'Invalid request body: expected raw Buffer');
  }
  webhookService.verifyWebhookHmac(rawBody, req.get('X-Shopify-Hmac-Sha256'));
  logger.info('Shopify webhook validated', { topic, shopDomain });
  const data = JSON.parse(rawBody.toString('utf8'));
  return { method: 'POST', topic, shopDomain, data };
}

export const handleUnifiedWebhook = asyncHandler(async (req, res) => {
  const payload = validateShopifyWebhookPayload(req);
  if (payload.method === 'GET') {
    return res.status(200).json({ message: 'Webhook endpoint verified' });
  }
  let result;
  switch (payload.topic) {
    case 'customers/data_request':
      result = await webhookService.handleCustomerDataRequest(payload.data);
      break;
    case 'customers/redact':
      result = await webhookService.handleCustomerRedact(payload.data);
      break;
    case 'shop/redact':
      result = await webhookService.handleShopRedact(payload.data);
      break;
    default:
      throw new ApiError(400, `Unknown webhook topic: ${payload.topic}`);
  }

  res.status(200).json({
    success: true,
    message: result.message
  });
});

export const handleShopifyOrderWebhook = asyncHandler(async (req, res) => {
  const payload = validateShopifyWebhookPayload(req);
  if (payload.method === 'GET') {
    return res.status(200).json({ message: 'Webhook endpoint verified' });
  }
  if (!payload.topic) {
    throw new ApiError(400, 'Missing X-Shopify-Topic');
  }
  let result;
  if (ORDER_TOPICS.includes(payload.topic)) {
    result = await orderWebhookService.handleOrdersCreate(payload.data, payload.shopDomain);
  } else if (payload.topic === REFUND_TOPIC) {
    result = await orderWebhookService.handleRefundsCreate(payload.data, payload.shopDomain);
  } else {
    throw new ApiError(400, `Unknown webhook topic: ${payload.topic}`);
  }
  res.status(200).json({ success: true, message: result.message });
});
