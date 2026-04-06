import stripe, { STRIPE_PRICE_ID, STRIPE_SUCCESS_URL, STRIPE_CANCEL_URL, STRIPE_RETURN_URL } from '../../config/stripe-config.js';
import subscriptionRepository from './subscription.repository.js';
import * as authRepository from '../auth/auth.repository.js';
import ApiError from '../../errors/api-error.js';
import logger from '../../utils/logger.js';
import sequelize from '../../db/index.js';

class SubscriptionService {
    _stripeTimestampToDate(timestamp) {
        if (!timestamp) return null;
        const date = new Date(timestamp * 1000);
        return isNaN(date.getTime()) ? null : date;
    }

    async createCheckoutSession(userId, userEmail) {
        const user = await authRepository.findUserById(userId);
        if (!user) {
            throw new ApiError(404, 'User not found');
        }

        let customerId = user.stripe_customer_id;

        if (!customerId) {
            const customer = await stripe.customers.create({
                email: userEmail,
                metadata: {
                    user_id: userId
                }
            });
            customerId = customer.id;
            await authRepository.updateStripeCustomerId(userId, customerId);
        }

        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            payment_method_types: ['card'],
            line_items: [
                {
                    price: STRIPE_PRICE_ID,
                    quantity: 1
                }
            ],
            mode: 'subscription',
            subscription_data: {
                metadata: {
                    user_id: userId
                }
            },
            success_url: STRIPE_SUCCESS_URL,
            cancel_url: STRIPE_CANCEL_URL,
            metadata: {
                user_id: userId
            }
        });

        return session.url;
    }

    async createPortalSession(userId) {
        const user = await authRepository.findUserById(userId);
        if (!user) {
            throw new ApiError(404, 'User not found');
        }

        if (!user.stripe_customer_id) {
            throw new ApiError(400, 'User does not have a Stripe customer record');
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: user.stripe_customer_id,
            return_url: STRIPE_RETURN_URL,
        });

        return session.url;
    }

    async handleCheckoutCompleted(session) {
        const userId = session.metadata.user_id;
        const subscriptionId = session.subscription;
        const customerId = session.customer;

        const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);

        // Use a transaction to ensure atomicity between user and subscription updates
        const transaction = await sequelize.transaction();

        try {
            await authRepository.updateSubscriptionStatus(userId, 'active', transaction);

            const existingSubscription = await subscriptionRepository.findByUserId(userId, transaction);

            if (existingSubscription) {
                await subscriptionRepository.updateByStripeSubscriptionId(
                    existingSubscription.stripe_subscription_id,
                    {
                        stripe_subscription_id: stripeSubscription.id,
                        stripe_customer_id: customerId,
                        stripe_price_id: stripeSubscription.items.data[0].price.id,
                        status: stripeSubscription.status,
                        current_period_start: this._stripeTimestampToDate(stripeSubscription.current_period_start),
                        current_period_end: this._stripeTimestampToDate(stripeSubscription.current_period_end),
                        canceled_at: this._stripeTimestampToDate(stripeSubscription.canceled_at),
                        cancel_at_period_end: stripeSubscription.cancel_at_period_end
                    },
                    transaction
                );
            } else {
                await subscriptionRepository.createSubscription({
                    user_id: userId,
                    stripe_subscription_id: stripeSubscription.id,
                    stripe_customer_id: customerId,
                    stripe_price_id: stripeSubscription.items.data[0].price.id,
                    status: stripeSubscription.status,
                    current_period_start: this._stripeTimestampToDate(stripeSubscription.current_period_start),
                    current_period_end: this._stripeTimestampToDate(stripeSubscription.current_period_end),
                    canceled_at: this._stripeTimestampToDate(stripeSubscription.canceled_at),
                    cancel_at_period_end: stripeSubscription.cancel_at_period_end
                }, transaction);
            }

            // Commit the transaction
            await transaction.commit();
            logger.info(`Checkout completed successfully for user ${userId}, subscription ${subscriptionId}`);
        } catch (error) {
            // Rollback on error
            await transaction.rollback();
            logger.error(`Transaction failed in handleCheckoutCompleted for user ${userId}:`, error);
            throw error;
        }
    }

    async handleSubscriptionUpdated(subscription) {
        // Use a transaction to ensure atomicity between subscription and user updates
        const transaction = await sequelize.transaction();

        try {
            // 1. Update the Subscription record itself first (doesn't need user_id metadata)
            // We do NOT update current_period_start/end here because users want to preserve their 
            // existing billing cycle dates when canceling or updating metadata.

            // If cancel_at_period_end is true, we treat it as 'canceled' in our system
            // even if Stripe's status is still 'active' (active until period end).
            const effectiveStatus = subscription.cancel_at_period_end ? 'canceled' : subscription.status;

            const updateData = {
                status: effectiveStatus,
                canceled_at: this._stripeTimestampToDate(subscription.canceled_at),
                cancel_at_period_end: subscription.cancel_at_period_end
            };

            await subscriptionRepository.updateByStripeSubscriptionId(subscription.id, updateData, transaction);
            logger.info(`Subscription ${subscription.id} updated in database with status ${effectiveStatus}.`);

            // 2. Update the User's overall status if we can identify them
            let userId = subscription.metadata?.user_id;

            // Fallback: lookup subscription in DB if metadata is missing
            if (!userId) {
                const dbSubscription = await subscriptionRepository.findByStripeSubscriptionId(subscription.id, transaction);
                userId = dbSubscription?.user_id;
            }

            if (userId) {
                const statusMap = {
                    'active': 'active',
                    'canceled': 'canceled',
                    'past_due': 'past_due',
                    'incomplete': 'incomplete',
                    'trialing': 'active'
                };

                const mappedStatus = statusMap[effectiveStatus] || 'incomplete';
                await authRepository.updateSubscriptionStatus(userId, mappedStatus, transaction);
            } else {
                logger.warn(`No user_id found in metadata or database for subscription update: ${subscription.id}. Skipped user status update.`);
            }

            // Commit the transaction
            await transaction.commit();
        } catch (error) {
            // Rollback on error
            await transaction.rollback();
            logger.error(`Transaction failed in handleSubscriptionUpdated for subscription ${subscription.id}:`, error);
            throw error;
        }
    }

    async handleInvoicePaid(invoice) {
        if (invoice.billing_reason === 'subscription_create') {
            return;
        }

        const subscriptionId = invoice.subscription;
        if (!subscriptionId) return;

        const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);

        // Use a transaction to ensure atomicity between subscription and user updates
        const transaction = await sequelize.transaction();

        try {
            const effectiveStatus = stripeSubscription.cancel_at_period_end ? 'canceled' : stripeSubscription.status;

            await subscriptionRepository.updateByStripeSubscriptionId(subscriptionId, {
                status: effectiveStatus,
                current_period_start: this._stripeTimestampToDate(stripeSubscription.current_period_start),
                current_period_end: this._stripeTimestampToDate(stripeSubscription.current_period_end),
                cancel_at_period_end: stripeSubscription.cancel_at_period_end,
                canceled_at: this._stripeTimestampToDate(stripeSubscription.canceled_at)
            }, transaction);

            let userId = stripeSubscription.metadata?.user_id;

            // Fallback: lookup subscription in DB if metadata is missing
            if (!userId) {
                const dbSubscription = await subscriptionRepository.findByStripeSubscriptionId(subscriptionId, transaction);
                userId = dbSubscription?.user_id;
            }

            if (userId) {
                const statusMap = {
                    'active': 'active',
                    'canceled': 'canceled',
                    'past_due': 'past_due',
                    'incomplete': 'incomplete',
                    'trialing': 'active'
                };

                const mappedStatus = statusMap[effectiveStatus] || 'incomplete';
                await authRepository.updateSubscriptionStatus(userId, mappedStatus, transaction);
            }

            // Commit the transaction
            await transaction.commit();
            logger.info(`Invoice paid successfully for subscription ${subscriptionId}`);
        } catch (error) {
            // Rollback on error
            await transaction.rollback();
            logger.error(`Transaction failed in handleInvoicePaid for subscription ${subscriptionId}:`, error);
            throw error;
        }
    }

    async handleSubscriptionDeleted(subscription) {
        // Use a transaction to ensure atomicity between subscription and user updates
        const transaction = await sequelize.transaction();

        try {
            let userId = subscription.metadata?.user_id;

            // Fallback: lookup subscription in DB if metadata is missing
            if (!userId) {
                const dbSubscription = await subscriptionRepository.findByStripeSubscriptionId(subscription.id, transaction);
                userId = dbSubscription?.user_id;
            }

            if (userId) {
                await authRepository.updateSubscriptionStatus(userId, 'canceled', transaction);
            } else {
                logger.warn(`User not found for subscription deletion: ${subscription.id} (metadata/db lookup failed)`);
            }

            await subscriptionRepository.updateByStripeSubscriptionId(subscription.id, {
                status: 'canceled',
                canceled_at: this._stripeTimestampToDate(subscription.canceled_at) || new Date(),
                cancel_at_period_end: true
            }, transaction);

            // Commit the transaction
            await transaction.commit();
            logger.info(`Subscription deleted successfully: ${subscription.id}`);
        } catch (error) {
            // Rollback on error
            await transaction.rollback();
            logger.error(`Transaction failed in handleSubscriptionDeleted for subscription ${subscription.id}:`, error);
            throw error;
        }
    }

    async getUserSubscription(userId) {
        return await subscriptionRepository.findByUserId(userId);
    }

    async verifySubscriptionStatus(userId) {
        const user = await authRepository.findUserById(userId);
        if (!user) {
            return false;
        }

        if (user.subscription_status === 'active') {
            return true;
        }

        const subscription = await subscriptionRepository.findByUserId(userId);
        if (!subscription) {
            return false;
        }

        const isActive = subscription.status === 'active' || subscription.status === 'trialing';
        const isWithinPeriod = subscription.cancel_at_period_end && new Date() < new Date(subscription.current_period_end);

        return isActive || isWithinPeriod;
    }
}

export default new SubscriptionService();
