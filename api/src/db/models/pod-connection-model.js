import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const PodConnection = sequelize.define('PodConnection', {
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
  provider: {
    type: DataTypes.STRING,
    allowNull: false
  },
  api_key: {
    type: DataTypes.TEXT,
    allowNull: false,
    field: 'api_key'
  },
  printify_shop_id: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'printify_shop_id'
  },
  printful_store_id: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'printful_store_id'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'is_active'
  },
  last_synced_at: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_synced_at'
  },
  sync_status: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'sync_status'
  },
  sync_error_message: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'sync_error_message'
  }
}, {
  tableName: 'pod_connections',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

export default PodConnection;
