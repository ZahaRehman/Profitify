import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-6">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-muted-foreground">404</h1>
        <p className="text-xl font-medium mt-2 text-foreground">
          Page not found
        </p>
        <p className="text-sm text-muted-foreground mt-2 max-w-sm mx-auto">
          The page you are looking for does not exist or has been moved.
        </p>
        <Button asChild className="mt-6" variant="accent">
          <Link to="/dashboard">Go to Dashboard</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
