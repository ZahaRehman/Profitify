import axios from 'axios';

const PRINTFUL_BASE_URL = 'https://api.printful.com';

export function createPrintfulClient(token, storeId = null) {
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
  if (storeId) {
    headers['X-PF-Store-Id'] = String(storeId);
  }
  const client = axios.create({
    baseURL: PRINTFUL_BASE_URL,
    headers
  });

  return {
    async getStores() {
      const { data } = await client.get('/stores');
      const result = data?.result ?? [];
      return Array.isArray(result) ? result : [];
    },

    async getOrders(params = {}) {
      const offset = params.offset ?? 0;
      const limit = Math.min(params.limit ?? 20, 100);
      const { data } = await client.get('/orders', { params: { offset, limit } });
      const result = data?.result ?? [];
      const paging = data?.paging ?? {};
      const hasMore = offset + (Array.isArray(result) ? result.length : 0) < (paging.total ?? 0);
      return {
        orders: Array.isArray(result) ? result : [],
        offset,
        limit,
        total: paging.total ?? 0,
        hasMore
      };
    },

    async getOrder(orderIdOrExternalId) {
      const id = String(orderIdOrExternalId).startsWith('@')
        ? orderIdOrExternalId
        : orderIdOrExternalId;
      const { data } = await client.get(`/orders/${id}`);
      return data?.result ?? data;
    },

    async getWebhooks() {
      const { data } = await client.get('/webhooks');
      return data?.result ?? data ?? {};
    },

    async createWebhook({ url, types }) {
      const { data } = await client.post('/webhooks', { url, types });
      return data?.result ?? data;
    },

    async deleteWebhooks() {
      await client.delete('/webhooks');
    }
  };
}

export function parsePrintfulOrderCosts(order) {
  const raw = order?.external_id ?? null;
  const shopOrderId = raw != null ? String(raw) : null;

  const costs = order?.costs ?? {};
  const cogsTotal = parseFloat(costs.subtotal) || 0;
  const shippingCost = parseFloat(costs.shipping) || 0;
  const fileDigitizationCost = parseFloat(costs.digitization) ?? parseFloat(costs.file_digitization) ?? 0;

  return {
    cogs_total: cogsTotal,
    shipping_cost: shippingCost,
    file_digitization_cost: fileDigitizationCost,
    shop_order_id: shopOrderId
  };
}

export default { createPrintfulClient, parsePrintfulOrderCosts };
