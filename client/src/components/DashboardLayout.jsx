import { DashboardNavbar } from "./DashboardNavbar";
import { ShopInitialSyncOverlay } from "./ShopInitialSyncOverlay";
import { PodConnectPromptOverlay } from "./PodConnectPromptOverlay";
import { SetupWizardModal } from "./SetupWizardModal";

export function DashboardLayout({ children }) {
  return (
    <ShopInitialSyncOverlay>
      <PodConnectPromptOverlay>
        <SetupWizardModal />
        <div className="min-h-screen bg-background">
          <DashboardNavbar />
          <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8">{children}</main>
        </div>
      </PodConnectPromptOverlay>
    </ShopInitialSyncOverlay>
  );
}
