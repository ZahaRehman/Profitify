import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Store, Puzzle, Settings, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/Button";

const STORAGE_PREFIX = "crowvex_setup_wizard_done_";

function getStorageKey(userId) {
  return `${STORAGE_PREFIX}${userId}`;
}

/**
 * One-time setup wizard after first login: connect store → POD integrations → settings.
 */
export function SetupWizardModal() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user?.id) return;
    try {
      if (localStorage.getItem(getStorageKey(user.id))) return;
    } catch {
      return;
    }
    const t = window.setTimeout(() => setOpen(true), 450);
    return () => window.clearTimeout(t);
  }, [authLoading, isAuthenticated, user?.id]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const dismiss = () => {
    if (user?.id) {
      try {
        localStorage.setItem(getStorageKey(user.id), "1");
      } catch {
        /* ignore */
      }
    }
    setOpen(false);
  };

  if (!open) return null;

  const steps = [
    {
      icon: Store,
      title: "Connect your Shopify store",
      body: (
        <>
          From the{" "}
          <Link to="/dashboard" className="font-medium text-primary underline-offset-4 hover:underline">
            Dashboard
          </Link>
          , enter your store domain (e.g. your-store.myshopify.com) and complete the Shopify
          authorization. Your orders and catalog sync after you connect.
        </>
      ),
    },
    {
      icon: Puzzle,
      title: "Connect print-on-demand",
      body: (
        <>
          Open{" "}
          <Link
            to="/settings/integrations"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Integrations
          </Link>{" "}
          and link Printify or Printful so we can pull product costs and show accurate profit
          figures.
        </>
      ),
    },
    {
      icon: Settings,
      title: "Adjust settings",
      body: (
        <>
          Visit{" "}
          <Link
            to="/settings"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Settings
          </Link>{" "}
          to configure fees, tax in revenue, and other options to match how you run your store.
        </>
      ),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-background/90 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-wizard-title"
      aria-describedby="setup-wizard-desc"
    >
      <div className="pointer-events-auto flex max-h-[min(90vh,720px)] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-card shadow-lg">
        <div className="border-b border-border bg-muted/40 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/15">
              <Sparkles className="h-5 w-5 text-accent" aria-hidden />
            </div>
            <div>
              <h2 id="setup-wizard-title" className="text-lg font-semibold tracking-tight">
                Welcome to Crowvex
              </h2>
              <p id="setup-wizard-desc" className="text-sm text-muted-foreground">
                Quick setup in three steps
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto px-6 py-5">
          <ol className="space-y-5">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <step.icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="font-medium text-foreground">{step.title}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="border-t border-border bg-muted/20 px-6 py-4">
          <Button type="button" className="w-full" size="lg" onClick={dismiss}>
            Get started
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            This guide appears once per account on this device. You can continue setup in any order.
          </p>
        </div>
      </div>
    </div>
  );
}
