import axios from 'axios';

const PRINTIFY_BASE_URL = 'https://api.printify.com/v1';


export function createPrintifyClient(token) {
  const client = axios.create({
    baseURL: PRINTIFY_BASE_URL,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  return {
    async getShops() {
      const { data } = await client.get('/shops.json');
      return Array.isArray(data) ? data : [];
    },

    async getOrders(printifyShopId, params = {}) {
      const page = params.page ?? 1;
      const limit = Math.min(params.limit ?? 10, 10);
      const { data } = await client.get(`/shops/${printifyShopId}/orders.json`, {
        params: { page, limit }
      });
      const orders = data?.data ?? [];
      const currentPage = data?.current_page ?? page;
      const lastPage = data?.last_page ?? 1;
      const hasMore = currentPage < lastPage;
      return { orders, currentPage, hasMore };
    },

    async getOrder(printifyShopId, orderId) {
      const { data } = await client.get(`/shops/${printifyShopId}/orders/${orderId}.json`);
      return data;
    },

    async getWebhooks(printifyShopId) {
      const { data } = await client.get(`/shops/${printifyShopId}/webhooks.json`);
      return Array.isArray(data) ? data : [];
    },

    async createWebhook(printifyShopId, { topic, url, secret }) {
      const body = { topic, url };
      if (secret) body.secret = secret;
      const { data } = await client.post(`/shops/${printifyShopId}/webhooks.json`, body);
      return data;
    },

    async deleteWebhook(printifyShopId, webhookId, host) {
      await client.delete(`/shops/${printifyShopId}/webhooks/${webhookId}.json`, {
        params: { host }
      });
    }
  };
}


export function parsePrintifyOrderCosts(pOrder) {
  const raw = pOrder.metadata?.shop_order_id ?? pOrder.shop_order_id ?? null;
  const shopOrderId = raw != null ? String(raw) : null;

  let cogsTotal = 0;
  if (Array.isArray(pOrder.line_items)) {
    for (const li of pOrder.line_items) {
      const cost = parseInt(li.cost, 10) || 0;
      const qty = parseInt(li.quantity, 10) || 1;
      cogsTotal += cost * qty;
    }
  }
  cogsTotal = cogsTotal / 100;

  const totalShipping = parseInt(pOrder.total_shipping, 10) || 0;
  const shippingCost = totalShipping / 100;

  // File digitization / design fee (Printify may expose as total_digitization in cents or in cost_breakdown)
  let fileDigitizationCost = 0;
  const digitizationCents = pOrder.total_digitization ?? pOrder.digitization ?? pOrder.cost_breakdown?.digitization ?? pOrder.cost_breakdown?.file_digitization ?? 0;
  fileDigitizationCost = (parseInt(digitizationCents, 10) || 0) / 100;

  return {
    cogs_total: cogsTotal,
    shipping_cost: shippingCost,
    file_digitization_cost: fileDigitizationCost,
    shop_order_id: shopOrderId
  };
}

export default { createPrintifyClient, parsePrintifyOrderCosts };
