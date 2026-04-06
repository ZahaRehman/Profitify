import subscriptionService from './subscription.service.js';
import asyncHandler from '../../utils/async-handler.js';

export const createCheckoutSession = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const userEmail = req.user.email;

    const checkoutUrl = await subscriptionService.createCheckoutSession(userId, userEmail);

    res.status(200).json({
        success: true,
        data: { checkout_url: checkoutUrl }
    });
});

export const getSubscriptionStatus = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const subscription = await subscriptionService.getUserSubscription(userId);

    res.status(200).json({
        success: true,
        data: { subscription }
    });
});

export const verifySubscription = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const isActive = await subscriptionService.verifySubscriptionStatus(userId);

    res.status(200).json({
        success: true,
        data: { is_active: isActive }
    });
});

export const createPortalSession = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const portalUrl = await subscriptionService.createPortalSession(userId);

    res.status(200).json({
        success: true,
        data: { portal_url: portalUrl }
    });
});
