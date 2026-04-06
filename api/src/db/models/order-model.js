import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  store_id: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'store_id'
  },
  shopify_order_id: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'shopify_order_id'
  },
  total_price: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    field: 'total_price'
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: true
  },
  financial_status: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'financial_status'
  },
  order_number: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'order_number'
  },
  total_shipping: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    field: 'total_shipping'
  },
  subtotal_price: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    field: 'subtotal_price'
  },
  total_tax: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    field: 'total_tax'
  },
  customer_first_name: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'customer_first_name'
  },
  customer_last_name: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'customer_last_name'
  },
  /** Calendar date from Shopify order `created_at` (not DB row insert time). */
  shopify_order_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    field: 'shopify_order_date'
  }
}, {
  tableName: 'orders',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

export default Order;
