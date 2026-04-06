import { useState, useEffect, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Skeleton from "../../components/ui/Skeleton";

const formatCurrency = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n ?? 0);

const Merchants = () => {
  const [searchParams] = useSearchParams();
  const syncErrorsOnly =
    searchParams.get("sync_errors") === "1" || searchParams.get("sync_errors") === "true";

  const [merchants, setMerchants] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [togglingIds, setTogglingIds] = useState(new Set());
  const { error: showError, success } = useToast();

  const fetchMerchants = useCallback(async () => {
    setLoading(true);
    try {
      const params = syncErrorsOnly ? { sync_errors_only: "true" } : {};
      const response = await api.get("/admin/merchants", { params });
      setMerchants(response.data.data.rows || []);
      setTotalCount(response.data.data.count ?? 0);
    } catch (err) {
      showError("Failed to fetch merchants");
    } finally {
      setLoading(false);
    }
  }, [syncErrorsOnly, showError]);

  useEffect(() => {
    fetchMerchants();
  }, [fetchMerchants]);

  const toggleStatus = async (merchantId, currentStatus) => {
    if (togglingIds.has(merchantId)) return;

    if (currentStatus) {
      if (!window.confirm("Disable this merchant? They will not be able to sign in.")) return;
    }

    setTogglingIds((prev) => new Set(prev).add(merchantId));

    try {
      const newStatus = currentStatus ? "inactive" : "active";
      await api.patch(`/admin/merchants/${merchantId}/status`, { status: newStatus });
      success(newStatus === "active" ? "Merchant activated" : "Merchant disabled");
      fetchMerchants();
    } catch (err) {
      showError("Failed to update status");
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(merchantId);
        return next;
      });
    }
  };

  const th =
    "px-4 py-3 text-left text-xs font-semibold text-primary dark:text-dark-text uppercase tracking-wider whitespace-nowrap";
  const td = "px-4 py-3 text-sm text-gray-700 dark:text-dark-text-secondary";

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-primary dark:text-dark-text mb-2">Merchants</h1>
        <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
          Stores, subscriptions, profit tracked, and POD sync health
        </p>
      </div>

      {syncErrorsOnly && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          <span className="text-amber-800 dark:text-amber-200">
            Showing merchants with at least one POD sync error only.
          </span>
          <Link
            to="/admin/merchants"
            className="font-medium text-accent underline-offset-4 hover:underline"
          >
            Clear filter
          </Link>
        </div>
      )}

      {loading ? (
        <Card className="p-8">
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </Card>
      ) : merchants.length === 0 ? (
        <Card className="p-16 text-center">
          <h3 className="text-xl font-bold text-primary dark:text-dark-text mb-2">
            {syncErrorsOnly ? "No merchants with sync errors" : "No merchants found"}
          </h3>
          <p className="text-gray-600 dark:text-dark-text-secondary">
            {syncErrorsOnly
              ? "All POD connections are healthy for this filter, or no merchants qualify."
              : "No merchants have registered yet."}
          </p>
          {syncErrorsOnly && (
            <Link
              to="/admin/merchants"
              className="mt-4 inline-block text-sm font-medium text-accent hover:underline"
            >
              View all merchants
            </Link>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto scrollbar-custom -mx-6 sm:mx-0">
            <table className="min-w-full divide-y divide-alabaster dark:divide-dark-border">
              <thead className="bg-alabaster dark:bg-dark-elevated">
                <tr>
                  <th className={th}>Store name</th>
                  <th className={th}>Email</th>
                  <th className={th}>POD</th>
                  <th className={th}>Products</th>
                  <th className={th}>Orders tracked</th>
                  <th className={th}>Total profit</th>
                  <th className={th}>Subscription</th>
                  <th className={th}>Last active</th>
                  <th className={th}>Sync</th>
                  <th className={`${th} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-dark-surface divide-y divide-alabaster dark:divide-dark-border">
                {merchants.map((m) => {
                  const isToggling = togglingIds.has(m.id);
                  const syncTitle =
                    m.sync_status === "Error"
                      ? m.sync_error_message || "Sync error"
                      : "Healthy";
                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-alabaster dark:hover:bg-dark-elevated transition-colors"
                    >
                      <td className={td}>
                        <span className="font-medium text-primary dark:text-dark-text">
                          {m.store_name || "—"}
                        </span>
                        {!m.is_active && (
                          <span className="ml-2 text-xs text-red-600 dark:text-red-400">
                            (account disabled)
                          </span>
                        )}
                      </td>
                      <td className={td}>{m.email}</td>
                      <td className={td}>{m.pod_provider}</td>
                      <td className={td}>{m.products_count}</td>
                      <td className={td}>{m.orders_tracked}</td>
                      <td className={td}>{formatCurrency(m.total_profit_tracked)}</td>
                      <td className={td}>{m.subscription_label}</td>
                      <td className={td}>
                        {m.last_active_at
                          ? new Date(m.last_active_at).toLocaleString()
                          : "—"}
                      </td>
                      <td className={td}>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                            m.sync_status === "Error"
                              ? "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200"
                              : "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200"
                          }`}
                          title={syncTitle}
                        >
                          {m.sync_status === "Error" ? "Error" : "Healthy"}
                        </span>
                      </td>
                      <td className={`${td} text-right whitespace-nowrap`}>
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button variant="outline" size="sm" asChild>
                            <Link to={`/admin/merchants/${m.id}`}>View</Link>
                          </Button>
                          <Button
                            variant={m.is_active ? "destructive" : "accent"}
                            size="sm"
                            onClick={() => toggleStatus(m.id, m.is_active)}
                            disabled={isToggling}
                          >
                            {isToggling ? "…" : m.is_active ? "Disable" : "Activate"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 bg-alabaster dark:bg-dark-elevated border-t border-alabaster dark:border-dark-border">
            <p className="text-sm font-medium text-gray-600 dark:text-dark-text-secondary">
              Showing {merchants.length} of {totalCount} merchant{totalCount !== 1 ? "s" : ""}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};

export default Merchants;
