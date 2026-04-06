import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { Button } from "../components/ui/Button";

const SubscriptionSuccess = () => {
  const [verifying, setVerifying] = useState(true);
  const { checkSubscriptionStatus } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const verifyAndRedirect = async () => {
      try {
        await checkSubscriptionStatus();
        setTimeout(() => {
          navigate("/dashboard");
        }, 2000);
      } catch (error) {
        console.error("Error verifying subscription:", error);
        setVerifying(false);
      }
    };

    verifyAndRedirect();
  }, [checkSubscriptionStatus, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-success/10 via-background to-success/5 p-6">
      <motion.div
        className="w-full max-w-md rounded-2xl border bg-card p-10 text-center shadow-modal"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <div className="mx-auto w-16 h-16 rounded-full bg-success/15 flex items-center justify-center mb-6">
          <CheckCircle2 className="h-8 w-8 text-success" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Payment Successful!</h1>
        <p className="text-muted-foreground text-sm mb-6">
          Your subscription has been activated.
        </p>

        {verifying ? (
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-success border-t-transparent" />
            </div>
            <p className="text-sm text-muted-foreground">
              Verifying your subscription...
            </p>
          </div>
        ) : (
          <Button
            onClick={() => navigate("/dashboard")}
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
          >
            Go to Dashboard
          </Button>
        )}
      </motion.div>
    </div>
  );
};

export default SubscriptionSuccess;
