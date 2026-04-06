import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { Users, CreditCard, DollarSign, TrendingUp, AlertTriangle } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Skeleton } from "../../components/ui/Skeleton";

const formatCurrency = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n ?? 0);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { error } = useToast();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get("/admin/dashboard/stats");
        setStats(response.data.data);
      } catch (err) {
        error("Failed to fetch dashboard stats");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [error]);

  const statConfig = [
    {
      label: "Total merchants",
      value: stats?.total_merchants ?? 0,
      raw: false,
      icon: Users,
    },
    {
      label: "Active subscriptions",
      description: "Active + trialing",
      value: stats?.active_subscriptions ?? 0,
      raw: false,
      icon: CreditCard,
    },
    {
      label: "MRR",
      description: "Monthly recurring revenue",
      value: stats?.mrr != null ? formatCurrency(stats.mrr) : "—",
      raw: true,
      icon: DollarSign,
    },
    {
      label: "Total profit tracked",
      description: "All merchants, complete order costs",
      value: formatCurrency(stats?.total_profit_tracked ?? 0),
      raw: true,
      icon: TrendingUp,
    },
    {
      label: "Merchants with sync errors",
      value: stats?.merchants_with_sync_errors ?? 0,
      raw: false,
      icon: AlertTriangle,
      footerLink:
        stats?.merchants_with_sync_errors > 0 ? (
          <Link
            to="/admin/merchants?sync_errors=1"
            className="text-xs font-medium text-accent hover:underline mt-2 inline-block"
          >
            View filtered list →
          </Link>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6 p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold">Admin overview</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Platform metrics and merchant health
        </p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-4 w-24 mb-3" />
              <Skeleton className="h-8 w-16" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {statConfig.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="rounded-xl border bg-card p-5 shadow-card hover:shadow-card-hover transition-shadow h-full flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {stat.label}
                  </p>
                  <stat.icon className="h-4 w-4 text-muted-foreground" />
                </div>
                {stat.description && (
                  <p className="text-xs text-muted-foreground mb-2">{stat.description}</p>
                )}
                <p className={`text-2xl font-bold ${stat.raw ? "" : ""}`}>
                  {stat.raw
                    ? stat.value
                    : typeof stat.value === "number"
                      ? Number(stat.value).toLocaleString()
                      : stat.value}
                </p>
                {stat.footerLink}
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
