import api from './api';

export const createCheckoutSession = async () => {
    const response = await api.post('/subscriptions/checkout');
    return response.data.data;
};

export const getSubscriptionStatus = async () => {
    const response = await api.get('/subscriptions/status');
    return response.data.data;
};

export const verifySubscription = async () => {
    const response = await api.get('/subscriptions/verify');
    return response.data.data;
};

export const createPortalSession = async () => {
    const response = await api.post('/subscriptions/portal');
    return response.data.data;
};
