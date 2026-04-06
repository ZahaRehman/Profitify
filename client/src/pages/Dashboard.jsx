import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../hooks/useToast";
import shopifyService from "../services/shopify";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Badge } from "../components/ui/Badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Skeleton } from "../components/ui/Skeleton";
import { Plus, Store, ShoppingCart, Package, Calendar, X, TrendingUp, DollarSign, AlertTriangle, RefreshCw } from "lucide-react";
import { ConfirmModal } from "../components/ui/Modal";
import { OrderDetailsModal } from "../components/OrderDetailsModal";
import OnboardingModal from "../components/OnboardingModal";
import { DateRangeSelector, getRange } from "../components/DateRangeSelector";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  LineController,
  BarController,
  DoughnutController,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  LineController,
  BarController,
  DoughnutController,
  Tooltip,
  Legend
);

const getDefaultChartOptions = () => ({
  responsive: true,
  maintainAspectRatio: false,
});

const Dashboard = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const { success, error: showError } = useToast();

  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [shopDomain, setShopDomain] = useState("");
  const [viewMode, setViewMode] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [dateRangePreset, setDateRangePreset] = useState("30");
  const [dateRange, setDateRange] = useState(() => getRange("30"));
  const [profitSummary, setProfitSummary] = useState(null);
  const [profitDaily, setProfitDaily] = useState([]);
  const [profitByOrder, setProfitByOrder] = useState({ data: [], total: 0 });
  const [profitByProduct, setProfitByProduct] = useState({ data: [], total: 0 });
  const [loadingProfit, setLoadingProfit] = useState(false);
  const [sourceFilter, setSourceFilter] = useState("all"); // all | printful | printify | manual

  const [loadingShops, setLoadingShops] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [connectingShop, setConnectingShop] = useState(false);

  const [showDisconnectModal, setShowDisconnectModal] = useState(false);
  const [shopToDisconnect, setShopToDisconnect] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [disconnectingShop, setDisconnectingShop] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);

  const abortControllerRef = useRef(null);
  const ordersAbortControllerRef = useRef(null);
  const productsAbortControllerRef = useRef(null);
  const shopsAbortControllerRef = useRef(null);

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem("hasSeenOnboarding");
    if (!hasSeenOnboarding) {
      const timer = setTimeout(() => setShowOnboardingModal(true), 500);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (shopsAbortControllerRef.current) shopsAbortControllerRef.current.abort();
    const controller = new AbortController();
    shopsAbortControllerRef.current = controller;
    fetchShops(controller.signal);
    const shopifyConnected = searchParams.get("shopify_connected");
    const connectedShop = searchParams.get("shop");
    if (shopifyConnected === "true" && connectedShop) {
      success(`Successfully connected ${connectedShop}!`);
      window.history.replaceState({}, "", "/dashboard");
    }
    return () => controller.abort();
  }, [searchParams, success]);

  useEffect(() => {
    if (!selectedShop) {
      setOrders([]);
      setProducts([]);
      setProfitSummary(null);
      setProfitDaily([]);
      setProfitByOrder({ data: [], total: 0 });
      setProfitByProduct({ data: [], total: 0 });
      return;
    }
    if (ordersAbortControllerRef.current) ordersAbortControllerRef.current.abort();
    if (productsAbortControllerRef.current) productsAbortControllerRef.current.abort();
    if (viewMode === "orders") {
      const controller = new AbortController();
      ordersAbortControllerRef.current = controller;
      fetchOrders(controller.signal);
      return () => controller.abort();
    } else {
      const controller = new AbortController();
      productsAbortControllerRef.current = controller;
      fetchProducts(controller.signal);
      return () => controller.abort();
    }
  }, [selectedShop, viewMode]);

  useEffect(() => {
    if (!selectedShop || !dateRange) return;
    const start = dateRange.start;
    const end = dateRange.end;
    if (!start || !end) return;
    const source = sourceFilter === "all" ? undefined : sourceFilter;
    let cancelled = false;
    setLoadingProfit(true);
    Promise.all([
      shopifyService.getProfitSummary(selectedShop.id, { start, end, source }),
      shopifyService.getProfitDaily(selectedShop.id, { start, end, source }),
      shopifyService.getProfitByOrder(selectedShop.id, { start, end, source, limit: 20, page: 1 }),
      shopifyService.getProfitByProduct(selectedShop.id, { start, end, source, limit: 10 }),
    ])
      .then(([sumRes, dailyRes, orderRes, productRes]) => {
        if (cancelled) return;
        const sumData = sumRes?.data?.data ?? sumRes?.data;
        const dailyData = dailyRes?.data?.data ?? dailyRes?.data;
        const orderData = orderRes?.data?.data ?? orderRes?.data;
        const productData = productRes?.data?.data ?? productRes?.data;
        setProfitSummary(sumData ?? null);
        setProfitDaily(Array.isArray(dailyData) ? dailyData : []);
        setProfitByOrder(
          orderData && typeof orderData === "object" && Array.isArray(orderData.data)
            ? orderData
            : { data: [], total: 0 }
        );
        setProfitByProduct(
          productData && typeof productData === "object" && Array.isArray(productData.data)
            ? productData
            : { data: [], total: 0 }
        );
      })
      .catch((err) => {
        if (!cancelled) {
          showError(err.response?.data?.message || "Failed to load profit data");
          setProfitSummary(null);
          setProfitDaily([]);
          setProfitByOrder({ data: [], total: 0 });
          setProfitByProduct({ data: [], total: 0 });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingProfit(false);
      });
    return () => { cancelled = true; };
  }, [selectedShop?.id, dateRange?.start, dateRange?.end, sourceFilter, showError]);

  const fetchShops = useCallback(
    async (signal) => {
      setLoadingShops(true);
      try {
        const response = await shopifyService.getShops();
        if (signal?.aborted) return;
        const shopsList = response?.data?.data?.shops ?? response?.data?.shops ?? [];
        setShops(Array.isArray(shopsList) ? shopsList : []);
        if (Array.isArray(shopsList) && shopsList.length > 0 && !selectedShop) {
          setSelectedShop(shopsList[0]);
        }
      } catch (err) {
        if (err.name === "AbortError" || signal?.aborted) return;
        showError(err.response?.data?.message || "Failed to load connected stores");
      } finally {
        if (!signal?.aborted) setLoadingShops(false);
      }
    },
    [selectedShop, showError]
  );

  const handleConnectShop = async (e) => {
    e.preventDefault();
    if (!shopDomain.trim()) {
      showError("Please enter a shop domain");
      return;
    }
    setConnectingShop(true);
    try {
      const response = await shopifyService.initiateAuth(shopDomain);
      window.location.href = response.data.data.authUrl;
    } catch (err) {
      showError(err.response?.data?.message || "Failed to initiate connection");
      setConnectingShop(false);
    }
  };

  const handleDisconnectShop = async () => {
    if (!shopToDisconnect || disconnectingShop) return;
    setDisconnectingShop(true);
    try {
      await shopifyService.disconnectShop(shopToDisconnect.id);
      success("Store disconnected successfully");
      const updatedShops = shops.filter((s) => s.id !== shopToDisconnect.id);
      setShops(updatedShops);
      if (selectedShop?.id === shopToDisconnect.id) {
        setSelectedShop(updatedShops[0] || null);
        setOrders([]);
        setProducts([]);
      }
    } catch (err) {
      showError(err.response?.data?.message || "Failed to disconnect store");
    } finally {
      setDisconnectingShop(false);
      setShowDisconnectModal(false);
      setShopToDisconnect(null);
    }
  };

  const fetchOrders = useCallback(
    async (signal) => {
      if (!selectedShop) return;
      setLoadingData(true);
      try {
        const response = await shopifyService.getOrders(selectedShop.id, { limit: 50 });
        if (signal?.aborted) return;
        setOrders(response.data.data.orders);
      } catch (err) {
        if (err.name === "AbortError" || signal?.aborted) return;
        showError(err.response?.data?.message || "Failed to load orders");
      } finally {
        if (!signal?.aborted) setLoadingData(false);
      }
    },
    [selectedShop, showError]
  );

  const fetchProducts = useCallback(
    async (signal) => {
      if (!selectedShop) return;
      setLoadingData(true);
      try {
        const response = await shopifyService.getProducts(selectedShop.id, { limit: 50 });
        if (signal?.aborted) return;
        setProducts(response.data.data.products);
      } catch (err) {
        if (err.name === "AbortError" || signal?.aborted) return;
        showError(err.response?.data?.message || "Failed to load products");
      } finally {
        if (!signal?.aborted) setLoadingData(false);
      }
    },
    [selectedShop, showError]
  );

  const handleCloseOnboarding = () => {
    setShowOnboardingModal(false);
    localStorage.setItem("hasSeenOnboarding", "true");
  };

  const formatCurrency = (amount, currency = "USD") => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDateShort = (dateString) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusBadgeClass = (status) => {
    if (status === "paid" || status === "fulfilled") return "bg-success/15 text-success border-0";
    if (status === "shipped") return "bg-accent/15 text-accent border-0";
    return "bg-muted text-muted-foreground border-0";
  };

  return (
    <div className="space-y-8">
      {/* Welcome — compass style */}
      <motion.div
        className="rounded-xl border border-border bg-card p-6 shadow-card"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold mb-1">Welcome back, {user?.name} 👋</h1>
            <p className="text-muted-foreground text-sm">{user?.email}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant="secondary" className="font-medium">
              {user?.role || "Merchant"}
            </Badge>
            <Badge variant="outline" className="font-medium">
              {shops.length} {shops.length === 1 ? "store" : "stores"} connected
            </Badge>
            <Badge className="bg-success/15 text-success border-0">Active</Badge>
          </div>
        </div>
      </motion.div>

      {/* Connect first store — compass style */}
      {!loadingShops && shops.length === 0 && (
        <motion.div
          className="rounded-xl border border-border bg-card p-12 text-center shadow-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-accent/20 to-accent/5 flex items-center justify-center mb-6">
            <Plus className="h-8 w-8 text-accent" />
          </div>
          <h2 className="text-xl font-semibold mb-2">Connect Your First Store</h2>
          <p className="text-muted-foreground text-sm mb-6 max-w-sm mx-auto">
            Enter your Shopify store domain to get started with Crowvex
          </p>
          <form onSubmit={handleConnectShop} className="flex max-w-md mx-auto gap-3">
            <Input
              placeholder="your-store.myshopify.com"
              value={shopDomain}
              onChange={(e) => setShopDomain(e.target.value)}
              className="h-11 flex-1"
              disabled={connectingShop}
            />
            <Button
              type="submit"
              className="h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold px-6"
              disabled={connectingShop}
            >
              {connectingShop ? "Connecting…" : "Connect"}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground mt-3">
            You&apos;ll be redirected to Shopify to authorize Crowvex
          </p>
        </motion.div>
      )}

      {/* Loading stores skeleton */}
      {loadingShops && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center justify-between mb-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-9 w-24" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        </motion.div>
      )}

      {/* Connected Stores — compass style grid */}
      {!loadingShops && shops.length > 0 && (
        <>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Connected Stores</h2>
              <Button variant="outline" size="sm" className="gap-2" asChild>
                <Link to="/settings/integrations">
                  <Plus className="h-4 w-4" />
                  Add Store
                </Link>
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {shops.map((shop) => (
                <div
                  key={shop.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedShop(shop)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedShop(shop);
                    }
                  }}
className={`rounded-xl border border-border bg-card p-5 cursor-pointer transition-all shadow-card hover:shadow-card-hover ${
                      selectedShop?.id === shop.id
                        ? "ring-2 ring-accent border-accent/30"
                        : "hover:border-border"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 dark:bg-accent/10 flex items-center justify-center shrink-0">
                        <Store className="h-5 w-5 text-primary dark:text-accent" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{shop.shop_domain}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Calendar className="h-3 w-3" />
                          Connected {formatDateShort(shop.installed_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {shop.is_active && (
                        <Badge className="bg-success/15 text-success border-0 text-xs">
                          Active
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive text-xs h-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShopToDisconnect(shop);
                        setShowDisconnectModal(true);
                      }}
                    >
                      <X className="h-3 w-3 mr-1" /> Disconnect
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Profit Dashboard */}
          {selectedShop && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-6"
            >
              {profitSummary?.missingCogsCount > 0 && (
                <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-[260px]">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      {profitSummary.missingCogsCount} order(s) are missing cost data. These orders are not included in the profit numbers below until their costs are completed.
                    </p>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/missing-costs" className="whitespace-nowrap">
                      Add missing costs
                    </Link>
                  </Button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">Profit overview</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Includes only orders with complete cost data (COGS, fees, and shipping).
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Costs from:{" "}
                    {sourceFilter === "all"
                      ? "Printful + Printify"
                      : sourceFilter === "printful"
                        ? "Printful only"
                        : sourceFilter === "printify"
                          ? "Printify only"
                          : "Manual only"}.
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <DateRangeSelector
                    value={dateRangePreset}
                    onChange={({ preset, start, end }) => {
                      setDateRangePreset(preset);
                      setDateRange({ start, end });
                    }}
                    customStart={dateRange?.start}
                    customEnd={dateRange?.end}
                  />
                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value)}
                    className="h-9 rounded-md border border-input bg-background px-2 text-xs"
                  >
                    <option value="all">All PODs</option>
                    <option value="printful">Printful only</option>
                    <option value="printify">Printify only</option>
                    <option value="manual">Manual only</option>
                  </select>
                </div>
              </div>

              {loadingProfit ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-24 rounded-xl" />
                  ))}
                </div>
              ) : profitSummary ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-border bg-card p-4 shadow-card">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Revenue</p>
                      <p className="text-xl font-semibold mt-1">{formatCurrency(profitSummary.revenue ?? 0)}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Last {dateRangePreset === "30" ? "30 days" : dateRangePreset === "7" ? "7 days" : dateRangePreset === "90" ? "90 days" : "period"}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 shadow-card">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Total costs</p>
                      <p className="text-xl font-semibold mt-1">{formatCurrency(profitSummary.totalCosts ?? 0)}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">COGS + Fees + Shipping</p>
                    </div>
                    <div className={`rounded-xl border border-border bg-card p-4 shadow-card ${(profitSummary.productProfit ?? 0) < 0 ? "border-red-500/30" : ""}`}>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Product profit</p>
                      <p className={`text-xl font-semibold mt-1 ${(profitSummary.productProfit ?? 0) < 0 ? "text-red-600" : "text-green-600"}`}>
                        {formatCurrency(profitSummary.productProfit ?? 0)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">Before ad spend & expenses</p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 shadow-card">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Profit margin</p>
                      <p className={`text-xl font-semibold mt-1 ${
                        profitSummary.profitMarginPct != null
                          ? profitSummary.profitMarginPct >= 20
                            ? "text-green-600"
                            : profitSummary.profitMarginPct >= 10
                              ? "text-amber-600"
                              : "text-red-600"
                          : ""
                      }`}>
                        {profitSummary.profitMarginPct != null ? `${Number(profitSummary.profitMarginPct).toFixed(1)}%` : "—"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">Product margin</p>
                    </div>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-border bg-card p-4 shadow-card">
                      <h3 className="text-sm font-semibold mb-1">Revenue & profit by day</h3>
                      <p className="text-xs text-muted-foreground mb-4">
                        Compare daily revenue (what customers paid) and product profit (after COGS, fees, shipping). Use the date range above to change the period.
                      </p>
                      <div className="h-72 min-h-[288px] w-full">
                        {profitDaily.length > 0 ? (
                          <Bar
                            data={{
                              labels: profitDaily.map((d) => {
                                try {
                                  const dt = typeof d.date === "string" ? new Date(d.date + "Z") : new Date(d.date);
                                  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" });
                                } catch {
                                  return d.date;
                                }
                              }),
                              datasets: [
                                {
                                  label: "Revenue",
                                  data: profitDaily.map((d) => d.revenue ?? 0),
                                  backgroundColor: "hsl(199 89% 48% / 0.85)",
                                  borderColor: "hsl(199 89% 48%)",
                                  borderWidth: 1,
                                  borderRadius: 4,
                                  barPercentage: 0.75,
                                  categoryPercentage: 0.8,
                                },
                                {
                                  label: "Product profit",
                                  data: profitDaily.map((d) => d.productProfit ?? 0),
                                  backgroundColor: profitDaily.map((d) =>
                                    (d.productProfit ?? 0) >= 0 ? "hsl(142 76% 36% / 0.85)" : "hsl(0 72% 51% / 0.85)"
                                  ),
                                  borderColor: profitDaily.map((d) =>
                                    (d.productProfit ?? 0) >= 0 ? "hsl(142 76% 36%)" : "hsl(0 72% 51%)"
                                  ),
                                  borderWidth: 1,
                                  borderRadius: 4,
                                  barPercentage: 0.75,
                                  categoryPercentage: 0.8,
                                },
                              ],
                            }}
                            options={{
                              ...getDefaultChartOptions(),
                              scales: {
                                x: {
                                  grid: { display: false },
                                  ticks: { maxRotation: 45, font: { size: 11 }, autoSkip: true, maxTicksLimit: 12 },
                                  title: { display: true, text: "Date", font: { size: 11 } },
                                },
                                y: {
                                  ticks: { callback: (v) => `$${Number(v).toFixed(0)}`, font: { size: 11 } },
                                  title: { display: true, text: "Amount ($)", font: { size: 11 } },
                                  beginAtZero: true,
                                },
                              },
                              plugins: {
                                legend: { position: "bottom", labels: { boxWidth: 14, padding: 14, usePointStyle: true } },
                                tooltip: {
                                  callbacks: {
                                    label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.raw)}`,
                                    title: (items) => (items[0]?.label ? `Date: ${items[0].label}` : ""),
                                  },
                                },
                              },
                            }}
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No data in range. Try a different date range or ensure orders have cost data.</div>
                        )}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 shadow-card">
                      <h3 className="text-sm font-semibold mb-4">Cost breakdown</h3>
                      <div className="h-64 min-h-[256px] w-full">
                        {profitSummary.costBreakdown && (profitSummary.costBreakdown.cogs_total > 0 || profitSummary.costBreakdown.payment_fee > 0 || profitSummary.costBreakdown.shopify_fee > 0 || profitSummary.costBreakdown.shipping_cost > 0 || (profitSummary.costBreakdown.file_digitization_cost ?? 0) > 0) ? (() => {
                          const costData = [
                            { label: "COGS", value: profitSummary.costBreakdown.cogs_total || 0, color: "hsl(262 83% 58%)" },
                            { label: "Payment fees", value: profitSummary.costBreakdown.payment_fee || 0, color: "hsl(142 76% 36%)" },
                            { label: "Shopify fees", value: profitSummary.costBreakdown.shopify_fee || 0, color: "hsl(38 92% 50%)" },
                            { label: "Shipping", value: profitSummary.costBreakdown.shipping_cost || 0, color: "hsl(199 89% 48%)" },
                            { label: "File digitization", value: profitSummary.costBreakdown.file_digitization_cost ?? 0, color: "hsl(280 60% 50%)" },
                          ].filter((d) => d.value > 0);
                          return (
                            <Doughnut
                              data={{
                                labels: costData.map((d) => d.label),
                                datasets: [{ data: costData.map((d) => d.value), backgroundColor: costData.map((d) => d.color), borderWidth: 0 }],
                              }}
                              options={{
                                ...getDefaultChartOptions(),
                                cutout: "50%",
                                layout: { padding: { top: 8, bottom: 8 } },
                                plugins: {
                                  legend: { position: "bottom", labels: { boxWidth: 12, padding: 12, usePointStyle: true } },
                                  tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.raw)}` } },
                                },
                              }}
                            />
                          );
                        })() : (
                          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No cost data in range</div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-card p-4 shadow-card">
                    <h3 className="text-sm font-semibold mb-1">Top 10 products by profit</h3>
                    <p className="text-xs text-muted-foreground mb-4">
                      Each bar is one product variant; bar length = profit (revenue minus COGS and fees). Hover for details.
                    </p>
                    <div className="h-64 min-h-[256px] w-full">
                      {profitByProduct.data?.length > 0 ? (() => {
                        const values = profitByProduct.data.map((p) => p.profit ?? 0);
                        const hasAnyProfit = values.some((v) => v !== 0);
                        if (!hasAnyProfit) {
                          return (
                            <div className="flex flex-col items-center justify-center h-full gap-2 text-center px-4">
                              <p className="text-sm font-medium text-muted-foreground">No profit bars to show</p>
                              <p className="text-xs text-muted-foreground max-w-sm">
                                You have orders for these variants, but none have product costs (COGS) set. Add costs in Integrations or product settings to see profit per product here.
                              </p>
                            </div>
                          );
                        }
                        const maxVal = Math.max(...values, 1);
                        return (
                          <Bar
                            data={{
                              labels: profitByProduct.data.map((p) => p.display_label ?? p.product_title ?? p.variant_title ?? String(p.shopify_variant_id ?? "")),
                              datasets: [
                                {
                                  label: "Profit",
                                  data: values,
                                  backgroundColor: "hsl(142 76% 36%)",
                                  borderRadius: 4,
                                },
                              ],
                            }}
                            options={{
                              ...getDefaultChartOptions(),
                              indexAxis: "y",
                              scales: {
                                x: {
                                  min: 0,
                                  suggestedMax: maxVal * 1.15,
                                  ticks: { callback: (v) => `$${v}`, font: { size: 11 } },
                                  grid: { display: true },
                                },
                                y: { ticks: { font: { size: 10 }, maxRotation: 0 } },
                              },
                              plugins: {
                                legend: { display: false },
                                tooltip: {
                                  callbacks: {
                                    label: (ctx) => {
                                      const row = profitByProduct.data[ctx.dataIndex];
                                      if (row?.profit == null) return "No cost data";
                                      return `Profit: ${formatCurrency(row.profit)}`;
                                    },
                                  },
                                },
                              },
                            }}
                          />
                        );
                      })() : (
                        <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No product data in range</div>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      This is a quick snapshot. A dedicated product view can be added later.
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
                      <h3 className="text-sm font-semibold">Recent orders</h3>
                      <Button variant="ghost" size="sm" asChild>
                        <Link to="/orders">View all orders</Link>
                      </Button>
                    </div>
                    {profitByOrder.data?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Order</th>
                              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Date</th>
                              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Revenue</th>
                              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Costs</th>
                              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Profit</th>
                              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Margin</th>
                              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Source</th>
                            </tr>
                          </thead>
                          <tbody>
                            {profitByOrder.data.map((row) => (
                              <tr
                                key={row.id}
                                className={`border-b border-border last:border-0 hover:bg-muted/20 ${(row.profit ?? 0) < 0 ? "bg-red-500/5" : ""}`}
                              >
                                <td className="px-4 py-3">
                                  <Link to={`/orders/${row.shopify_order_id}`} className="text-sm font-medium text-primary hover:underline">
                                    #{row.order_number || row.shopify_order_id}
                                  </Link>
                                </td>
                                <td className="px-4 py-3 text-sm text-muted-foreground">{row.order_date || "—"}</td>
                                <td className="px-4 py-3 text-sm">{formatCurrency(row.revenue)}</td>
                                <td className="px-4 py-3 text-sm">
                                  {formatCurrency((row.cogs_total ?? 0) + (row.payment_fee ?? 0) + (row.shopify_fee ?? 0) + (row.shipping_cost ?? 0) + (row.file_digitization_cost ?? 0))}
                                </td>
                                <td className={`px-4 py-3 text-sm font-medium ${(row.profit ?? 0) < 0 ? "text-red-600" : "text-green-600"}`}>
                                  {row.profit != null ? formatCurrency(row.profit) : "—"}
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  {row.profit_margin_pct != null ? `${Number(row.profit_margin_pct).toFixed(1)}%` : "—"}
                                </td>
                                <td className="px-4 py-3">
                                  <Badge variant="secondary" className="text-xs capitalize">
                                    {row.cogs_source || "—"}
                                  </Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="py-12 text-center text-muted-foreground text-sm">
                        No orders with profit data in this range. Connect Printful or Printify to sync costs.
                      </div>
                    )}
                  </div>
                </>
              ) : !loadingProfit && selectedShop ? (
                <div className="rounded-xl border border-border bg-card p-12 text-center shadow-card">
                  <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
                  <p className="text-muted-foreground font-medium">We&apos;re syncing your Shopify orders</p>
                  <p className="text-sm text-muted-foreground mt-1">Connect Printful or Printify to import costs automatically, or set costs manually.</p>
                  <Button variant="outline" className="mt-4" asChild>
                    <Link to="/settings/integrations">Connect POD provider</Link>
                  </Button>
                </div>
              ) : null}
            </motion.div>
          )}
        </>
      )}

      <ConfirmModal
        isOpen={showDisconnectModal}
        onClose={() => {
          if (!disconnectingShop) {
            setShowDisconnectModal(false);
            setShopToDisconnect(null);
          }
        }}
        onConfirm={handleDisconnectShop}
        title="Disconnect Store"
        message={`Are you sure you want to disconnect ${shopToDisconnect?.shop_domain}? This action cannot be undone.`}
        confirmText="Disconnect"
        cancelText="Cancel"
        confirmVariant="danger"
        loading={disconnectingShop}
      />

      <OrderDetailsModal
        order={selectedOrder}
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />

      <OnboardingModal
        isOpen={showOnboardingModal}
        onClose={handleCloseOnboarding}
      />
    </div>
  );
};

export default Dashboard;
