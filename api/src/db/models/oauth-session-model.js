import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const OAuthSession = sequelize.define('OAuthSession', {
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
  state: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  shop_domain: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'shop_domain'
  },
  expires_at: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'expires_at'
  }
}, {
  tableName: 'oauth_sessions',
  underscored: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// Helper method to check if session is expired
OAuthSession.prototype.isExpired = function() {
  return new Date() > this.expires_at;
};

// Static method to cleanup expired sessions
OAuthSession.cleanupExpired = async function() {
  return await OAuthSession.destroy({
    where: {
      expires_at: {
        [sequelize.Sequelize.Op.lt]: new Date()
      }
    }
  });
};

export default OAuthSession;

