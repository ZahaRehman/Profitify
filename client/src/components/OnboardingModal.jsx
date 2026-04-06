import Modal from './ui/Modal';
import Button from './ui/Button';

const OnboardingModal = ({ isOpen, onClose }) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="🎉 Welcome to Growx – Onboarding Dashboard"
      size="xl"
      showCloseButton={true}
    >
      <div className="space-y-6 text-gray-700 dark:text-dark-text-secondary">
        <div>
          <p className="text-base leading-relaxed mb-4">
            Welcome to Growx, your dashboard for managing Shopify stores in one place.
          </p>
          <p className="text-base leading-relaxed">
            Growx allows you to securely connect your Shopify store, view orders and customers, and manage your stores from a single dashboard.
          </p>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900 dark:bg-opacity-20 border-l-4 border-blue-500 p-4 rounded-r-lg">
          <p className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">
            To get started, connect your Shopify store below.
          </p>
        </div>

        <div className="space-y-6">
          <div className="border-l-4 border-primary pl-4 py-2">
            <h3 className="text-lg font-semibold text-primary dark:text-dark-text mb-3">
              🔹 Connect Your Shopify Store
            </h3>
            <p className="text-sm mb-2">
              Link your Shopify store to start viewing orders and customers.
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm ml-4">
              <li>Enter your Shopify store domain (e.g. your-store.myshopify.com) in the field on the dashboard.</li>
              <li>Click Connect Store.</li>
              <li>You will be redirected to Shopify to complete the OAuth authorization process.</li>
              <li>Log in to your Shopify account and approve the requested permissions.</li>
            </ul>
            <p className="text-sm mt-2 italic">
              Growx only accesses the data required to fetch orders and customers. No data is modified without your action.
            </p>
          </div>
        </div>

        <div className="bg-green-50 dark:bg-green-900 dark:bg-opacity-20 border-l-4 border-green-500 p-4 rounded-r-lg mt-6">
          <h3 className="text-lg font-semibold text-green-800 dark:text-green-300 mb-2">
            📦 What Happens After Connecting?
          </h3>
          <p className="text-sm text-green-700 dark:text-green-400">
            After successful connection:
          </p>
          <ul className="list-disc list-inside space-y-1 text-sm ml-4 mt-2 text-green-700 dark:text-green-400">
            <li>Your Shopify orders will be visible on the dashboard</li>
            <li>You can view order details and customer information</li>
            <li>Products and store info are synced for easy management</li>
          </ul>
        </div>
      </div>

      <div className="mt-6 pt-6 border-t border-alabaster dark:border-dark-border">
        <Button
          variant="primary"
          onClick={onClose}
          fullWidth
          size="lg"
        >
          Got it, let's get started!
        </Button>
      </div>
    </Modal>
  );
};

export default OnboardingModal;
