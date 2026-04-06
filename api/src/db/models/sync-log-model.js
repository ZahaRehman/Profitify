import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const SyncLog = sequelize.define(
  'SyncLog',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    job_name: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'job_name'
    },
    started_at: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'started_at'
    },
    finished_at: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'finished_at'
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false
    },
    summary: {
      type: DataTypes.JSONB,
      allowNull: true
    },
    error_message: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'error_message'
    }
  },
  {
    tableName: 'sync_logs',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  }
);

export default SyncLog;
