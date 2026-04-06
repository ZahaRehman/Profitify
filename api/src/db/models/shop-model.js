import { DataTypes } from 'sequelize';
import sequelize from '../index.js';
import { encrypt, decryptIfEncrypted } from '../../utils/encryption.js';

const Shop = sequelize.define('Shop', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'user_id'
  },
  shop_domain: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'shop_domain'
  },
  store_name: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'store_name'
  },
  access_token: {
    type: DataTypes.TEXT,
    allowNull: false,
    field: 'access_token',
    set(value) {
      this.setDataValue('access_token', value ? encrypt(value) : value);
    },
    get() {
      const raw = this.getDataValue('access_token');
      return decryptIfEncrypted(raw);
    }
  },
  scopes: {
    type: DataTypes.STRING,
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  },
  installed_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'installed_at'
  },
  include_tax_in_revenue: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'include_tax_in_revenue'
  },
  shopify_plan: {
    type: DataTypes.STRING(32),
    allowNull: true,
    defaultValue: 'basic',
    field: 'shopify_plan'
  },
  uses_shopify_payments: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'uses_shopify_payments'
  },
  initial_sync_status: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'complete',
    field: 'initial_sync_status'
  },
  initial_sync_completed_at: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'initial_sync_completed_at'
  },
  initial_sync_error: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'initial_sync_error'
  }
}, {
  tableName: 'shops',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

export default Shop;

