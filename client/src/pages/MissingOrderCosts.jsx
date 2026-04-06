import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Badge } from "../components/ui/Badge";
import { Skeleton } from "../components/ui/Skeleton";
import { DateRangeSelector, getRange } from "../components/DateRangeSelector";
import { useToast } from "../hooks/useToast";
import shopifyService from "../services/shopify";
import { ShoppingCart, AlertTriangle } from "lucide-react";

const formatCurrency = (amount, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount ?? 0);

function toFiniteNumberOrNull(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  const n = typeof v === "string" ? Number(v.trim()) : Number(v);
  return Number.isFinite(n) ? n : null;
}

function toInputValue(v) {
  const n = toFiniteNumberOrNull(v);
  return n === null ? "" : String(n);
}

export default function MissingOrderCosts() {
  const { success, error: showError } = useToast();

  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [loadingShops, setLoadingShops] = useState(false);

  const [dateRangePreset, setDateRangePreset] = useState("30");
  const [dateRange, setDateRange] = useState(() => getRange("30"));

  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 50;

  const [sort, setSort] = useState("created_at");
  const [sortDir, setSortDir] = useState("DESC");

  const [data, setData] = useState({ data: [], total: 0 });

  const [savingRowId, setSavingRowId] = useState(null);
  const [savingAll, setSavingAll] = useState(false);

  // Local edits: { [shopify_order_id]: { cogs_total: string, shipping_cost: string } }
  const [editsByOrderId, setEditsByOrderId] = useState({});

  const orders = data.data || [];
  const total = data.total ?? 0;

  const currency = selectedShop?.currency || "USD";

  const formatCustomer = useCallback((row) => {
    const first = (row.customer_first_name || "").trim();
    const last = (row.customer_last_name || "").trim();
    if (!first && !last) return "—";
    if (first && last) return `${first} ${last[0].toUpperCase()}.`;
    return first || last;
  }, []);

  const fetchMissingOrders = useCallback(() => {
    if (!selectedShop || !dateRange?.start || !dateRange?.end) return;

    let cancelled = false;
    setLoading(true);
    shopifyService
      .getProfitByOrder(selectedShop.id, {
        start: dateRange.start,
        end: dateRange.end,
        page,
        limit,
        sort,
        order: sortDir,
        filter: "missing_costs"
      })
      .then((res) => {
        if (cancelled) return;
        setData(res.data.data || { data: [], total: 0 });
      })
      .catch((err) => {
        if (!cancelled) {
          showError(err.response?.data?.message || "Failed to load missing orders");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dateRange?.end, dateRange?.start, limit, page, selectedShop, showError, sort, sortDir]);

  // Load connected shops
  useEffect(() => {
    let cancelled = false;
    setLoadingShops(true);
    shopifyService
      .getShops()
      .then((res) => {
        if (cancelled) return;
        const shopsList = res.data.data?.shops || [];
        setShops(shopsList);
        if (shopsList.length > 0 && !selectedShop) setSelectedShop(shopsList[0]);
      })
      .catch((err) => {
        if (!cancelled) showError(err.response?.data?.message || "Failed to load stores");
      })
      .finally(() => {
        if (!cancelled) setLoadingShops(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showError, selectedShop]);

  // Fetch missing orders
  useEffect(() => {
    if (!selectedShop || !dateRange) return;
    const cleanup = fetchMissingOrders();
    return cleanup;
  }, [fetchMissingOrders, selectedShop, dateRange]);

  // Initialize edits when new rows arrive
  useEffect(() => {
    const next = {};
    for (const row of orders) {
      const oid = row.shopify_order_id;
      if (!oid) continue;
      next[oid] = {
        cogs_total: toInputValue(row.cogs_total),
        shipping_cost: toInputValue(row.shipping_cost)
      };
    }
    setEditsByOrderId((prev) => ({ ...prev, ...next }));
  }, [orders]);

  const validateEditsForOrder = useCallback(
    (shopifyOrderId) => {
      const edit = editsByOrderId[shopifyOrderId];
      if (!edit) return { ok: false, message: "Missing edits" };

      const cogs = toFiniteNumberOrNull(edit.cogs_total);
      const shipping = toFiniteNumberOrNull(edit.shipping_cost);
      if (cogs === null || shipping === null) {
        return { ok: false, message: "Enter valid `cogs_total` and `shipping_cost`" };
      }
      return { ok: true, cogs_total: cogs, shipping_cost: shipping };
    },
    [editsByOrderId]
  );

  const saveRow = useCallback(
    async (row) => {
      if (!selectedShop) return;
      const shopifyOrderId = row.shopify_order_id;
      if (!shopifyOrderId) return;
      if (savingRowId) return;

      const validated = validateEditsForOrder(shopifyOrderId);
      if (!validated.ok) {
        showError(validated.message);
        return;
      }

      setSavingRowId(shopifyOrderId);
      try {
        await shopifyService.updateMissingOrderCost(selectedShop.id, shopifyOrderId, {
          cogs_total: validated.cogs_total,
          shipping_cost: validated.shipping_cost
        });
        success("Order costs saved");
        await fetchMissingOrders();
      } catch (err) {
        showError(err.response?.data?.message || "Failed to save order costs");
      } finally {
        setSavingRowId(null);
      }
    },
    [fetchMissingOrders, savingRowId, selectedShop, showError, success, validateEditsForOrder]
  );

  const saveAll = useCallback(async () => {
    if (!selectedShop) return;
    if (savingAll || savingRowId) return;
    if (orders.length === 0) return;

    const updates = [];
    for (const row of orders) {
      const shopifyOrderId = row.shopify_order_id;
      if (!shopifyOrderId) continue;
      const validated = validateEditsForOrder(shopifyOrderId);
      if (!validated.ok) {
        showError(`Cannot save all: ${validated.message}`);
        return;
      }
      updates.push({
        shopify_order_id: shopifyOrderId,
        cogs_total: validated.cogs_total,
        shipping_cost: validated.shipping_cost
      });
    }

    if (updates.length === 0) return;

    setSavingAll(true);
    try {
      await shopifyService.bulkUpdateMissingOrderCosts(selectedShop.id, { updates });
      success("All missing orders saved");
      await fetchMissingOrders();
    } catch (err) {
      showError(err.response?.data?.message || "Failed to save all orders");
    } finally {
      setSavingAll(false);
    }
  }, [fetchMissingOrders, orders, savingAll, savingRowId, selectedShop, showError, success, validateEditsForOrder]);

  const emptyState = (
    <div className="py-16 text-center">
      <AlertTriangle className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
      <p className="text-muted-foreground">No missing cost data found for this range.</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Complete missing order costs</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Enter `COGS` and `Shipping` for orders that are not included in profit until their costs are completed.
        </p>
      </div>

      {loadingShops ? (
        <Skeleton className="h-10 w-56" />
      ) : shops.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
          <p className="text-muted-foreground">Connect a Shopify store to see missing cost orders.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedShop?.id ?? ""}
                onChange={(e) => setSelectedShop(shops.find((s) => s.id === e.target.value) || null)}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shop_domain}
                  </option>
                ))}
              </select>

              <DateRangeSelector
                value={dateRangePreset}
                onChange={({ preset, start, end }) => {
                  setDateRangePreset(preset);
                  setDateRange({ start, end });
                  setPage(1);
                }}
              />

              <select
                value={`${sort}:${sortDir}`}
                onChange={(e) => {
                  const [s, d] = e.target.value.split(":");
                  setSort(s);
                  setSortDir(d);
                  setPage(1);
                }}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="created_at:DESC">Newest</option>
                <option value="created_at:ASC">Oldest</option>
                <option value="order_number:DESC">Order # (high → low)</option>
                <option value="order_number:ASC">Order # (low → high)</option>
              </select>
            </div>

            <div className="flex gap-2 flex-wrap items-center">
              <Button variant="outline" onClick={saveAll} disabled={savingAll || savingRowId || orders.length === 0}>
                {savingAll ? "Saving…" : "Save All"}
              </Button>
            </div>
          </div>

          {orders.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Showing {orders.length} missing orders (page {page} of {Math.max(1, Math.ceil(total / limit))})
            </p>
          )}

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            {loading ? (
              <div className="p-12">
                <Skeleton className="h-72 w-full" />
              </div>
            ) : orders.length === 0 ? (
              emptyState
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Order</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Customer</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Revenue</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">COGS total</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Shipping cost</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Profit</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Source</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((row) => {
                      const oid = row.shopify_order_id;
                      const edit = editsByOrderId[oid] || { cogs_total: "", shipping_cost: "" };
                      const isSaving = savingRowId === oid;
                      return (
                        <tr key={row.id} className="border-b border-border hover:bg-muted/20">
                          <td className="px-4 py-3">
                            <Link
                              to={`/orders/${row.shopify_order_id}`}
                              className="text-sm font-medium text-primary hover:underline"
                            >
                              #{row.order_number || row.shopify_order_id}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{formatCustomer(row)}</td>
                          <td className="px-4 py-3 text-sm">{formatCurrency(row.revenue, currency)}</td>
                          <td className="px-4 py-3 w-[220px]">
                            <Input
                              value={edit.cogs_total}
                              inputMode="decimal"
                              onChange={(e) =>
                                setEditsByOrderId((prev) => ({
                                  ...prev,
                                  [oid]: { ...edit, cogs_total: e.target.value }
                                }))
                              }
                            />
                          </td>
                          <td className="px-4 py-3 w-[220px]">
                            <Input
                              value={edit.shipping_cost}
                              inputMode="decimal"
                              onChange={(e) =>
                                setEditsByOrderId((prev) => ({
                                  ...prev,
                                  [oid]: { ...edit, shipping_cost: e.target.value }
                                }))
                              }
                            />
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {row.profit != null && Number.isFinite(Number(row.profit))
                              ? formatCurrency(row.profit, currency)
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="secondary" className="text-xs capitalize">
                              {row.cogs_source || "—"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Button
                              size="sm"
                              onClick={() => saveRow(row)}
                              disabled={isSaving}
                            >
                              {isSaving ? "Saving…" : "Save"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {total > limit && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  Page {page} of {Math.ceil(total / limit)}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= Math.ceil(total / limit)}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

