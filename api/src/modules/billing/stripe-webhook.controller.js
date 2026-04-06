import stripe, { STRIPE_WEBHOOK_SECRET } from '../../config/stripe-config.js';
import subscriptionService from './subscription.service.js';
import logger from '../../utils/logger.js';

export const handleStripeWebhook = async (req, res, next) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        logger.error(`Webhook signature verification failed: ${err.message}`);
        return res.status(400).json({ error: `Webhook Error: ${err.message}` });
    }

    try {
        switch (event.type) {
            case 'checkout.session.completed':
                await subscriptionService.handleCheckoutCompleted(event.data.object);
                break;

            case 'customer.subscription.updated':
                await subscriptionService.handleSubscriptionUpdated(event.data.object);
                break;

            case 'customer.subscription.deleted':
                await subscriptionService.handleSubscriptionDeleted(event.data.object);
                break;

            case 'invoice.payment_succeeded':
                await subscriptionService.handleInvoicePaid(event.data.object);
                break;

            case 'invoice.payment_failed':
                logger.warn(`Payment failed for subscription: ${event.data.object.subscription}`);
                break;

            default:
                logger.info(`Unhandled event type: ${event.type}`);
        }

        res.status(200).json({ received: true });
    } catch (error) {
        logger.error(`Error processing webhook: ${error.message}`);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
};
