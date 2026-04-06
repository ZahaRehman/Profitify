import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const MonthlyExpense = sequelize.define('MonthlyExpense', {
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
  month: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    field: 'month'
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  label: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: true,
    defaultValue: 'USD'
  }
}, {
  tableName: 'monthly_expenses',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

export default MonthlyExpense;
