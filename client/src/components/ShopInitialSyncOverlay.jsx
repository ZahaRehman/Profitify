import { useState, useEffect, useCallback, useRef } from "react";
import { Loader2 } from "lucide-react";
import shopifyService from "../services/shopify";
import { useToast } from "../hooks/useToast";

const POLL_MS = 2500;

/**
 * Full-screen overlay while any connected shop has initial order backfill running.
 * Polls GET /shopify/shops until initial_sync_status is no longer in_progress.
 */
export function ShopInitialSyncOverlay({ children }) {
  const [shops, setShops] = useState([]);
  const { error: showError } = useToast();
  const showErrorRef = useRef(showError);
  showErrorRef.current = showError;

  const fetchShops = useCallback(async () => {
    try {
      const res = await shopifyService.getShops();
      setShops(res.data.data?.shops || []);
    } catch {
      showErrorRef.current("Could not check store sync status");
    }
  }, []);

  useEffect(() => {
    fetchShops();
  }, [fetchShops]);

  const syncing = shops.filter((s) => s.initial_sync_status === "in_progress");
  const blocking = syncing.length > 0;

  useEffect(() => {
    if (!blocking) return undefined;
    const id = window.setInterval(fetchShops, POLL_MS);
    return () => window.clearInterval(id);
  }, [blocking, fetchShops]);

  return (
    <>
      {children}
      {blocking && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-background/95 px-6 py-12 text-center backdrop-blur-md"
          role="alertdialog"
          aria-busy="true"
          aria-labelledby="sync-overlay-title"
          aria-describedby="sync-overlay-desc"
        >
          <Loader2 className="h-12 w-12 animate-spin text-accent" aria-hidden />
          <div className="max-w-md space-y-2">
            <h2 id="sync-overlay-title" className="text-xl font-semibold tracking-tight">
              Syncing your store
            </h2>
            <p id="sync-overlay-desc" className="text-sm text-muted-foreground leading-relaxed">
              We&apos;re importing your recent orders and calculating profit. You can use the app
              normally once this finishes.
            </p>
            <ul className="text-sm text-muted-foreground/90 pt-2 space-y-1">
              {syncing.map((s) => (
                <li key={s.id} className="font-mono text-xs">
                  {s.shop_domain}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground pt-2">
              This usually takes under a few minutes. You can keep this tab open.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
