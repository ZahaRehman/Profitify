import api from './api';

const shopifyService = {
  getShops: () => {
    return api.get('/shopify/shops');
  },

  initiateAuth: (shopDomain) => {
    return api.get('/shopify/auth', { params: { shop: shopDomain } });
  },

  disconnectShop: (shopId) => {
    return api.delete(`/shopify/shops/${shopId}`);
  },

  getOrders: (shopId, params = {}) => {
    return api.get(`/shopify/${shopId}/orders`, { params });
  },

  getProducts: (shopId, params = {}) => {
    return api.get(`/shopify/${shopId}/products`, { params });
  },

  getCustomers: (shopId, params = {}) => {
    return api.get(`/shopify/${shopId}/customers`, { params });
  },

  getProductWeights: (shopId, variantIds) => {
    return api.post(`/shopify/${shopId}/product-weights`, { variant_ids: variantIds });
  },

  getProductCosts: (shopId) => {
    return api.get(`/shopify/${shopId}/product-costs`);
  },

  putProductCosts: (shopId, costs) => {
    return api.put(`/shopify/${shopId}/product-costs`, { costs });
  },

  // Printify integration
  getPrintifyStatus: (shopId) => api.get(`/shopify/${shopId}/integrations/printify`),
  connectPrintify: (shopId, body) => api.post(`/shopify/${shopId}/integrations/printify/connect`, body),
  disconnectPrintify: (shopId) => api.delete(`/shopify/${shopId}/integrations/printify`),
  syncPrintify: (shopId) => api.post(`/shopify/${shopId}/integrations/printify/sync`),
  validatePrintifyToken: (shopId, body) => api.post(`/shopify/${shopId}/integrations/printify/validate`, body),

  // Printful integration
  getPrintfulStatus: (shopId) => api.get(`/shopify/${shopId}/integrations/printful`),
  connectPrintful: (shopId, body) => api.post(`/shopify/${shopId}/integrations/printful/connect`, body),
  disconnectPrintful: (shopId) => api.delete(`/shopify/${shopId}/integrations/printful`),
  syncPrintful: (shopId) => api.post(`/shopify/${shopId}/integrations/printful/sync`),
  validatePrintfulToken: (shopId, body) => api.post(`/shopify/${shopId}/integrations/printful/validate`, body),

  // Shop fee/plan settings
  getShopSettings: (shopId) => api.get(`/shopify/${shopId}/settings`),
  updateShopSettings: (shopId, body) => api.put(`/shopify/${shopId}/settings`, body),

  // Profit (dashboard, products, orders)
  getProfitSummary: (shopId, params = {}) => api.get(`/shopify/${shopId}/profit/summary`, { params }),
  getProfitDaily: (shopId, params = {}) => api.get(`/shopify/${shopId}/profit/daily`, { params }),
  getProfitByOrder: (shopId, params = {}) => api.get(`/shopify/${shopId}/profit/by-order`, { params }),
  getProfitByProduct: (shopId, params = {}) => api.get(`/shopify/${shopId}/profit/by-product`, { params }),
  getOrderProfit: (shopId, shopifyOrderId) => api.get(`/shopify/${shopId}/orders/${shopifyOrderId}/profit`),
  getOrderDetails: (shopId, shopifyOrderId) => api.get(`/shopify/${shopId}/orders/${shopifyOrderId}/details`),

  // Manual completion for orders missing POD-synced costs
  updateMissingOrderCost: (shopId, shopifyOrderId, body) =>
    api.put(`/shopify/${shopId}/order-costs/missing/${shopifyOrderId}`, body),
  bulkUpdateMissingOrderCosts: (shopId, body) =>
    api.post(`/shopify/${shopId}/order-costs/missing/bulk`, body),

  // Expenses & P&L
  getExpenses: (shopId, params = {}) => api.get(`/shopify/${shopId}/expenses`, { params }),
  createExpense: (shopId, body) => api.post(`/shopify/${shopId}/expenses`, body),
  updateExpense: (shopId, expenseId, body) => api.put(`/shopify/${shopId}/expenses/${expenseId}`, body),
  deleteExpense: (shopId, expenseId) => api.delete(`/shopify/${shopId}/expenses/${expenseId}`),
  getPnl: (shopId, month) => api.get(`/shopify/${shopId}/pnl/${month}`),

  exportOrdersCsv: (shopId, params = {}) =>
    api.get(`/shopify/${shopId}/export/orders.csv`, { params, responseType: 'blob' }).then((res) => {
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.setAttribute('download', 'orders-profit.csv');
      a.click();
      window.URL.revokeObjectURL(url);
    }),
  exportProductsCsv: (shopId, params = {}) =>
    api.get(`/shopify/${shopId}/export/products.csv`, { params, responseType: 'blob' }).then((res) => {
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.setAttribute('download', 'products-profit.csv');
      a.click();
      window.URL.revokeObjectURL(url);
    }),
};

export default shopifyService;
