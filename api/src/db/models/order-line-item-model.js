import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const OrderLineItem = sequelize.define('OrderLineItem', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  order_id: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'order_id'
  },
  shopify_line_item_id: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'shopify_line_item_id'
  },
  sku: {
    type: DataTypes.STRING,
    allowNull: true
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1
  },
  price: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true
  },
  shopify_variant_id: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'shopify_variant_id'
  }
}, {
  tableName: 'order_line_items',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

export default OrderLineItem;
