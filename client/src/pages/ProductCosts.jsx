import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useToast } from "../hooks/useToast";
import shopifyService from "../services/shopify";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Skeleton } from "../components/ui/Skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Save } from "lucide-react";

const ProductCosts = () => {
  const { success, error: showError } = useToast();
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [productCosts, setProductCosts] = useState([]);
  const [costInputs, setCostInputs] = useState({});
  const [loadingShops, setLoadingShops] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchShops = useCallback(async () => {
    setLoadingShops(true);
    try {
      const response = await shopifyService.getShops();
      const shopList = response.data?.data?.shops ?? [];
      setShops(shopList);
      if (shopList.length > 0 && !selectedShop) {
        setSelectedShop(shopList[0]);
      }
    } catch (err) {
      showError(err.response?.data?.message || "Failed to load stores");
    } finally {
      setLoadingShops(false);
    }
  }, [selectedShop, showError]);

  useEffect(() => {
    fetchShops();
  }, []);

  useEffect(() => {
    if (!selectedShop) {
      setProducts([]);
      setProductCosts([]);
      setCostInputs({});
      return;
    }
    let cancelled = false;
    setLoadingData(true);
    Promise.all([
      shopifyService.getProducts(selectedShop.id, { limit: 200 }),
      shopifyService.getProductCosts(selectedShop.id),
    ])
      .then(([productsRes, costsRes]) => {
        if (cancelled) return;
        const productList = productsRes.data?.data?.products ?? [];
        const costs = costsRes.data?.data?.product_costs ?? [];
        setProducts(productList);
        setProductCosts(costs);
        const byVariant = {};
        costs.forEach((c) => {
          byVariant[String(c.shopify_variant_id)] =
            c.cost_per_unit != null ? String(c.cost_per_unit) : "";
        });
        productList.forEach((p) => {
          (p.variants || []).forEach((v) => {
            const vid = String(v.id);
            if (byVariant[vid] === undefined) byVariant[vid] = "";
          });
        });
        setCostInputs(byVariant);
      })
      .catch((err) => {
        if (!cancelled) showError(err.response?.data?.message || "Failed to load data");
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedShop, showError]);

  const handleCostChange = (shopifyVariantId, value) => {
    setCostInputs((prev) => ({ ...prev, [String(shopifyVariantId)]: value }));
  };

  const handleSave = async () => {
    if (!selectedShop) return;
    const costs = [];
    Object.entries(costInputs).forEach(([shopifyVariantId, value]) => {
      const trimmed = String(value).trim();
      if (trimmed === "") return;
      const num = parseFloat(trimmed);
      if (!Number.isNaN(num) && num >= 0) {
        costs.push({ shopify_variant_id: shopifyVariantId, cost_per_unit: num });
      }
    });
    setSaving(true);
    try {
      await shopifyService.putProductCosts(selectedShop.id, costs);
      success("Product costs saved. Order profits will be recalculated.");
      const costsRes = await shopifyService.getProductCosts(selectedShop.id);
      const updated = costsRes.data?.data?.product_costs ?? [];
      setProductCosts(updated);
      const byVariant = { ...costInputs };
      updated.forEach((c) => {
        byVariant[String(c.shopify_variant_id)] =
          c.cost_per_unit != null ? String(c.cost_per_unit) : "";
      });
      setCostInputs(byVariant);
    } catch (err) {
      showError(err.response?.data?.message || "Failed to save costs");
    } finally {
      setSaving(false);
    }
  };

  const variants = products.flatMap((p) =>
    (p.variants || []).map((v) => ({
      productTitle: p.title,
      shopifyVariantId: v.id,
      variantTitle: v.title,
      sku: v.sku || "—",
    }))
  );

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="rounded-xl border border-border bg-card p-6 shadow-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Product Costs</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Set cost per unit for each variant. Used to calculate order profit.
            </p>
          </div>
          {loadingShops ? (
            <Skeleton className="h-10 w-[280px]" />
          ) : shops.length > 0 ? (
            <Select
              value={selectedShop?.id ?? ""}
              onValueChange={(id) => {
                const shop = shops.find((s) => s.id === id);
                setSelectedShop(shop || null);
              }}
              disabled={loadingData}
            >
              <SelectTrigger className="w-[280px]">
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
          ) : null}
        </div>

        {!selectedShop && !loadingShops && (
          <p className="text-sm text-muted-foreground">
            Connect a store from the Dashboard to manage product costs.
          </p>
        )}

        {selectedShop && (
          <>
            {loadingData ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Product
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Variant
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          SKU
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-40">
                          Cost per unit
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {variants.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-8 text-center text-sm text-muted-foreground"
                          >
                            No variants found. Sync products from your store first.
                          </td>
                        </tr>
                      ) : (
                        variants.map((v) => (
                          <tr
                            key={v.shopifyVariantId}
                            className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
                          >
                            <td className="px-4 py-3 text-sm font-medium">{v.productTitle}</td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">
                              {v.variantTitle || "Default"}
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground font-mono">
                              {v.sku}
                            </td>
                            <td className="px-4 py-2">
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={costInputs[String(v.shopifyVariantId)] ?? ""}
                                onChange={(e) =>
                                  handleCostChange(v.shopifyVariantId, e.target.value)
                                }
                                placeholder="0.00"
                                className="w-28 h-9"
                              />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                {variants.length > 0 && (
                  <div className="flex justify-end pt-2">
                    <Button
                      onClick={handleSave}
                      disabled={saving}
                      className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2"
                    >
                      <Save className="h-4 w-4" />
                      {saving ? "Saving…" : "Save Costs"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
};

export default ProductCosts;
