import crypto from 'crypto';
import logger from '../../utils/logger.js';
import ApiError from '../../errors/api-error.js';
import { SHOPIFY_API_SECRET } from './shopify.config.js';

class WebhookService {

  verifyWebhookHmac(rawBody, hmacHeader) {
    if (!hmacHeader) {
      throw new ApiError(401, 'Missing HMAC signature');
    }

    if (!SHOPIFY_API_SECRET) {
      logger.error('SHOPIFY_API_SECRET not configured');
      throw new ApiError(500, 'Webhook verification not configured');
    }

    // Generate HMAC from raw body (use raw bytes, no encoding)
    const generatedHash = crypto
      .createHmac('sha256', SHOPIFY_API_SECRET)
      .update(rawBody)
      .digest('base64');

    // Timing-safe comparison
    // Both HMAC header and generated hash are base64-encoded strings
    const providedHmac = Buffer.from(hmacHeader, 'base64');
    const generatedHmacBuffer = Buffer.from(generatedHash, 'base64');

    logger.debug('Shopify webhook HMAC verified', {
      generatedLength: generatedHmacBuffer.length,
      headerLength: providedHmac.length
    });

    if (
      generatedHmacBuffer.length !== providedHmac.length ||
      !crypto.timingSafeEqual(generatedHmacBuffer, providedHmac)
    ) {
      throw new ApiError(401, 'HMAC validation failed');
    }

    return true;
  }

  async handleCustomerDataRequest(data) {
    const { shop_domain, customer, orders_requested } = data;

    logger.info('Customer data request received', {
      shop: shop_domain,
      customerId: customer?.id,
      ordersRequested: orders_requested || []
    });

    // TODO: Implement actual data collection and response
    // For GDPR compliance, you must:
    // 1. Collect all customer data you store
    // 2. Send it to the customer within 30 days
    // 3. Store this request for audit purposes

    // For now, log the request
    logger.info('Customer data request logged for compliance');

    return {
      success: true,
      message: 'Customer data request received and logged'
    };
  }

  async handleCustomerRedact(data) {
    const { shop_domain, customer } = data;

    logger.info('Customer redact request received', {
      shop: shop_domain,
      customerId: customer?.id,
      customerEmail: customer?.email
    });

    // TODO: Implement actual data deletion
    // For GDPR compliance, you must:
    // 1. Delete all personally identifiable customer data
    // 2. Keep only what's legally required (e.g., financial records)
    // 3. Complete deletion within 30 days

    // For now, log the request
    logger.info('Customer redaction request logged for compliance');

    return {
      success: true,
      message: 'Customer data will be redacted'
    };
  }

  async handleShopRedact(data) {
    const { shop_domain, shop_id } = data;

    logger.info('Shop redact request received', {
      shop: shop_domain,
      shopId: shop_id
    });

    // TODO: Implement actual shop data deletion
    // For GDPR compliance, you must:
    // 1. Delete all shop-related data (after 48 hours)
    // 2. Keep only what's legally required
    // 3. This happens when a merchant uninstalls your app

    // For now, log the request
    logger.info('Shop redaction request logged for compliance');

    return {
      success: true,
      message: 'Shop data will be redacted'
    };
  }
}

export default new WebhookService();

