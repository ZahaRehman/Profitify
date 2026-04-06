import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import shopifyService from "../services/shopify";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";
import MonthYearSelect from "../components/MonthYearSelect";
import { expenseCategoryLabel } from "../constants/expenseCategories";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount ?? 0);

export default function MonthlyPnl() {
  const { error: showError } = useToast();
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [pnl, setPnl] = useState(null);
  const [loadingShops, setLoadingShops] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingShops(true);
    shopifyService
      .getShops()
      .then((res) => {
        if (!cancelled) {
          const list = res.data.data.shops || [];
          setShops(list);
          if (list.length > 0) setSelectedShop(list[0]);
        }
      })
      .finally(() => !cancelled && setLoadingShops(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedShop || !month) return;
    let cancelled = false;
    setLoading(true);
    shopifyService
      .getPnl(selectedShop.id, month)
      .then((res) => {
        if (!cancelled) setPnl(res.data.data);
      })
      .catch((err) => !cancelled && showError(err.response?.data?.message || "Failed to load P&L"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [selectedShop?.id, month, showError]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Monthly P&L</h1>
        <p className="text-muted-foreground text-sm mt-1">Business profit after expenses</p>
      </div>

      {loadingShops && <Skeleton className="h-10 w-48" />}
      {!loadingShops && shops.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <MonthYearSelect value={month} onChange={setMonth} />
            <Button variant="outline" asChild>
              <Link to="/expenses">Edit expenses</Link>
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            {loading ? (
              <div className="p-12">
                <Skeleton className="h-64 w-full" />
              </div>
            ) : pnl ? (
              <div className="p-6 space-y-6">
                <section>
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase mb-2">Product profit (automated)</h2>
                  <ul className="space-y-1 text-sm">
                    <li>Total revenue: {formatCurrency(pnl.revenue)}</li>
                    <li>Total COGS: -{formatCurrency(pnl.costBreakdown?.cogs_total)}</li>
                    <li>
                      Total fees: -
                      {formatCurrency((pnl.costBreakdown?.payment_fee || 0) + (pnl.costBreakdown?.shopify_fee || 0))}
                    </li>
                    <li>Total shipping: -{formatCurrency(pnl.costBreakdown?.shipping_cost)}</li>
                  </ul>
                  <p className="mt-2 font-semibold text-green-600">Product profit: {formatCurrency(pnl.productProfit)}</p>
                </section>
                <section>
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase mb-2">Business expenses</h2>
                  {pnl.expenses?.length > 0 ? (
                    <ul className="space-y-1 text-sm">
                      {pnl.expenses.map((e) => (
                        <li key={e.id}>
                          {e.label || expenseCategoryLabel(e.category)}: -{formatCurrency(e.amount)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No expenses entered for this month.</p>
                  )}
                  <p className="mt-2 font-semibold">Total expenses: -{formatCurrency(pnl.totalExpenses)}</p>
                </section>
                <div className="pt-4 border-t border-border">
                  <p className={`text-lg font-bold ${pnl.netBusinessProfit < 0 ? "text-red-600" : "text-green-600"}`}>
                    Net business profit: {formatCurrency(pnl.netBusinessProfit)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Net margin: {pnl.netMarginPct != null ? `${Number(pnl.netMarginPct).toFixed(1)}%` : "—"}
                  </p>
                  {pnl.monthOverMonthPct != null && (
                    <p className="text-sm mt-1">
                      {pnl.monthOverMonthPct >= 0 ? "↑" : "↓"} {Math.abs(pnl.monthOverMonthPct).toFixed(1)}% vs last month
                      (product profit)
                    </p>
                  )}
                </div>
                <div className="rounded-lg bg-muted/50 p-4 text-sm">
                  {pnl.netBusinessProfit >= 0
                    ? `Your product margins generated ${formatCurrency(pnl.productProfit)} this month. After business expenses, you kept ${formatCurrency(pnl.netBusinessProfit)}.`
                    : `Warning: Your business expenses exceeded your product profit by ${formatCurrency(-pnl.netBusinessProfit)} this month.`}
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-muted-foreground">No data for this month.</div>
            )}
          </div>
        </>
      )}
      {!loadingShops && shops.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <p className="text-muted-foreground">Connect a store first.</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link to="/dashboard">Dashboard</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
