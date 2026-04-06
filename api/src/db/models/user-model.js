import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  password_hash: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'password_hash'
  },
  role: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'merchant'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  },
  subscription_status: {
    type: DataTypes.ENUM('incomplete', 'active', 'canceled', 'past_due'),
    allowNull: false,
    defaultValue: 'incomplete',
    field: 'subscription_status'
  },
  stripe_customer_id: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
    field: 'stripe_customer_id'
  },
  last_active_at: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_active_at'
  }
}, {
  tableName: 'users',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

export default User;

