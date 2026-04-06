import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Store, Puzzle } from "lucide-react";
import shopifyService from "../services/shopify";
import { Button } from "./ui/Button";
import { useToast } from "../hooks/useToast";
import { INTEGRATIONS_CHANGED_EVENT } from "../lib/integration-events";

const POLL_MS = 4000;

async function shopHasPod(shop) {
  if (!shop?.id) return false;
  try {
    const [py, pf] = await Promise.all([
      shopifyService.getPrintifyStatus(shop.id),
      shopifyService.getPrintfulStatus(shop.id),
    ]);
    const printify = py?.data?.data ?? py?.data ?? {};
    const printful = pf?.data?.data ?? pf?.data ?? {};
    return !!(printify.connected || printful.connected);
  } catch {
    return false;
  }
}

/** True if at least one connected shop has Printify or Printful connected. */
async function anyPodConnected(shops) {
  if (!shops?.length) return false;
  for (const s of shops) {
    if (await shopHasPod(s)) return true;
  }
  return false;
}

/**
 * When the user has Shopify stores but no POD (Printify/Printful) on any store,
 * shows a blocking modal and sends them to Integrations. Stops as soon as any POD is connected.
 */
export function PodConnectPromptOverlay({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { error: showError } = useToast();
  const showErrorRef = useRef(showError);
  showErrorRef.current = showError;

  const [shops, setShops] = useState([]);
  const [podConnected, setPodConnected] = useState(false);
  const [checking, setChecking] = useState(true);

  const onIntegrationsPage = location.pathname === "/settings/integrations";

  const refresh = useCallback(async () => {
    try {
      const res = await shopifyService.getShops();
      const list = res?.data?.data?.shops ?? res?.data?.shops ?? [];
      const shopList = Array.isArray(list) ? list : [];
      setShops(shopList);

      if (shopList.length === 0) {
        setPodConnected(false);
        setChecking(false);
        return;
      }

      const syncing = shopList.some((s) => s.initial_sync_status === "in_progress");
      if (syncing) {
        setChecking(false);
        return;
      }

      const hasPod = await anyPodConnected(shopList);
      setPodConnected(hasPod);
    } catch {
      showErrorRef.current("Could not verify integrations");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onIntegrationsSaved = () => refresh();
    window.addEventListener(INTEGRATIONS_CHANGED_EVENT, onIntegrationsSaved);
    return () => window.removeEventListener(INTEGRATIONS_CHANGED_EVENT, onIntegrationsSaved);
  }, [refresh]);

  useEffect(() => {
    if (shops.length === 0 || podConnected) return undefined;
    if (onIntegrationsPage) return undefined;
    const id = window.setInterval(refresh, POLL_MS);
    return () => window.clearInterval(id);
  }, [shops.length, podConnected, refresh, onIntegrationsPage]);

  const initialSyncBlocking = shops.some((s) => s.initial_sync_status === "in_progress");
  const needsPod =
    shops.length > 0 && !podConnected && !initialSyncBlocking && !checking;

  useEffect(() => {
    if (!needsPod || onIntegrationsPage) return;
    navigate("/settings/integrations", { replace: true });
  }, [needsPod, onIntegrationsPage, navigate]);

  const showBlockingOverlay = needsPod && !onIntegrationsPage;
  const showIntegrationsBanner = needsPod && onIntegrationsPage;

  const handleGoToIntegrations = () => {
    navigate("/settings/integrations");
  };

  return (
    <>
      {children}
      {showBlockingOverlay && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-background/95 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pod-prompt-title"
          aria-describedby="pod-prompt-desc"
        >
          <div className="pointer-events-auto w-full max-w-lg rounded-xl border border-border bg-card p-8 shadow-lg">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/15">
              <Store className="h-6 w-6 text-accent" aria-hidden />
            </div>
            <h2 id="pod-prompt-title" className="text-xl font-semibold tracking-tight">
              Connect a print-on-demand provider
            </h2>
            <p id="pod-prompt-desc" className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Connect Printify or Printful so we can pull product costs and show accurate profit
              analysis. You&apos;ll be taken to Integrations to finish setup.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button type="button" className="gap-2" onClick={handleGoToIntegrations}>
                <Puzzle className="h-4 w-4" aria-hidden />
                Go to integrations
              </Button>
            </div>
          </div>
        </div>
      )}
      {showIntegrationsBanner && (
        <div
          className="fixed bottom-0 left-0 right-0 z-[110] border-t border-border bg-card/95 px-4 py-3 shadow-lg backdrop-blur-md"
          role="status"
        >
          <div className="mx-auto max-w-7xl text-sm text-muted-foreground">
            <span className="font-medium text-foreground">POD required: </span>
            Connect Printify or Printful below to unlock profit analysis. This notice disappears once
            a connection is saved.
          </div>
        </div>
      )}
    </>
  );
}
