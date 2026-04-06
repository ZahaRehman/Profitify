import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import shopifyService from "../services/shopify";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { DateRangeSelector, getRange } from "../components/DateRangeSelector";
import { Skeleton } from "../components/ui/Skeleton";
import { Badge } from "../components/ui/Badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { ShoppingCart } from "lucide-react";

const formatCurrency = (amount, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount ?? 0);

export default function Orders() {
  const { error: showError } = useToast();
  const [searchParams] = useSearchParams();
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [dateRangePreset, setDateRangePreset] = useState("30");
  const [dateRange, setDateRange] = useState(() => getRange("30"));
  const [data, setData] = useState({ data: [], total: 0 });
  const [loadingShops, setLoadingShops] = useState(false);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all"); // all | profitable | losing | refunded | missing_costs
  const [sort, setSort] = useState("created_at");
  const [sortDir, setSortDir] = useState("DESC");
  const [variantId, setVariantId] = useState(null);
  const limit = 50;

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsRow, setDetailsRow] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);
  const [detailsData, setDetailsData] = useState(null);
  const [profitLoading, setProfitLoading] = useState(false);
  const [profitError, setProfitError] = useState(null);
  const [profitData, setProfitData] = useState(null);

  const allowedFilters = useMemo(() => new Set(["all", "profitable", "losing", "refunded", "missing_costs"]), []);

  const parseISODate = (value) => {
    if (!value) return null;
    const s = String(value).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    return s;
  };

  const queryVariantId = searchParams.get("variant_id") || null;
  const queryStart = parseISODate(searchParams.get("start"));
  const queryEnd = parseISODate(searchParams.get("end"));
  const queryFilter = searchParams.get("filter") || null;
  const queryPage = (() => {
    const p = searchParams.get("page");
    const n = p ? parseInt(p, 10) : NaN;
    return Number.isFinite(n) && n > 0 ? n : null;
  })();
  const querySort = searchParams.get("sort") || null;
  const querySortDir = searchParams.get("sortDir") || null;

  useEffect(() => {
    let cancelled = false;
    setLoadingShops(true);
    shopifyService.getShops()
      .then((res) => {
        if (!cancelled) {
          setShops(res.data.data.shops || []);
          const list = res.data.data.shops || [];
          if (list.length > 0) {
            setSelectedShop(list[0]);
          }
        }
      })
      .catch((err) => !cancelled && showError(err.response?.data?.message || "Failed to load stores"))
      .finally(() => !cancelled && setLoadingShops(false));
    return () => { cancelled = true; };
  }, [showError]);

  // Apply query params to local UI state (variant drilldown).
  useEffect(() => {
    setVariantId(queryVariantId);

    if (queryFilter && allowedFilters.has(queryFilter)) {
      setFilter(queryFilter);
    }

    if (queryPage) setPage(queryPage);

    if (querySort) setSort(querySort);
    if (querySortDir) setSortDir(querySortDir);

    if (queryStart && queryEnd) {
      setDateRangePreset("custom");
      setDateRange({ start: queryStart, end: queryEnd });
      // keep page but force reload for new range
    }
  }, [queryVariantId, queryFilter, queryPage, querySort, querySortDir, queryStart, queryEnd, allowedFilters]);

  useEffect(() => {
    if (!selectedShop || !dateRange) return;
    let cancelled = false;
    setLoading(true);
    shopifyService.getProfitByOrder(selectedShop.id, {
      start: dateRange.start,
      end: dateRange.end,
      page,
      limit,
      sort,
      order: sortDir,
      filter,
      variant_id: variantId || undefined,
    })
      .then((res) => {
        if (!cancelled) setData(res.data.data || { data: [], total: 0 });
      })
      .catch((err) => !cancelled && showError(err.response?.data?.message || "Failed to load orders"))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [selectedShop?.id, dateRange?.start, dateRange?.end, page, filter, sort, sortDir, showError, variantId]);

  const orders = data.data || [];
  const total = data.total ?? 0;
  const totalProfit = orders.reduce((s, o) => s + (parseFloat(o.profit) || 0), 0);
  const avgMargin = orders.length
    ? orders.reduce((s, o) => s + (o.profit_margin_pct != null ? o.profit_margin_pct : 0), 0) / orders.length
    : 0;

  const formatCustomer = (row) => {
    const first = (row.customer_first_name || "").trim();
    const last = (row.customer_last_name || "").trim();
    if (!first && !last) return "—";
    if (first && last) return `${first} ${last[0].toUpperCase()}.`;
    return first || last;
  };

  const openOrderDetails = async (row) => {
    if (!selectedShop?.id || !row?.shopify_order_id) return;
    setDetailsRow(row);
    setDetailsOpen(true);
    setDetailsLoading(true);
    setDetailsError(null);
    setDetailsData(null);
    setProfitLoading(true);
    setProfitError(null);
    setProfitData(null);
    try {
      const [detailsRes, profitRes] = await Promise.all([
        shopifyService.getOrderDetails(selectedShop.id, row.shopify_order_id),
        shopifyService.getOrderProfit(selectedShop.id, row.shopify_order_id),
      ]);
      setDetailsData(detailsRes.data?.data || null);
      setProfitData(profitRes.data?.data || null);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to load order details";
      setDetailsError(msg);
      setProfitError(msg);
    } finally {
      setDetailsLoading(false);
      setProfitLoading(false);
    }
  };

  const order = detailsData?.order || null;
  const transactions = detailsData?.transactions || [];
  const profit = profitData?.orderCost || null;
  const profitLineItems = profitData?.lineItems || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Order profitability</h1>
        <p className="text-muted-foreground text-sm mt-1">Per-order profit and margin</p>
      </div>

      {loadingShops && <Skeleton className="h-10 w-48" />}
      {!loadingShops && shops.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <DateRangeSelector
                value={dateRangePreset}
                onChange={({ preset, start, end }) => {
                  setDateRangePreset(preset);
                  setDateRange({ start, end });
                  setPage(1);
                }}
                customStart={dateRange?.start}
                customEnd={dateRange?.end}
              />
              <div className="flex gap-1 flex-wrap">
                {[
                  { id: "all", label: "All" },
                  { id: "profitable", label: "Profitable" },
                  { id: "losing", label: "Losing money" },
                  { id: "refunded", label: "Refunded" },
                  { id: "missing_costs", label: "Missing costs" },
                ].map((f) => (
                  <Button
                    key={f.id}
                    variant={filter === f.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setFilter(f.id);
                      setPage(1);
                    }}
                  >
                    {f.label}
                  </Button>
                ))}
              </div>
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
                <option value="revenue:DESC">Revenue (high → low)</option>
                <option value="revenue:ASC">Revenue (low → high)</option>
                <option value="profit:DESC">Profit (high → low)</option>
                <option value="profit:ASC">Profit (low → high)</option>
              </select>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  selectedShop &&
                  shopifyService.exportOrdersCsv(selectedShop.id, {
                    start: dateRange?.start,
                    end: dateRange?.end,
                    filter,
                    variant_id: variantId || undefined
                  })
                }
              >
                Export CSV
              </Button>
            </div>
          </div>

          {orders.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Showing {orders.length} orders | Total profit: {formatCurrency(totalProfit)} | Avg margin: {avgMargin.toFixed(1)}%
            </p>
          )}

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            {loading ? (
              <div className="p-12"><Skeleton className="h-64 w-full" /></div>
            ) : orders.length === 0 ? (
              <div className="py-16 text-center">
                <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
                <p className="text-muted-foreground">No orders in this range.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Order</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Date</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Customer</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Items</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Revenue</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">COGS</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Fees</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Shipping</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Refund</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Profit</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Margin</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((row) => (
                      <tr
                        key={row.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openOrderDetails(row)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") openOrderDetails(row);
                        }}
                        className={`border-b border-border last:border-0 hover:bg-muted/20 cursor-pointer ${(row.profit ?? 0) < 0 ? "bg-red-500/5" : ""} ${filter === "missing_costs" ? "bg-amber-500/5" : ""}`}
                      >
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              openOrderDetails(row);
                            }}
                            className="text-sm font-medium text-primary hover:underline"
                          >
                            #{row.order_number || row.shopify_order_id}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{row.order_date || "—"}</td>
                        <td className="px-4 py-3 text-sm">{formatCustomer(row)}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{row.items_quantity != null ? row.items_quantity : "—"}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency(row.revenue)}</td>
                        <td className="px-4 py-3 text-sm">{row.cogs_total != null ? formatCurrency(row.cogs_total) : "—"}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency((row.payment_fee ?? 0) + (row.shopify_fee ?? 0))}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency(row.shipping_cost)}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency(row.refund_amount)}</td>
                        <td className={`px-4 py-3 text-sm font-medium ${(row.profit ?? 0) < 0 ? "text-red-600" : "text-green-600"}`}>
                          {row.profit != null ? formatCurrency(row.profit) : "—"}
                        </td>
                        <td className="px-4 py-3 text-sm">{row.profit_margin_pct != null ? `${Number(row.profit_margin_pct).toFixed(1)}%` : "—"}</td>
                        <td className="px-4 py-3"><Badge variant="secondary" className="text-xs capitalize">{row.cogs_source || "—"}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {total > limit && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                <p className="text-sm text-muted-foreground">Page {page} of {Math.ceil(total / limit)}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                  <Button variant="outline" size="sm" disabled={page >= Math.ceil(total / limit)} onClick={() => setPage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
      {!loadingShops && shops.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <p className="text-muted-foreground">Connect a Shopify store to see orders.</p>
          <Button variant="outline" className="mt-4" asChild><Link to="/dashboard">Dashboard</Link></Button>
        </div>
      )}

      <Dialog
        open={detailsOpen}
        onOpenChange={(open) => {
          setDetailsOpen(open);
          if (!open) {
            setDetailsRow(null);
            setDetailsData(null);
            setDetailsError(null);
            setDetailsLoading(false);
            setProfitData(null);
            setProfitError(null);
            setProfitLoading(false);
          }
        }}
      >
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Order #{detailsRow?.order_number || detailsRow?.shopify_order_id}
            </DialogTitle>
            <DialogDescription>
              Live details fetched from Shopify for this order.
            </DialogDescription>
          </DialogHeader>

          {detailsLoading || profitLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : detailsError ? (
            <div className="rounded-md border border-border bg-card p-4 text-sm text-red-600">
              {detailsError}
            </div>
          ) : profitError ? (
            <div className="rounded-md border border-border bg-card p-4 text-sm text-red-600">
              {profitError}
            </div>
          ) : !order ? (
            <div className="text-sm text-muted-foreground">No details returned.</div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground uppercase">Customer</p>
                  <p className="text-sm font-medium mt-1">
                    {order.customer?.first_name || order.customer?.last_name
                      ? `${order.customer?.first_name || ""} ${order.customer?.last_name || ""}`.trim()
                      : (order.email || "—")}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">{order.email || "—"}</p>
                  <p className="text-xs text-muted-foreground">{order.phone || "—"}</p>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground uppercase">Status</p>
                  <p className="text-sm mt-1">Financial: <span className="font-medium">{order.financial_status || "—"}</span></p>
                  <p className="text-sm">Fulfillment: <span className="font-medium">{order.fulfillment_status || "—"}</span></p>
                  <p className="text-xs text-muted-foreground mt-1">{order.created_at || "—"}</p>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground uppercase">Totals</p>
                  <p className="text-sm mt-1">Total: <span className="font-medium">{formatCurrency(order.total_price, order.currency)}</span></p>
                  <p className="text-sm">Subtotal: <span className="font-medium">{formatCurrency(order.subtotal_price, order.currency)}</span></p>
                  <p className="text-sm">Tax: <span className="font-medium">{formatCurrency(order.total_tax, order.currency)}</span></p>
                  <p className="text-sm">Shipping: <span className="font-medium">{formatCurrency(order.total_shipping_price_set?.shop_money?.amount ?? order.total_shipping, order.currency)}</span></p>
                </div>
              </div>

              <div className="rounded-lg border border-border overflow-hidden">
                <div className="px-4 py-3 border-b border-border bg-muted/30">
                  <p className="text-sm font-medium">Profit breakdown</p>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground uppercase">Revenue</p>
                    <p className="text-sm font-medium mt-1">{formatCurrency(profit?.revenue, profit?.currency || order.currency)}</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground uppercase">COGS</p>
                    <p className="text-sm font-medium mt-1">{profit?.cogs_total != null ? formatCurrency(profit.cogs_total, profit?.currency || order.currency) : "—"}</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground uppercase">Fees</p>
                    <p className="text-sm font-medium mt-1">{formatCurrency((profit?.payment_fee ?? 0) + (profit?.shopify_fee ?? 0), profit?.currency || order.currency)}</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground uppercase">Shipping cost</p>
                    <p className="text-sm font-medium mt-1">{formatCurrency(profit?.shipping_cost, profit?.currency || order.currency)}</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground uppercase">Refund</p>
                    <p className="text-sm font-medium mt-1">{formatCurrency(profit?.refund_amount, profit?.currency || order.currency)}</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground uppercase">Profit</p>
                    <p className={`text-sm font-medium mt-1 ${(profit?.profit ?? 0) < 0 ? "text-red-600" : "text-green-600"}`}>
                      {profit?.profit != null ? formatCurrency(profit.profit, profit?.currency || order.currency) : "—"}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground uppercase">Margin</p>
                    <p className="text-sm font-medium mt-1">{profit?.profit_margin_pct != null ? `${Number(profit.profit_margin_pct).toFixed(1)}%` : "—"}</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground uppercase">COGS source</p>
                    <p className="text-sm font-medium mt-1 capitalize">{profit?.cogs_source || "—"}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground uppercase">Shipping address</p>
                  <div className="text-sm mt-2 space-y-1">
                    <p className="font-medium">
                      {order.shipping_address
                        ? `${order.shipping_address.first_name || ""} ${order.shipping_address.last_name || ""}`.trim() || "—"
                        : "—"}
                    </p>
                    {order.shipping_address ? (
                      <>
                        <p>{order.shipping_address.address1 || "—"}</p>
                        {order.shipping_address.address2 && <p>{order.shipping_address.address2}</p>}
                        <p>{[order.shipping_address.city, order.shipping_address.province, order.shipping_address.zip].filter(Boolean).join(", ") || "—"}</p>
                        <p>{order.shipping_address.country || "—"}</p>
                      </>
                    ) : null}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground uppercase">Billing address</p>
                  <div className="text-sm mt-2 space-y-1">
                    <p className="font-medium">
                      {order.billing_address
                        ? `${order.billing_address.first_name || ""} ${order.billing_address.last_name || ""}`.trim() || "—"
                        : "—"}
                    </p>
                    {order.billing_address ? (
                      <>
                        <p>{order.billing_address.address1 || "—"}</p>
                        {order.billing_address.address2 && <p>{order.billing_address.address2}</p>}
                        <p>{[order.billing_address.city, order.billing_address.province, order.billing_address.zip].filter(Boolean).join(", ") || "—"}</p>
                        <p>{order.billing_address.country || "—"}</p>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border overflow-hidden">
                <div className="px-4 py-3 border-b border-border bg-muted/30">
                  <p className="text-sm font-medium">Line items</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Item</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">SKU</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Qty</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(order.line_items || []).map((li) => (
                        <tr key={li.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-2 text-sm">
                            <p className="font-medium">{li.title || "—"}</p>
                            {li.variant_title && <p className="text-xs text-muted-foreground">{li.variant_title}</p>}
                          </td>
                          <td className="px-4 py-2 text-sm text-muted-foreground">{li.sku || "—"}</td>
                          <td className="px-4 py-2 text-sm">{li.quantity ?? "—"}</td>
                          <td className="px-4 py-2 text-sm">{formatCurrency(li.price, order.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-lg border border-border overflow-hidden">
                <div className="px-4 py-3 border-b border-border bg-muted/30">
                  <p className="text-sm font-medium">Profit waterfall (per line)</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Variant</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Qty</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Line revenue</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">COGS/unit</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">COGS total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {profitLineItems.length === 0 ? (
                        <tr>
                          <td className="px-4 py-3 text-sm text-muted-foreground" colSpan={5}>—</td>
                        </tr>
                      ) : (
                        profitLineItems.map((li) => (
                          <tr key={li.shopify_line_item_id || `${li.shopify_variant_id}-${li.quantity}`} className="border-b border-border last:border-0">
                            <td className="px-4 py-2 text-sm text-muted-foreground">{li.shopify_variant_id || "—"}</td>
                            <td className="px-4 py-2 text-sm">{li.quantity ?? "—"}</td>
                            <td className="px-4 py-2 text-sm">{formatCurrency(li.line_revenue, profit?.currency || order.currency)}</td>
                            <td className="px-4 py-2 text-sm">{li.cogs_per_unit != null ? formatCurrency(li.cogs_per_unit, profit?.currency || order.currency) : "—"}</td>
                            <td className="px-4 py-2 text-sm">{li.cogs_total != null ? formatCurrency(li.cogs_total, profit?.currency || order.currency) : "—"}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground uppercase">Fulfillments</p>
                  <div className="mt-2 space-y-2">
                    {(order.fulfillments || []).length === 0 ? (
                      <p className="text-sm text-muted-foreground">—</p>
                    ) : (
                      (order.fulfillments || []).map((f) => (
                        <div key={f.id} className="rounded-md border border-border p-3">
                          <p className="text-sm font-medium">Status: {f.status || "—"}</p>
                          {f.tracking_company || f.tracking_number ? (
                            <p className="text-sm text-muted-foreground">
                              {f.tracking_company || "Carrier"}: {f.tracking_number || "—"}
                            </p>
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground uppercase">Transactions</p>
                  <div className="mt-2 space-y-2">
                    {transactions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">—</p>
                    ) : (
                      transactions.map((t) => (
                        <div key={t.id} className="rounded-md border border-border p-3">
                          <p className="text-sm font-medium">{t.kind || "transaction"} · {t.status || "—"}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatCurrency(t.amount, order.currency)} {t.gateway ? `· ${t.gateway}` : ""}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
