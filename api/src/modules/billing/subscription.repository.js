import { Subscription } from '../../db/models/index.js';

class SubscriptionRepository {
    async createSubscription(data, transaction = null) {
        return await Subscription.create(data, { transaction });
    }

    async findByUserId(userId, transaction = null) {
        return await Subscription.findOne({
            where: { user_id: userId },
            order: [['created_at', 'DESC']],
            transaction
        });
    }

    async findByStripeSubscriptionId(stripeSubscriptionId, transaction = null) {
        return await Subscription.findOne({
            where: { stripe_subscription_id: stripeSubscriptionId },
            transaction
        });
    }

    async updateByStripeSubscriptionId(stripeSubscriptionId, data, transaction = null) {
        const subscription = await this.findByStripeSubscriptionId(stripeSubscriptionId, transaction);
        if (!subscription) {
            return null;
        }
        return await subscription.update(data, { transaction });
    }

    async deleteByStripeSubscriptionId(stripeSubscriptionId, transaction = null) {
        const subscription = await this.findByStripeSubscriptionId(stripeSubscriptionId, transaction);
        if (!subscription) {
            return null;
        }
        return await subscription.destroy({ transaction });
    }
}

export default new SubscriptionRepository();
