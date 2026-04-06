import ApiError from '../errors/api-error.js';
import subscriptionService from '../modules/billing/subscription.service.js';

export const requireActiveSubscription = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const hasActiveSubscription = await subscriptionService.verifySubscriptionStatus(userId);

        if (!hasActiveSubscription) {
            throw new ApiError(403, 'Active subscription required to access this resource');
        }

        next();
    } catch (error) {
        next(error);
    }
};
