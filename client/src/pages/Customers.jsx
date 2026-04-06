import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../hooks/useToast";
import shopifyService from "../services/shopify";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Users } from "lucide-react";

const Customers = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { error: showError } = useToast();

  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [loadingShops, setLoadingShops] = useState(false);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const customersAbortControllerRef = useRef(null);
  const shopsAbortControllerRef = useRef(null);

  useEffect(() => {
    if (shopsAbortControllerRef.current) shopsAbortControllerRef.current.abort();
    const controller = new AbortController();
    shopsAbortControllerRef.current = controller;
    fetchShops(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedShop) {
      setCustomers([]);
      return;
    }
    if (customersAbortControllerRef.current) customersAbortControllerRef.current.abort();
    const controller = new AbortController();
    customersAbortControllerRef.current = controller;
    fetchCustomers(controller.signal);
    return () => controller.abort();
  }, [selectedShop]);

  const fetchShops = useCallback(
    async (signal) => {
      setLoadingShops(true);
      try {
        const response = await shopifyService.getShops();
        if (signal?.aborted) return;
        setShops(response.data.data.shops);
        if (response.data.data.shops.length > 0 && !selectedShop) {
          setSelectedShop(response.data.data.shops[0]);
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

  const fetchCustomers = useCallback(
    async (signal) => {
      if (!selectedShop) return;
      setLoadingCustomers(true);
      try {
        const response = await shopifyService.getCustomers(selectedShop.id, { limit: 100 });
        if (signal?.aborted) return;
        setCustomers(response.data.data.customers);
      } catch (err) {
        if (err.name === "AbortError" || signal?.aborted) return;
        showError(err.response?.data?.message || "Failed to load customers");
      } finally {
        if (!signal?.aborted) setLoadingCustomers(false);
      }
    },
    [selectedShop, showError]
  );

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold">Customers</h1>
        {loadingShops ? (
          <Skeleton className="h-10 w-[280px]" />
        ) : shops.length === 0 ? null : (
          <Select
            value={selectedShop?.id ?? ""}
            onValueChange={(id) => {
              const shop = shops.find((s) => s.id === id);
              setSelectedShop(shop || null);
            }}
            disabled={loadingCustomers}
          >
            <SelectTrigger className="w-[280px]">
              <SelectValue placeholder="Select store" />
            </SelectTrigger>
            <SelectContent>
              {shops.map((shop) => (
                <SelectItem key={shop.id} value={shop.id}>
                  {shop.shop_domain}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {loadingShops ? (
        <div className="rounded-xl border border-border bg-card p-8 shadow-card">
          <Skeleton className="h-8 w-64 mb-6" />
          <Skeleton className="h-12 w-full max-w-md" />
        </div>
      ) : shops.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-16 text-center shadow-card">
          <div className="mx-auto w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
            <Users className="h-10 w-10 text-muted-foreground/50" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No Stores Connected</h3>
          <p className="text-muted-foreground text-sm mb-6 max-w-md mx-auto">
            Connect a Shopify store to view and manage your customers
          </p>
          <Button onClick={() => navigate("/dashboard")} className="bg-accent text-accent-foreground hover:bg-accent/90">
            Go to Dashboard
          </Button>
        </div>
      ) : (
        <>
          {loadingCustomers ? (
            <div className="rounded-xl border border-border bg-card p-8 shadow-card">
              <div className="space-y-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            </div>
          ) : customers.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-16 text-center shadow-card">
              <div className="mx-auto w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
                <Users className="h-10 w-10 text-muted-foreground/50" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No Customers Found</h3>
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                This store doesn&apos;t have any customers yet. Customers will appear here once they make purchases.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Name
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Email
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Phone
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Created
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((customer) => (
                      <tr
                        key={customer.id}
                        className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
                      >
                        <td className="px-4 py-3 text-sm font-medium">
                          {customer.first_name || customer.last_name
                            ? `${customer.first_name || ""} ${customer.last_name || ""}`.trim()
                            : "N/A"}
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {customer.email || "N/A"}
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {customer.phone || "N/A"}
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {formatDate(customer.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground">
                Showing {customers.length} customer{customers.length !== 1 ? "s" : ""}
              </div>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
};

export default Customers;
