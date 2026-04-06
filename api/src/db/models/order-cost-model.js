import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const OrderCost = sequelize.define('OrderCost', {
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
  order_number: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'order_number'
  },
  order_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    field: 'order_date'
  },
  revenue: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true
  },
  cogs_total: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    field: 'cogs_total'
  },
  shipping_cost: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    defaultValue: 0,
    field: 'shipping_cost'
  },
  file_digitization_cost: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    defaultValue: 0,
    field: 'file_digitization_cost'
  },
  payment_fee: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    field: 'payment_fee'
  },
  shopify_fee: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    defaultValue: 0,
    field: 'shopify_fee'
  },
  refund_amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    defaultValue: 0,
    field: 'refund_amount'
  },
  profit: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true
  },
  status: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'missing_cost'
  },
  cogs_source: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'cogs_source'
  },
  shipping_cost_source: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'shipping_cost_source'
  },
  pod_order_id: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'pod_order_id'
  }
}, {
  tableName: 'order_costs',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

export default OrderCost;
