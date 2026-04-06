import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Skeleton from "../../components/ui/Skeleton";

function subscriptionLabel(status) {
  if (!status) return "—";
  const map = {
    active: "Active",
    trialing: "Trialing",
    canceled: "Cancelled",
    cancelled: "Cancelled",
    past_due: "Past Due",
    incomplete: "Incomplete",
  };
  return map[status] || status;
}

export default function MerchantDetail() {
  const { merchantId } = useParams();
  const { error: showError } = useToast();
  const [merchant, setMerchant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get(`/admin/merchants/${merchantId}`);
        if (!cancelled) setMerchant(res.data.data);
      } catch (e) {
        if (!cancelled) showError("Failed to load merchant");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [merchantId, showError]);

  if (loading) {
    return (
      <div className="p-6 lg:p-8 space-y-4 max-w-3xl">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!merchant) {
    return (
      <div className="p-6 lg:p-8">
        <p className="text-muted-foreground">Merchant not found.</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link to="/admin/merchants">Back to merchants</Link>
        </Button>
      </div>
    );
  }

  const latestSub = [...(merchant.subscriptions || [])].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  )[0];

  return (
    <div className="p-6 lg:p-8 max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/merchants">← Merchants</Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-bold">{merchant.name}</h1>
        <p className="text-sm text-muted-foreground mt-1">{merchant.email}</p>
        <p className="text-sm mt-2">
          Account:{" "}
          <span className={merchant.is_active ? "text-green-600" : "text-red-600"}>
            {merchant.is_active ? "Active" : "Disabled"}
          </span>
        </p>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-semibold uppercase text-muted-foreground">Shops</h2>
        {merchant.shops?.length ? (
          <ul className="space-y-2 text-sm">
            {merchant.shops.map((s) => (
              <li key={s.id} className="border-b border-border pb-2 last:border-0">
                <span className="font-medium">
                  {s.store_name || s.shop_domain}
                </span>
                <span className="text-muted-foreground ml-2">({s.shop_domain})</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No shops connected.</p>
        )}
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-semibold uppercase text-muted-foreground">
          Subscription (latest)
        </h2>
        {latestSub ? (
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Status</dt>
              <dd className="font-medium">{subscriptionLabel(latestSub.status)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Stripe price</dt>
              <dd className="font-mono text-xs">{latestSub.stripe_price_id}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">No subscription record.</p>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="text-sm font-semibold uppercase text-muted-foreground mb-2">Notes</h2>
        <p className="text-sm text-muted-foreground">
          Admin notes can be wired to <code className="text-xs">POST /admin/merchants/:id/notes</code>{" "}
          when needed.
        </p>
      </Card>
    </div>
  );
}
