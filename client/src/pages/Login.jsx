import { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../hooks/useToast";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/label";
import { Check, Loader2 } from "lucide-react";

const Login = () => {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  useEffect(() => {
    const nextEmail = location.state?.email;
    if (nextEmail) setEmail(nextEmail);

    if (location.state?.registered) {
      success("Account created successfully! Please sign in.");
    }
  }, [location.state, success]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await login(email, password);

    if (result.success) {
      success("Welcome back!");
      if (result.user.role === "ADMIN") {
        navigate("/admin/dashboard");
      } else {
        navigate("/dashboard");
      }
    } else {
      showError(result.error);
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Streamline your Shopify store management"
      bullets={[
        {
          icon: <Check className="h-4 w-4" />,
          text: "Connect multiple Shopify stores",
        },
        {
          icon: <Check className="h-4 w-4" />,
          text: "Manage orders and products",
        },
        {
          icon: <Check className="h-4 w-4" />,
          text: "Real-time synchronization",
        },
      ]}
    >
      <div className="rounded-2xl border bg-card p-8 shadow-modal">
        <h2 className="text-2xl font-bold mb-1">Welcome Back</h2>
        <p className="text-muted-foreground text-sm mb-8">
          Sign in to your Crowvex account
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-11"
            />
          </div>
          <Button
            type="submit"
            className="w-full h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
            disabled={loading}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign In
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-accent font-medium hover:underline">
            Create merchant account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default Login;
