import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { useToast } from "../hooks/useToast";
import shopifyService from "../services/shopify";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/Badge";
import { Skeleton } from "../components/ui/Skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Loader2, RefreshCw, Unplug, CheckCircle2 } from "lucide-react";
import { dispatchIntegrationsChanged } from "../lib/integration-events";

const Integrations = () => {
  const { success, error: showError } = useToast();
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [printifyStatus, setPrintifyStatus] = useState(null);
  const [printfulStatus, setPrintfulStatus] = useState(null);
  const [loadingShops, setLoadingShops] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [loadingPrintfulStatus, setLoadingPrintfulStatus] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [printifyShopId, setPrintifyShopId] = useState("");
  const [printifyShops, setPrintifyShops] = useState([]);
  const [printfulApiKey, setPrintfulApiKey] = useState("");
  const [printfulStoreId, setPrintfulStoreId] = useState("");
  const [printfulStores, setPrintfulStores] = useState([]);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [connectingPrintful, setConnectingPrintful] = useState(false);
  const [syncingPrintful, setSyncingPrintful] = useState(false);
  const [disconnectingPrintful, setDisconnectingPrintful] = useState(false);
  const [validating, setValidating] = useState(false);
  const [validatingPrintful, setValidatingPrintful] = useState(false);

  const selectedShopRef = useRef(selectedShop);
  selectedShopRef.current = selectedShop;
  const showErrorRef = useRef(showError);
  showErrorRef.current = showError;

  const fetchShops = useCallback(async () => {
    setLoadingShops(true);
    try {
      const response = await shopifyService.getShops();
      const shopList = response.data?.data?.shops ?? [];
      setShops(shopList);
      if (shopList.length > 0 && !selectedShopRef.current) {
        setSelectedShop(shopList[0]);
      }
    } catch (err) {
      showErrorRef.current(err.response?.data?.message || "Failed to load stores");
    } finally {
      setLoadingShops(false);
    }
  }, []);

  const selectedShopId = selectedShop?.id ?? null;

  const fetchPrintifyStatus = useCallback(async () => {
    if (!selectedShopId) {
      setPrintifyStatus(null);
      return;
    }
    setLoadingStatus(true);
    try {
      const response = await shopifyService.getPrintifyStatus(selectedShopId);
      const data = response.data?.data ?? {};
      setPrintifyStatus(data);
    } catch (err) {
      if (
        err.response?.status === 404 ||
        err.response?.data?.message?.toLowerCase?.().includes("not found")
      ) {
        setPrintifyStatus({ connected: false });
      } else {
        setPrintifyStatus({ connected: false });
      }
    } finally {
      setLoadingStatus(false);
    }
  }, [selectedShopId]);

  useEffect(() => {
    fetchShops();
  }, [fetchShops]);

  const fetchPrintfulStatus = useCallback(async () => {
    if (!selectedShopId) {
      setPrintfulStatus(null);
      return;
    }
    setLoadingPrintfulStatus(true);
    try {
      const response = await shopifyService.getPrintfulStatus(selectedShopId);
      const data = response.data?.data ?? {};
      setPrintfulStatus(data);
    } catch {
      setPrintfulStatus({ connected: false });
    } finally {
      setLoadingPrintfulStatus(false);
    }
  }, [selectedShopId]);

  useEffect(() => {
    fetchPrintifyStatus();
  }, [fetchPrintifyStatus]);

  useEffect(() => {
    fetchPrintfulStatus();
  }, [fetchPrintfulStatus]);

  const handleValidateToken = async () => {
    if (!apiKey.trim() || !selectedShop) return;
    setValidating(true);
    try {
      const response = await shopifyService.validatePrintifyToken(selectedShop.id, {
        apiKey: apiKey.trim(),
      });
      const shopsList = response.data?.data?.shops ?? [];
      setPrintifyShops(shopsList);
      if (shopsList.length === 1) {
        setPrintifyShopId(String(shopsList[0].id));
      } else if (shopsList.length > 1) {
        setPrintifyShopId(shopsList[0]?.id ? String(shopsList[0].id) : "");
      }
    } catch (err) {
      showError(
        err.response?.data?.message || "Invalid API key. Please check the token and try again."
      );
      setPrintifyShops([]);
    } finally {
      setValidating(false);
    }
  };

  const handleConnect = async () => {
    if (!apiKey.trim() || !selectedShop) return;
    if (printifyShops.length > 1 && !printifyShopId) {
      showError("Please select a Printify shop");
      return;
    }
    setConnecting(true);
    try {
      await shopifyService.connectPrintify(selectedShop.id, {
        apiKey: apiKey.trim(),
        printifyShopId: printifyShopId || undefined,
      });
      success("Printify connected successfully");
      setApiKey("");
      setPrintifyShops([]);
      setPrintifyShopId("");
      fetchPrintifyStatus();
      dispatchIntegrationsChanged();
    } catch (err) {
      showError(err.response?.data?.message || "Failed to connect Printify");
    } finally {
      setConnecting(false);
    }
  };

  const handleSync = async () => {
    if (!selectedShop) return;
    setSyncing(true);
    try {
      await shopifyService.syncPrintify(selectedShop.id);
      success("Sync completed. Order costs updated from Printify.");
      fetchPrintifyStatus();
    } catch (err) {
      const msg = err.response?.data?.message || "Sync failed";
      if (err.response?.status === 429) {
        showError("Sync is rate limited. Please try again in a few minutes.");
      } else {
        showError(msg);
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    if (!selectedShop) return;
    setDisconnecting(true);
    try {
      await shopifyService.disconnectPrintify(selectedShop.id);
      success("Printify disconnected");
      setPrintifyStatus({ connected: false });
      fetchPrintifyStatus();
      dispatchIntegrationsChanged();
    } catch (err) {
      showError(err.response?.data?.message || "Failed to disconnect");
    } finally {
      setDisconnecting(false);
    }
  };

  const handleValidatePrintfulToken = async () => {
    if (!printfulApiKey.trim() || !selectedShop) return;
    setValidatingPrintful(true);
    try {
      const response = await shopifyService.validatePrintfulToken(selectedShop.id, {
        apiKey: printfulApiKey.trim(),
      });
      const storesList = response.data?.data?.stores ?? [];
      setPrintfulStores(storesList);
      if (storesList.length === 1) {
        setPrintfulStoreId(String(storesList[0].id));
      } else if (storesList.length > 1) {
        setPrintfulStoreId(storesList[0]?.id ? String(storesList[0].id) : "");
      }
    } catch (err) {
      showError(
        err.response?.data?.message || "Invalid API key. Please check the token and try again."
      );
      setPrintfulStores([]);
    } finally {
      setValidatingPrintful(false);
    }
  };

  const handleConnectPrintful = async () => {
    if (!printfulApiKey.trim() || !selectedShop) return;
    if (printfulStores.length > 1 && !printfulStoreId) {
      showError("Please select a Printful store");
      return;
    }
    setConnectingPrintful(true);
    try {
      await shopifyService.connectPrintful(selectedShop.id, {
        apiKey: printfulApiKey.trim(),
        printfulStoreId: printfulStoreId || undefined,
      });
      success("Printful connected successfully");
      setPrintfulApiKey("");
      setPrintfulStores([]);
      setPrintfulStoreId("");
      fetchPrintfulStatus();
      dispatchIntegrationsChanged();
    } catch (err) {
      showError(err.response?.data?.message || "Failed to connect Printful");
    } finally {
      setConnectingPrintful(false);
    }
  };

  const handleSyncPrintful = async () => {
    if (!selectedShop) return;
    setSyncingPrintful(true);
    try {
      await shopifyService.syncPrintful(selectedShop.id);
      success("Sync completed. Order costs updated from Printful.");
      fetchPrintfulStatus();
    } catch (err) {
      const msg = err.response?.data?.message || "Sync failed";
      if (err.response?.status === 429) {
        showError("Sync is rate limited. Please try again in a few minutes.");
      } else {
        showError(msg);
      }
    } finally {
      setSyncingPrintful(false);
    }
  };

  const handleDisconnectPrintful = async () => {
    if (!selectedShop) return;
    setDisconnectingPrintful(true);
    try {
      await shopifyService.disconnectPrintful(selectedShop.id);
      success("Printful disconnected");
      setPrintfulStatus({ connected: false });
      fetchPrintfulStatus();
      dispatchIntegrationsChanged();
    } catch (err) {
      showError(err.response?.data?.message || "Failed to disconnect");
    } finally {
      setDisconnectingPrintful(false);
    }
  };

  const formatDate = (d) => {
    if (!d) return "—";
    return new Date(d).toLocaleString();
  };

  return (
    <motion.div
      className="space-y-6 pb-24"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold">Integrations</h1>
        {loadingShops ? (
          <Skeleton className="h-10 w-[280px]" />
        ) : shops.length > 0 ? (
          <Select
            value={selectedShop?.id ?? ""}
            onValueChange={(id) => {
              const shop = shops.find((s) => s.id === id);
              setSelectedShop(shop || null);
            }}
            disabled={loadingStatus}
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
        <div className="rounded-xl border border-border bg-card p-8 shadow-card">
          <p className="text-sm text-muted-foreground">
            Connect a store from the Dashboard to manage integrations.
          </p>
        </div>
      )}

      {selectedShop && (
        <div className="space-y-6">
        <div className="rounded-xl border border-border bg-card p-6 shadow-card">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center">
                <span className="text-lg font-bold text-success">P</span>
              </div>
              <div>
                <h2 className="font-semibold">Printify</h2>
                <p className="text-xs text-muted-foreground">Print-on-demand integration</p>
              </div>
            </div>
            {loadingStatus ? (
              <Skeleton className="h-6 w-24" />
            ) : printifyStatus?.connected ? (
              <Badge className="bg-success/15 text-success border-0 gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Connected
              </Badge>
            ) : null}
          </div>

          {loadingStatus ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full max-w-md" />
              <Skeleton className="h-10 w-32" />
            </div>
          ) : printifyStatus?.connected ? (
            <div className="space-y-4">
              {printifyStatus.printify_shop_id && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Shop ID</p>
                  <p className="text-sm font-medium font-mono">
                    {printifyStatus.printify_shop_id}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground mb-1">Last synced</p>
                <p className="text-sm">
                  {formatDate(printifyStatus.last_synced_at)}
                  {printifyStatus.sync_status && ` · ${printifyStatus.sync_status}`}
                </p>
              </div>
              {printifyStatus.sync_error_message && (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  {printifyStatus.sync_error_message}
                </p>
              )}
              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSync}
                  disabled={syncing}
                  className="gap-2"
                >
                  {syncing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  {syncing ? "Syncing…" : "Sync Now"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDisconnect}
                  disabled={disconnecting}
                  className="text-destructive hover:text-destructive gap-2"
                >
                  <Unplug className="h-3.5 w-3.5" />
                  {disconnecting ? "Disconnecting…" : "Disconnect"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                <p className="text-sm font-medium mb-2">To connect Printify:</p>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Go to Printify → My Account → Connections → Personal Access Token</li>
                  <li>Generate a new token and paste it below</li>
                </ol>
              </div>
              <div className="space-y-2">
                <Label htmlFor="printify-api-key">API key (Personal Access Token)</Label>
                <Input
                  id="printify-api-key"
                  type="password"
                  placeholder="Paste your Printify API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="max-w-md h-11"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={handleValidateToken}
                  disabled={validating || !apiKey.trim()}
                >
                  {validating ? "Validating…" : "Validate & list shops"}
                </Button>
              </div>
              {printifyShops.length > 1 && (
                <div className="space-y-2">
                  <Label>Select Printify shop</Label>
                  <Select value={printifyShopId} onValueChange={setPrintifyShopId}>
                    <SelectTrigger className="max-w-md">
                      <SelectValue placeholder="— Select —" />
                    </SelectTrigger>
                    <SelectContent>
                      {printifyShops.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.title || s.name || s.id}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {printifyShops.length === 1 && (
                <p className="text-sm text-muted-foreground">One shop found. You can connect below.</p>
              )}
              <Button
                onClick={handleConnect}
                disabled={connecting || !apiKey.trim()}
                className="h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold px-6 gap-2"
              >
                {connecting && <Loader2 className="h-4 w-4 animate-spin" />}
                {connecting ? "Connecting…" : "Connect Printify"}
              </Button>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-card">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <span className="text-lg font-bold text-primary">PF</span>
              </div>
              <div>
                <h2 className="font-semibold">Printful</h2>
                <p className="text-xs text-muted-foreground">Print-on-demand integration</p>
              </div>
            </div>
            {loadingPrintfulStatus ? (
              <Skeleton className="h-6 w-24" />
            ) : printfulStatus?.connected ? (
              <Badge className="bg-success/15 text-success border-0 gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Connected
              </Badge>
            ) : null}
          </div>

          {loadingPrintfulStatus ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full max-w-md" />
              <Skeleton className="h-10 w-32" />
            </div>
          ) : printfulStatus?.connected ? (
            <div className="space-y-4">
              {printfulStatus.printful_store_id && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Store ID</p>
                  <p className="text-sm font-medium font-mono">
                    {printfulStatus.printful_store_id}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground mb-1">Last synced</p>
                <p className="text-sm">
                  {formatDate(printfulStatus.last_synced_at)}
                  {printfulStatus.sync_status && ` · ${printfulStatus.sync_status}`}
                </p>
              </div>
              {printfulStatus.sync_error_message && (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  {printfulStatus.sync_error_message}
                </p>
              )}
              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSyncPrintful}
                  disabled={syncingPrintful}
                  className="gap-2"
                >
                  {syncingPrintful ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  {syncingPrintful ? "Syncing…" : "Sync Now"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDisconnectPrintful}
                  disabled={disconnectingPrintful}
                  className="text-destructive hover:text-destructive gap-2"
                >
                  <Unplug className="h-3.5 w-3.5" />
                  {disconnectingPrintful ? "Disconnecting…" : "Disconnect"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                <p className="text-sm font-medium mb-2">To connect Printful:</p>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Go to Printful Developer Portal → Tokens → create Private Token</li>
                  <li>Generate a new token and paste it below</li>
                </ol>
              </div>
              <div className="space-y-2">
                <Label htmlFor="printful-api-key">API key (Private Token)</Label>
                <Input
                  id="printful-api-key"
                  type="password"
                  placeholder="Paste your Printful API key"
                  value={printfulApiKey}
                  onChange={(e) => setPrintfulApiKey(e.target.value)}
                  className="max-w-md h-11"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={handleValidatePrintfulToken}
                  disabled={validatingPrintful || !printfulApiKey.trim()}
                >
                  {validatingPrintful ? "Validating…" : "Validate & list stores"}
                </Button>
              </div>
              {printfulStores.length > 1 && (
                <div className="space-y-2">
                  <Label>Select Printful store</Label>
                  <Select value={printfulStoreId} onValueChange={setPrintfulStoreId}>
                    <SelectTrigger className="max-w-md">
                      <SelectValue placeholder="— Select —" />
                    </SelectTrigger>
                    <SelectContent>
                      {printfulStores.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.title || s.name || s.id}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {printfulStores.length === 1 && (
                <p className="text-sm text-muted-foreground">One store found. You can connect below.</p>
              )}
              <Button
                onClick={handleConnectPrintful}
                disabled={connectingPrintful || !printfulApiKey.trim()}
                className="h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold px-6 gap-2"
              >
                {connectingPrintful && <Loader2 className="h-4 w-4 animate-spin" />}
                {connectingPrintful ? "Connecting…" : "Connect Printful"}
              </Button>
            </div>
          )}
        </div>
        </div>
      )}
    </motion.div>
  );
};

export default Integrations;
