import axios from 'axios';
import logger from '../../utils/logger.js';
import { SHOPIFY_API_VERSION, APP_URL } from './shopify.config.js';
import { WEBHOOK_SUBSCRIPTION_MUTATION, LIST_WEBHOOKS_QUERY } from './shopify.graphql.js';

const webhookSubscriptions = [
  {
    topic: 'ORDERS_CREATE',
    address: `${APP_URL}/api/webhooks/shopify`,
    format: 'JSON'
  },
  {
    topic: 'ORDERS_UPDATED',
    address: `${APP_URL}/api/webhooks/shopify`,
    format: 'JSON'
  },
  {
    topic: 'REFUNDS_CREATE',
    address: `${APP_URL}/api/webhooks/shopify`,
    format: 'JSON'
  }
];

export async function subscribeWebhooksGraphQL(shopDomain, accessToken) {
  if (!APP_URL) {
    throw new Error('APP_URL environment variable is required for webhook subscription');
  }
  const results = [];
  const url = `https://${shopDomain}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`;

  // First, check existing webhooks to avoid duplicates
  let existingWebhooks = [];
  try {
    const listResponse = await axios.post(
      url,
      { query: LIST_WEBHOOKS_QUERY },
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );

    if (listResponse.data.data?.webhookSubscriptions?.edges) {
      existingWebhooks = listResponse.data.data.webhookSubscriptions.edges.map(
        edge => edge.node
      );
      logger.info(`Found ${existingWebhooks.length} existing webhook(s)`);
    }
  } catch (error) {
    logger.warn('Could not list existing webhooks, continuing anyway', {
      error: error.response?.data || error.message
    });
  }

  // Subscribe to each webhook
  for (const webhook of webhookSubscriptions) {
    try {
      // Check if webhook already exists
      const existing = existingWebhooks.find(
        wh => wh.callbackUrl === webhook.address && wh.topic === webhook.topic
      );

      if (existing) {
        logger.info(`Webhook ${webhook.topic} already exists`, {
          webhookId: existing.id
        });
        results.push({
          topic: webhook.topic,
          success: true,
          webhookId: existing.id,
          message: 'Already subscribed'
        });
        continue;
      }

      // Create new webhook subscription
      const variables = {
        topic: webhook.topic,
        webhookSubscription: {
          callbackUrl: webhook.address,
          format: webhook.format
        }
      };

      const response = await axios.post(
        url,
        {
          query: WEBHOOK_SUBSCRIPTION_MUTATION,
          variables
        },
        {
          headers: {
            'X-Shopify-Access-Token': accessToken,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.data.errors) {
        throw new Error(JSON.stringify(response.data.errors));
      }

      const result = response.data.data?.webhookSubscriptionCreate;

      if (result?.userErrors && result.userErrors.length > 0) {
        const errorMessage = result.userErrors.map(e => e.message).join(', ');
        throw new Error(errorMessage);
      }

      if (result?.webhookSubscription) {
        logger.info(`Subscribed to ${webhook.topic}`, {
          webhookId: result.webhookSubscription.id,
          address: webhook.address
        });

        results.push({
          topic: webhook.topic,
          success: true,
          webhookId: result.webhookSubscription.id
        });
      } else {
        throw new Error('No webhook subscription returned');
      }
    } catch (error) {
      logger.error(`Failed to subscribe to ${webhook.topic}`, {
        error: error.response?.data || error.message,
        status: error.response?.status
      });

      results.push({
        topic: webhook.topic,
        success: false,
        error: error.response?.data || error.message
      });
    }
  }

  const successful = results.filter(r => r.success).length;
  const failed = results.length - successful;

  logger.info('Webhook subscription complete', {
    total: results.length,
    successful,
    failed
  });

  return results;
}

export async function listWebhooksGraphQL(shopDomain, accessToken) {
  try {
    const url = `https://${shopDomain}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`;

    const response = await axios.post(
      url,
      { query: LIST_WEBHOOKS_QUERY },
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );

    if (response.data.errors) {
      throw new Error(JSON.stringify(response.data.errors));
    }

    const webhooks = response.data.data?.webhookSubscriptions?.edges || [];
    return webhooks.map(edge => edge.node);
  } catch (error) {
    logger.error('Failed to list webhooks', {
      error: error.response?.data || error.message
    });
    throw error;
  }
}

