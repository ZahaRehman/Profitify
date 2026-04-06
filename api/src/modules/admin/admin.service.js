
import adminRepository from './admin.repository.js';
import ApiError from '../../errors/api-error.js';
import { recalculateOrderCostsRecent } from '../shopify/order-profit.service.js';

function subscriptionLabel(status) {
    if (!status) return '—';
    const map = {
        active: 'Active',
        trialing: 'Trialing',
        canceled: 'Cancelled',
        cancelled: 'Cancelled',
        past_due: 'Past Due',
        incomplete: 'Incomplete'
    };
    return map[status] || status;
}

class AdminService {
    async getDashboardStats() {
        return await adminRepository.getStats();
    }

    async listMerchants(params) {
        const result = await adminRepository.listMerchants(params);
        const rows = result.rows.map((r) => ({
            ...r,
            products_count: Number(r.products_count) || 0,
            orders_tracked: Number(r.orders_tracked) || 0,
            total_profit_tracked: parseFloat(r.total_profit_tracked) || 0,
            subscription_label: subscriptionLabel(r.subscription_status)
        }));
        return { count: result.count, rows };
    }

    async getMerchantDetails(merchantId) {
        const merchant = await adminRepository.getMerchantById(merchantId);
        if (!merchant) {
            throw new ApiError(404, 'Merchant not found');
        }
        return merchant.toJSON();
    }

    async updateMerchantStatus(merchantId, status, reason, adminId) {
        const merchant = await adminRepository.getMerchantById(merchantId);
        if (!merchant) {
            throw new ApiError(404, 'Merchant not found');
        }

        const isActive = status === 'active';
        await merchant.update({ is_active: isActive });

        await adminRepository.logAction(
            adminId,
            isActive ? 'ACTIVATE_MERCHANT' : 'SUSPEND_MERCHANT',
            'USER',
            merchantId,
            { reason }
        );

        return merchant.toJSON();
    }

    async addAdminNote(merchantId, content, adminId) {
        await adminRepository.logAction(
            adminId,
            'ADD_NOTE',
            'USER',
            merchantId,
            { content }
        );
        return { success: true };
    }

    async listAdminLogs(params) {
        return await adminRepository.listAdminLogs(params);
    }

    /**
     * Recompute order_costs for recent orders (for nightly/cron or manual trigger).
     * @param {string|null} storeId - Optional; if provided only this store.
     * @param {number} days - Days back (default 7).
     */
    async recalculateOrderCosts(storeId, days) {
        return await recalculateOrderCostsRecent(storeId, days);
    }
}

export default new AdminService();
