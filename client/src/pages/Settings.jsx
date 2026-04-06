import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useToast } from "../hooks/useToast";
import shopifyService from "../services/shopify";
import { Button } from "../components/ui/Button";
import { Label } from "../components/ui/label";
import { Switch } from "../components/ui/switch";
import { Skeleton } from "../components/ui/Skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Check, CreditCard, Banknote, Save } from "lucide-react";

const PLANS = [
  {
    id: "basic",
    label: "Basic",
    monthlyUsd: 39,
    processingRate: 2.9,
    fixedFee: 0.3,
    transactionFee: 2.0,
    description: "Processing 2.9% + $0.30 · Transaction fee (3rd-party) 2%",
  },
  {
    id: "shopify",
    label: "Shopify",
    monthlyUsd: 105,
    processingRate: 2.6,
    fixedFee: 0.3,
    transactionFee: 1.0,
    description: "Processing 2.6% + $0.30 · Transaction fee (3rd-party) 1%",
  },
  {
    id: "advanced",
    label: "Advanced",
    monthlyUsd: 399,
    processingRate: 2.4,
    fixedFee: 0.3,
    transactionFee: 0.5,
    description: "Processing 2.4% + $0.30 · Transaction fee (3rd-party) 0.5%",
  },
  {
    id: "plus",
    label: "Shopify Plus",
    monthlyUsd: 2300,
    processingRate: 2.15,
    fixedFee: 0.3,
    transactionFee: 0.15,
    description: "Processing 2.15% + $0.30 · Transaction fee (3rd-party) 0.15%",
  },
];

const Settings = () => {
  const { success, error: showError } = useToast();

  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [loadingShops, setLoadingShops] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [saving, setSaving] = useState(false);

  const [shopifyPlan, setShopifyPlan] = useState("basic");
  const [usesShopifyPayments, setUsesShopifyPayments] = useState(true);
  const [includeTaxInRevenue, setIncludeTaxInRevenue] = useState(false);

  useEffect(() => {
    const fetchShops = async () => {
      setLoadingShops(true);
      try {
        const res = await shopifyService.getShops();
        const list = res.data?.data?.shops ?? [];
        setShops(list);
        if (list.length > 0) setSelectedShop(list[0]);
      } catch {
        showError("Failed to load stores");
      } finally {
        setLoadingShops(false);
      }
    };
    fetchShops();
  }, []);

  const fetchSettings = useCallback(async () => {
    if (!selectedShop) return;
    setLoadingSettings(true);
    try {
      const res = await shopifyService.getShopSettings(selectedShop.id);
      const d = res.data?.data ?? {};
      setShopifyPlan(d.shopify_plan ?? "basic");
      setUsesShopifyPayments(d.uses_shopify_payments ?? true);
      setIncludeTaxInRevenue(d.include_tax_in_revenue ?? false);
    } catch {
      showError("Failed to load settings");
    } finally {
      setLoadingSettings(false);
    }
  }, [selectedShop]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async () => {
    if (!selectedShop) return;
    setSaving(true);
    try {
      await shopifyService.updateShopSettings(selectedShop.id, {
        shopify_plan: shopifyPlan,
        uses_shopify_payments: usesShopifyPayments,
        include_tax_in_revenue: includeTaxInRevenue,
      });
      success("Settings saved. Order profits will recalculate automatically.");
    } catch (err) {
      showError(err.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const activePlan = PLANS.find((p) => p.id === shopifyPlan) ?? PLANS[0];
  const processingFee =
    100 * (activePlan.processingRate / 100) + activePlan.fixedFee;
  const transactionFeeAmount = !usesShopifyPayments
    ? 100 * (activePlan.transactionFee / 100)
    : 0;
  const totalFees = processingFee + transactionFeeAmount;

  return (
    <motion.div
      className="max-w-4xl mx-auto space-y-8"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure your Shopify plan and payment settings for accurate processing fees and profit margins.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 shadow-card">
        <h2 className="text-base font-semibold mb-3">Select Store</h2>
        {loadingShops ? (
          <Skeleton className="h-10 w-64" />
        ) : shops.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No stores connected. Connect a store from the Dashboard first.
          </p>
        ) : (
          <Select
            value={selectedShop?.id ?? ""}
            onValueChange={(id) => {
              const shop = shops.find((s) => s.id === id);
              setSelectedShop(shop || null);
            }}
          >
            <SelectTrigger className="w-full max-w-xs">
              <SelectValue placeholder="Select store" />
            </SelectTrigger>
            <SelectContent>
              {shops.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.shop_domain || s.shopDomain || s.id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {selectedShop && (
        <>
          {loadingSettings ? (
            <div className="rounded-xl border border-border bg-card p-6 shadow-card space-y-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Shopify Plan</h2>
                <p className="text-sm text-muted-foreground">
                  Your plan determines the credit card processing rate applied to each order.
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {PLANS.map((plan) => {
                    const active = shopifyPlan === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setShopifyPlan(plan.id)}
                        className={`rounded-xl border bg-card p-5 text-left cursor-pointer transition-all ${
                          active
                            ? "ring-2 ring-accent border-accent/30 shadow-elevated"
                            : "border-border shadow-card hover:shadow-card-hover hover:border-border"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-semibold text-sm">{plan.label}</h3>
                          {active && (
                            <div className="h-5 w-5 rounded-full bg-accent flex items-center justify-center">
                              <Check className="h-3 w-3 text-accent-foreground" />
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">Transaction fee</p>
                        <p className="text-sm font-medium mt-0.5">
                          {plan.processingRate}% + ${plan.fixedFee.toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          {plan.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-lg bg-muted/30 border border-border p-4">
                  <p className="text-sm text-muted-foreground">
                    Fee preview for a <span className="font-medium text-foreground">$100</span> order:{" "}
                    Processing <span className="font-medium text-foreground">${processingFee.toFixed(2)}</span>
                    {!usesShopifyPayments && (
                      <>
                        {" "}+ Transaction fee{" "}
                        <span className="font-medium text-foreground">${transactionFeeAmount.toFixed(2)}</span>
                      </>
                    )}
                    {" "}= Total fees{" "}
                    <span className="font-medium text-destructive">${totalFees.toFixed(2)}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Payment Gateway</h2>
                <p className="text-sm text-muted-foreground">
                  Shopify charges an extra transaction fee when you use a third-party gateway instead of Shopify Payments.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setUsesShopifyPayments(true)}
                    className={`rounded-xl border bg-card p-5 text-left cursor-pointer transition-all flex items-start gap-3 ${
                      usesShopifyPayments
                        ? "ring-2 ring-accent border-accent/30 shadow-elevated"
                        : "border-border shadow-card hover:shadow-card-hover hover:border-border"
                    }`}
                  >
                    <CreditCard className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-sm">Shopify Payments</h3>
                        {usesShopifyPayments && (
                          <div className="h-5 w-5 rounded-full bg-accent flex items-center justify-center shrink-0">
                            <Check className="h-3 w-3 text-accent-foreground" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">No extra transaction fee.</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUsesShopifyPayments(false)}
                    className={`rounded-xl border bg-card p-5 text-left cursor-pointer transition-all flex items-start gap-3 ${
                      !usesShopifyPayments
                        ? "ring-2 ring-accent border-accent/30 shadow-elevated"
                        : "border-border shadow-card hover:shadow-card-hover hover:border-border"
                    }`}
                  >
                    <Banknote className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-sm">Third-party gateway</h3>
                        {!usesShopifyPayments && (
                          <div className="h-5 w-5 rounded-full bg-accent flex items-center justify-center shrink-0">
                            <Check className="h-3 w-3 text-accent-foreground" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Extra {activePlan.transactionFee}% transaction fee on your plan.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-card">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="include-tax" className="font-semibold text-base">
                      Include tax in revenue
                    </Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {includeTaxInRevenue
                        ? "Revenue = full order total (including tax)"
                        : "Revenue = subtotal + shipping − tax (recommended)"}
                    </p>
                  </div>
                  <Switch
                    id="include-tax"
                    checked={includeTaxInRevenue}
                    onCheckedChange={setIncludeTaxInRevenue}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="min-w-[140px] bg-accent text-accent-foreground hover:bg-accent/90 gap-2 font-semibold"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving…" : "Save Settings"}
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </motion.div>
  );
};

export default Settings;
