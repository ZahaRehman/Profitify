import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import shopifyService from "../services/shopify";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Badge } from "../components/ui/Badge";
import { Skeleton } from "../components/ui/Skeleton";
import { getRange } from "../components/DateRangeSelector";
import { Package, AlertTriangle } from "lucide-react";

const formatCurrency = (amount, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount ?? 0);

export default function Products() {
  const { error: showError } = useToast();
  const navigate = useNavigate();
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const fixedRange = useMemo(() => getRange("30"), []);
  const [data, setData] = useState({ data: [], total: 0 });
  const [loadingShops, setLoadingShops] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all"); // all | profitable | losing | missing
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("profit"); // product | units_sold | revenue | cogs_total | fees | shipping | profit | profit_margin_pct | profit_per_unit
  const [sortDir, setSortDir] = useState("DESC");

  useEffect(() => {
    let cancelled = false;
    setLoadingShops(true);
    shopifyService
      .getShops()
      .then((res) => {
        if (!cancelled) {
          setShops(res.data.data.shops || []);
          if (res.data.data.shops?.length > 0 && !selectedShop)
            setSelectedShop(res.data.data.shops[0]);
        }
      })
      .catch((err) => !cancelled && showError(err.response?.data?.message || "Failed to load stores"))
      .finally(() => !cancelled && setLoadingShops(false));
    return () => { cancelled = true; };
  }, [showError]);

  useEffect(() => {
    if (!selectedShop) return;
    let cancelled = false;
    setLoading(true);
    shopifyService
      .getProfitByProduct(selectedShop.id, {
        start: fixedRange.start,
        end: fixedRange.end,
        // Backend sorts by profit/revenue/units/profit_margin_pct. We do full UI sorting client-side.
        sort: "profit",
        order: "DESC",
      })
      .then((res) => {
        if (!cancelled) setData(res.data.data || { data: [], total: 0 });
      })
      .catch((err) => !cancelled && showError(err.response?.data?.message || "Failed to load products"))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [selectedShop?.id, showError, fixedRange.start, fixedRange.end]);

  const normalizeCostSource = (cogsSource) => {
    switch (cogsSource) {
      case "printful":
        return { label: "Printful", missing: false };
      case "printify":
        return { label: "Printify", missing: false };
      case "manual":
        return { label: "Manual", missing: false };
      default:
        return { label: "⚠ Missing", missing: true };
    }
  };

  const filteredAndSorted = useMemo(() => {
    const rows = data.data || [];

    const searchTrimmed = search.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      const isMissing = !row.cogs_source || row.cogs_total == null;

      if (filter === "profitable") {
        if (row.profit == null || row.profit < 0) return false;
      }
      if (filter === "losing") {
        if (row.profit == null || row.profit >= 0) return false;
      }
      if (filter === "missing") {
        if (!isMissing) return false;
      }

      if (searchTrimmed) {
        const productName = `${row.product_title || ""} ${row.variant_title || ""}`.toLowerCase();
        const variantId = `${row.shopify_variant_id || ""}`.toLowerCase();
        return productName.includes(searchTrimmed) || variantId.includes(searchTrimmed);
      }
      return true;
    });

    const dir = sortDir === "ASC" ? 1 : -1;
    const getSortVal = (row) => {
      switch (sortBy) {
        case "product":
          return `${row.product_title || ""} – ${row.variant_title || ""}`.trim().toLowerCase();
        case "units_sold":
          return row.units_sold ?? 0;
        case "revenue":
          return row.revenue ?? 0;
        case "cogs_total":
          return row.cogs_total ?? null;
        case "fees":
          return row.fees ?? 0;
        case "shipping":
          return row.shipping ?? 0;
        case "profit":
          return row.profit ?? null;
        case "profit_margin_pct":
          return row.profit_margin_pct ?? null;
        case "profit_per_unit":
          return row.profit_per_unit ?? null;
        default:
          return row.profit ?? null;
      }
    };

    const compare = (a, b) => {
      const av = getSortVal(a);
      const bv = getSortVal(b);

      // Put nulls at the bottom for DESC, top for ASC.
      if (av == null && bv == null) return 0;
      if (av == null) return dir === -1 ? 1 : -1;
      if (bv == null) return dir === -1 ? -1 : 1;

      if (typeof av === "string" && typeof bv === "string") {
        return av.localeCompare(bv) * dir;
      }
      return (av < bv ? -1 : av > bv ? 1 : 0) * dir;
    };

    return filtered.slice().sort(compare);
  }, [data.data, filter, search, sortBy, sortDir]);

  const toggleSort = useCallback((key) => {
    setSortBy((prevKey) => {
      if (prevKey === key) {
        setSortDir((prevDir) => (prevDir === "ASC" ? "DESC" : "ASC"));
        return prevKey;
      }
      setSortDir("DESC");
      return key;
    });
  }, []);

  const onRowClick = useCallback((row) => {
    if (!selectedShop) return;
    const variantId = row?.shopify_variant_id;
    if (!variantId) return;
    // Keep Orders page UI stable (no forced custom range). Orders defaults to last 30 days.
    // We only pass the variant_id for drilldown.
    navigate(`/orders?variant_id=${encodeURIComponent(variantId)}&filter=all`);
  }, [navigate, selectedShop]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Product profitability</h1>
        <p className="text-muted-foreground text-sm mt-1">Per-product profit breakdown</p>
      </div>

      {loadingShops && (
        <Skeleton className="h-10 w-48" />
      )}
      {!loadingShops && shops.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedShop?.id ?? ""}
                onChange={(e) => setSelectedShop(shops.find((s) => s.id === e.target.value) || null)}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>{s.shop_domain}</option>
                ))}
              </select>
              <Input
                placeholder="Search products"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="max-w-[200px]"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  selectedShop &&
                  shopifyService.exportProductsCsv(selectedShop.id, {
                    start: fixedRange.start,
                    end: fixedRange.end
                  })
                }
              >
                Export CSV
              </Button>
              <div className="flex gap-1">
                {["all", "profitable", "losing", "missing"].map((f) => (
                  <Button
                    key={f}
                    variant={filter === f ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFilter(f)}
                  >
                    {f === "all"
                      ? "All"
                      : f === "profitable"
                        ? "Profitable"
                        : f === "losing"
                          ? "Losing Money"
                          : "Missing COGS"}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            {loading ? (
              <div className="p-12">
                <Skeleton className="h-64 w-full" />
              </div>
            ) : filteredAndSorted.length === 0 ? (
              <div className="py-16 text-center">
                <Package className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
                {data.data?.length === 0 ? (
                  <p className="text-muted-foreground">Connect your Shopify store to see product profitability.</p>
                ) : (
                  <p className="text-muted-foreground">
                    Add product costs to see profitability.{" "}
                    <Link to="/settings/product-costs" className="text-accent-foreground hover:underline">
                      Set up costs →
                    </Link>
                  </p>
                )}
                <Button variant="outline" className="mt-4" asChild>
                  <Link to="/settings/product-costs">Set up costs</Link>
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase cursor-pointer select-none"
                        onClick={() => toggleSort("product")}
                      >
                        Product / Variant{sortBy === "product" ? (sortDir === "ASC" ? " ↑" : " ↓") : ""}
                      </th>
                      <th
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase cursor-pointer select-none"
                        onClick={() => toggleSort("units_sold")}
                      >
                        Units sold{sortBy === "units_sold" ? (sortDir === "ASC" ? " ↑" : " ↓") : ""}
                      </th>
                      <th
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase cursor-pointer select-none"
                        onClick={() => toggleSort("revenue")}
                      >
                        Revenue{sortBy === "revenue" ? (sortDir === "ASC" ? " ↑" : " ↓") : ""}
                      </th>
                      <th
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase cursor-pointer select-none"
                        onClick={() => toggleSort("cogs_total")}
                      >
                        COGS{sortBy === "cogs_total" ? (sortDir === "ASC" ? " ↑" : " ↓") : ""}
                      </th>
                      <th
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase cursor-pointer select-none"
                        onClick={() => toggleSort("fees")}
                      >
                        Fees{sortBy === "fees" ? (sortDir === "ASC" ? " ↑" : " ↓") : ""}
                      </th>
                      <th
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase cursor-pointer select-none"
                        onClick={() => toggleSort("shipping")}
                      >
                        Shipping{sortBy === "shipping" ? (sortDir === "ASC" ? " ↑" : " ↓") : ""}
                      </th>
                      <th
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase cursor-pointer select-none"
                        onClick={() => toggleSort("profit")}
                      >
                        Profit{sortBy === "profit" ? (sortDir === "ASC" ? " ↑" : " ↓") : ""}
                      </th>
                      <th
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase cursor-pointer select-none"
                        onClick={() => toggleSort("profit_margin_pct")}
                      >
                        Margin %{sortBy === "profit_margin_pct" ? (sortDir === "ASC" ? " ↑" : " ↓") : ""}
                      </th>
                      <th
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase cursor-pointer select-none"
                        onClick={() => toggleSort("profit_per_unit")}
                      >
                        Profit/unit{sortBy === "profit_per_unit" ? (sortDir === "ASC" ? " ↑" : " ↓") : ""}
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAndSorted.map((row) => {
                      const isMissing = !row.cogs_source || row.cogs_total == null;
                      const { label: pillLabel, missing } = normalizeCostSource(row.cogs_source);
                      return (
                      <tr
                        key={row.shopify_variant_id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onRowClick(row)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") onRowClick(row);
                      }}
                      className={`border-b border-border last:border-0 hover:bg-muted/20 cursor-pointer ${
                        (row.profit ?? 0) < 0 ? "bg-red-500/5" : ""
                      } ${isMissing ? "bg-amber-500/5" : ""}`}
                      >
                        <td className="px-4 py-3">
                        <div className="flex items-start gap-2">
                          <div className="min-w-0">
                            <div className="font-medium truncate">
                              {row.product_title || `Variant ${row.shopify_variant_id}`}
                            </div>
                            {row.variant_title && (
                              <div className="text-xs text-muted-foreground truncate">
                                {row.variant_title}
                              </div>
                            )}
                          </div>
                          {missing && <AlertTriangle className="h-4 w-4 text-amber-600 mt-1 shrink-0" />}
                        </div>
                        </td>
                        <td className="px-4 py-3 text-sm">{row.units_sold ?? 0}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency(row.revenue)}</td>
                        <td className="px-4 py-3 text-sm">{row.cogs_total != null ? formatCurrency(row.cogs_total) : "—"}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency(row.fees)}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency(row.shipping ?? 0)}</td>
                        <td className={`px-4 py-3 text-sm font-medium ${(row.profit ?? 0) < 0 ? "text-red-600" : "text-green-600"}`}>
                          {row.profit != null ? formatCurrency(row.profit) : "—"}
                        </td>
                        <td className="px-4 py-3 text-sm">{row.profit_margin_pct != null ? `${Number(row.profit_margin_pct).toFixed(1)}%` : "—"}</td>
                        <td className="px-4 py-3 text-sm">{row.profit_per_unit != null ? formatCurrency(row.profit_per_unit) : "—"}</td>
                        <td className="px-4 py-3">
                        <Badge
                          variant="secondary"
                          className={`text-xs ${isMissing ? "bg-amber-500/15 text-amber-800 border-amber-500/30" : "capitalize"}`}
                        >
                          {pillLabel}
                        </Badge>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
      {!loadingShops && shops.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <p className="text-muted-foreground">Connect a Shopify store to see product profitability.</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link to="/dashboard">Dashboard</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
