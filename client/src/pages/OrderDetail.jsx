import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import shopifyService from "../services/shopify";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";

const formatCurrency = (amount, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount ?? 0);

export default function OrderDetail() {
  const { shopifyOrderId } = useParams();
  const { error: showError } = useToast();
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    shopifyService
      .getShops()
      .then((res) => {
        if (!cancelled) {
          const list = res.data.data.shops || [];
          setShops(list);
          if (list.length > 0) setSelectedShop(list[0]);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!selectedShop || !shopifyOrderId) return;
    let cancelled = false;
    setLoading(true);
    shopifyService
      .getOrderProfit(selectedShop.id, shopifyOrderId)
      .then((res) => {
        if (!cancelled) setDetail(res.data.data);
      })
      .catch((err) => !cancelled && showError(err.response?.data?.message || "Order not found"))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [selectedShop?.id, shopifyOrderId, showError]);

  if (loading || !detail) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const oc = detail.orderCost || {};
  const lineItems = detail.lineItems || [];
  const shippingCharged = detail.shipping_charged_to_customer ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/orders">← Orders</Link>
        </Button>
      </div>
      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <div className="p-6 border-b border-border">
          <h1 className="text-xl font-bold">Order #{oc.order_number || shopifyOrderId}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {oc.order_date ? new Date(oc.order_date).toLocaleDateString() : ""} · Shopify ID: {oc.shopify_order_id}
          </p>
        </div>
        <div className="p-6 space-y-6">
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Revenue</h2>
            <ul className="space-y-1 text-sm">
              {lineItems.map((li, i) => (
                <li key={i}>
                  {li.quantity} × {formatCurrency(li.price)} = {formatCurrency(li.line_revenue)}
                </li>
              ))}
              {shippingCharged > 0 && (
                <li>Shipping charged to customer: {formatCurrency(shippingCharged)}</li>
              )}
            </ul>
            <p className="mt-2 font-semibold">Total revenue: {formatCurrency(oc.revenue)}</p>
          </section>
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Costs</h2>
            <ul className="space-y-1 text-sm">
              <li>COGS ({oc.cogs_source || "—"}): -{formatCurrency(oc.cogs_total)}</li>
              {lineItems.map((li, i) => (
                <li key={i} className="pl-4">
                  Line {i + 1}: {li.cogs_total != null ? formatCurrency(li.cogs_total) : "—"}
                </li>
              ))}
              <li>Shipping: -{formatCurrency(oc.shipping_cost)}</li>
              <li>Payment processing: -{formatCurrency(oc.payment_fee)}</li>
              <li>Shopify fee: -{formatCurrency(oc.shopify_fee)}</li>
              <li>Refund: -{formatCurrency(oc.refund_amount)}</li>
            </ul>
            <p className="mt-2 font-semibold">
              Total costs: -{formatCurrency(
                (parseFloat(oc.cogs_total) || 0) +
                (parseFloat(oc.shipping_cost) || 0) +
                (parseFloat(oc.payment_fee) || 0) +
                (parseFloat(oc.shopify_fee) || 0) +
                (parseFloat(oc.refund_amount) || 0)
              )}
            </p>
          </section>
          <div className="pt-4 border-t border-border">
            <p className="text-lg font-bold text-green-600">Product profit: {formatCurrency(oc.profit)}</p>
            <p className="text-sm text-muted-foreground">
              Margin: {oc.profit_margin_pct != null ? `${Number(oc.profit_margin_pct).toFixed(1)}%` : "—"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
