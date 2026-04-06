import Shop from '../../db/models/shop-model.js';
import OAuthSession from '../../db/models/oauth-session-model.js';
import { Op } from 'sequelize';

class ShopifyRepository {
  // OAuth Session Methods
  async saveOAuthState(userId, state, shopDomain, expiresAt) {
    return await OAuthSession.create({
      user_id: userId,
      state,
      shop_domain: shopDomain,
      expires_at: expiresAt
    });
  }

  async getOAuthState(state) {
    return await OAuthSession.findOne({
      where: { state }
    });
  }

  async deleteOAuthState(state) {
    return await OAuthSession.destroy({
      where: { state }
    });
  }

  async cleanupExpiredSessions() {
    return await OAuthSession.destroy({
      where: {
        expires_at: {
          [Op.lt]: new Date()
        }
      }
    });
  }

  // Shop Methods
  async createShop(userId, shopDomain, accessToken, scopes) {
    return await Shop.create({
      user_id: userId,
      shop_domain: shopDomain,
      access_token: accessToken,
      scopes,
      is_active: true,
      installed_at: new Date(),
      initial_sync_status: 'in_progress',
      initial_sync_completed_at: null,
      initial_sync_error: null
    });
  }

  async updateShop(userId, shopDomain, accessToken, scopes) {
    const shop = await Shop.findOne({
      where: {
        user_id: userId,
        shop_domain: shopDomain
      }
    });

    if (shop) {
      shop.access_token = accessToken;
      shop.scopes = scopes;
      shop.is_active = true;
      shop.installed_at = new Date();
      shop.initial_sync_status = 'in_progress';
      shop.initial_sync_completed_at = null;
      shop.initial_sync_error = null;
      await shop.save();
      return shop;
    }

    return null;
  }

  async upsertShop(userId, shopDomain, accessToken, scopes) {
    const existingShop = await this.getShopByDomain(userId, shopDomain);

    if (existingShop) {
      return await this.updateShop(userId, shopDomain, accessToken, scopes);
    } else {
      return await this.createShop(userId, shopDomain, accessToken, scopes);
    }
  }

  async getShopsByUserId(userId) {
    return await Shop.findAll({
      where: {
        user_id: userId,
        is_active: true
      },
      attributes: [
        'id',
        'shop_domain',
        'scopes',
        'is_active',
        'installed_at',
        'created_at',
        'initial_sync_status',
        'initial_sync_completed_at',
        'initial_sync_error'
      ],
      order: [['installed_at', 'DESC']]
    });
  }

  async getShopById(shopId) {
    return await Shop.findByPk(shopId);
  }

  async getShopByIdAndUserId(shopId, userId) {
    return await Shop.findOne({
      where: {
        id: shopId,
        user_id: userId
      }
    });
  }

  async getShopByDomain(userId, shopDomain) {
    return await Shop.findOne({
      where: {
        user_id: userId,
        shop_domain: shopDomain
      }
    });
  }

  async deleteShop(shopId, userId) {
    return await Shop.destroy({
      where: {
        id: shopId,
        user_id: userId
      }
    });
  }

  async deactivateShop(shopId, userId) {
    const shop = await this.getShopByIdAndUserId(shopId, userId);
    if (shop) {
      shop.is_active = false;
      await shop.save();
      return shop;
    }
    return null;
  }

  async getShopWithToken(shopId, userId) {
    // This method returns the shop with decrypted access token
    const shop = await Shop.findOne({
      where: {
        id: shopId,
        user_id: userId,
        is_active: true
      }
    });
    return shop;
  }

  /**
   * Find all active shops by domain (for webhooks: one domain can be connected by multiple users).
   */
  async getActiveShopsByDomain(shopDomain) {
    return await Shop.findAll({
      where: {
        shop_domain: shopDomain,
        is_active: true
      }
    });
  }
}

export default new ShopifyRepository();

