import Order from '../../db/models/order-model.js';
import OrderLineItem from '../../db/models/order-line-item-model.js';
import Refund from '../../db/models/refund-model.js';

class OrderRepository {
  
  async findOrderByStoreAndShopifyId(storeId, shopifyOrderId) {
    return await Order.findOne({
      where: {
        store_id: storeId,
        shopify_order_id: String(shopifyOrderId)
      }
    });
  }

  async upsertOrder(storeId, shopifyOrderId, fields) {
    const id = String(shopifyOrderId);
    const [order, created] = await Order.findOrCreate({
      where: {
        store_id: storeId,
        shopify_order_id: id
      },
      defaults: {
        store_id: storeId,
        shopify_order_id: id,
        order_number: fields.order_number ?? null,
        shopify_order_date: fields.shopify_order_date ?? null,
        total_price: fields.total_price ?? null,
        total_shipping: fields.total_shipping ?? null,
        subtotal_price: fields.subtotal_price ?? null,
        total_tax: fields.total_tax ?? null,
        currency: fields.currency ?? null,
        financial_status: fields.financial_status ?? null,
        customer_first_name: fields.customer_first_name ?? null,
        customer_last_name: fields.customer_last_name ?? null
      }
    });
    if (!created) {
      if (fields.order_number !== undefined) order.order_number = fields.order_number ?? order.order_number;
      if (fields.shopify_order_date !== undefined) order.shopify_order_date = fields.shopify_order_date ?? order.shopify_order_date;
      order.total_price = fields.total_price ?? order.total_price;
      if (fields.total_shipping !== undefined) order.total_shipping = fields.total_shipping ?? order.total_shipping;
      if (fields.subtotal_price !== undefined) order.subtotal_price = fields.subtotal_price ?? order.subtotal_price;
      if (fields.total_tax !== undefined) order.total_tax = fields.total_tax ?? order.total_tax;
      order.currency = fields.currency ?? order.currency;
      order.financial_status = fields.financial_status ?? order.financial_status;
      if (fields.customer_first_name !== undefined) order.customer_first_name = fields.customer_first_name ?? order.customer_first_name;
      if (fields.customer_last_name !== undefined) order.customer_last_name = fields.customer_last_name ?? order.customer_last_name;
      await order.save();
    }
    return [order, created];
  }

  /**
   * Upsert line items for an order. Replaces by order_id + shopify_line_item_id.
   */
  async upsertLineItems(orderId, lineItems) {
    if (!lineItems || lineItems.length === 0) return [];
    const results = [];
    for (const item of lineItems) {
      const shopifyLineItemId = String(item.id ?? item.shopify_line_item_id);
      const price = item.price ?? item.price_set?.shop_money?.amount ?? null;
      const shopifyVariantId = item.shopify_variant_id != null ? String(item.shopify_variant_id) : null;
      const [lineItem, created] = await OrderLineItem.findOrCreate({
        where: {
          order_id: orderId,
          shopify_line_item_id: shopifyLineItemId
        },
        defaults: {
          order_id: orderId,
          shopify_line_item_id: shopifyLineItemId,
          sku: item.sku ?? null,
          quantity: item.quantity ?? 1,
          price,
          shopify_variant_id: shopifyVariantId
        }
      });
      if (!created) {
        lineItem.sku = item.sku ?? lineItem.sku;
        lineItem.quantity = item.quantity ?? lineItem.quantity;
        lineItem.price = price ?? lineItem.price;
        if (shopifyVariantId !== undefined) lineItem.shopify_variant_id = shopifyVariantId ?? lineItem.shopify_variant_id;
        await lineItem.save();
      }
      results.push(lineItem);
    }
    return results;
  }

  /**
   * Create a refund record. Idempotent when shopify_refund_id is provided:
   * duplicate webhooks for the same Shopify refund will not create duplicate rows.
   */
  async createRefund(orderId, { amount, processed_at, shopify_refund_id }) {
    const payload = {
      order_id: orderId,
      amount: amount ?? null,
      processed_at: processed_at ? new Date(processed_at) : null
    };
    const idLong = shopify_refund_id != null ? Number(shopify_refund_id) : null;
    if (idLong != null && !Number.isNaN(idLong)) {
      const [refund] = await Refund.findOrCreate({
        where: { shopify_refund_id: idLong },
        defaults: { ...payload, shopify_refund_id: idLong }
      });
      return refund;
    }
    return await Refund.create(payload);
  }
}

export default new OrderRepository();
