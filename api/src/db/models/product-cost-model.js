import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const ProductCost = sequelize.define('ProductCost', {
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
  shopify_variant_id: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'shopify_variant_id'
  },
  cost_per_unit: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    field: 'cost_per_unit'
  }
}, {
  tableName: 'product_costs',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

export default ProductCost;
