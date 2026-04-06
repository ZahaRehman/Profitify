import User from './user-model.js';
import Shop from './shop-model.js';
import OAuthSession from './oauth-session-model.js';
import Subscription from './subscription-model.js';
import Order from './order-model.js';
import OrderLineItem from './order-line-item-model.js';
import Refund from './refund-model.js';
import OrderCost from './order-cost-model.js';
import ProductCost from './product-cost-model.js';
import PodConnection from './pod-connection-model.js';
import MonthlyExpense from './monthly-expense-model.js';
import SyncLog from './sync-log-model.js';

User.hasMany(Shop, {
  foreignKey: 'user_id',
  as: 'shops'
});

Shop.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user'
});

User.hasMany(OAuthSession, {
  foreignKey: 'user_id',
  as: 'oauthSessions'
});

OAuthSession.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user'
});

User.hasMany(Subscription, {
  foreignKey: 'user_id',
  as: 'subscriptions'
});

Subscription.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user'
});

Shop.hasMany(Order, {
  foreignKey: 'store_id',
  as: 'orders'
});

Order.belongsTo(Shop, {
  foreignKey: 'store_id',
  as: 'shop'
});

Order.hasMany(OrderLineItem, {
  foreignKey: 'order_id',
  as: 'lineItems'
});

OrderLineItem.belongsTo(Order, {
  foreignKey: 'order_id',
  as: 'order'
});

Order.hasMany(Refund, {
  foreignKey: 'order_id',
  as: 'refunds'
});

Refund.belongsTo(Order, {
  foreignKey: 'order_id',
  as: 'order'
});

Shop.hasMany(OrderCost, {
  foreignKey: 'store_id',
  as: 'orderCosts'
});

OrderCost.belongsTo(Shop, {
  foreignKey: 'store_id',
  as: 'shop'
});

Shop.hasMany(ProductCost, {
  foreignKey: 'store_id',
  as: 'productCosts'
});

ProductCost.belongsTo(Shop, {
  foreignKey: 'store_id',
  as: 'shop'
});

Shop.hasMany(PodConnection, {
  foreignKey: 'store_id',
  as: 'podConnections'
});

PodConnection.belongsTo(Shop, {
  foreignKey: 'store_id',
  as: 'shop'
});

Shop.hasMany(MonthlyExpense, {
  foreignKey: 'store_id',
  as: 'monthlyExpenses'
});

MonthlyExpense.belongsTo(Shop, {
  foreignKey: 'store_id',
  as: 'shop'
});

export { User, Shop, OAuthSession, Subscription, Order, OrderLineItem, Refund, OrderCost, ProductCost, PodConnection, MonthlyExpense, SyncLog };
export default { User, Shop, OAuthSession, Subscription, Order, OrderLineItem, Refund, OrderCost, ProductCost, PodConnection, MonthlyExpense, SyncLog };

