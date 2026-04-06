import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const Refund = sequelize.define('Refund', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  shopify_refund_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
    unique: true,
    field: 'shopify_refund_id'
  },
  order_id: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'order_id'
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true
  },
  processed_at: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'processed_at'
  }
}, {
  tableName: 'refunds',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

export default Refund;
