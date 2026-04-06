import { useNavigate } from "react-router-dom";
import * as subscriptionService from "../services/subscription";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";
import { Button } from "./ui/Button";

const SubscriptionRequired = () => {
  const navigate = useNavigate();

  const handleSubscribe = async () => {
    try {
      const { checkout_url } = await subscriptionService.createCheckoutSession();
      window.location.href = checkout_url;
    } catch (error) {
      console.error("Error creating checkout session:", error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/5 p-6">
      <motion.div
        className="w-full max-w-md rounded-2xl border bg-card p-10 text-center shadow-modal"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <div className="mx-auto w-16 h-16 rounded-full bg-accent/15 flex items-center justify-center mb-6">
          <Lock className="h-8 w-8 text-accent" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Subscription Required</h1>
        <p className="text-muted-foreground text-sm mb-6">
          You need an active subscription to access Crowvex features.
        </p>
        <div className="rounded-lg border bg-muted/30 p-4 mb-6">
          <p className="text-3xl font-bold">
            $19{" "}
            <span className="text-sm font-normal text-muted-foreground">
              CAD/month
            </span>
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Button
            onClick={handleSubscribe}
            className="bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
          >
            Subscribe Now
          </Button>
          <Button variant="ghost" onClick={() => navigate("/login")}>
            Back to Login
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default SubscriptionRequired;
