import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LayoutDashboard,
  Users,
  FileText,
  LogOut,
} from "lucide-react";

const adminLinks = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/merchants", label: "Merchants", icon: Users },
  { to: "/admin/logs", label: "System Logs", icon: FileText },
];

export function SidebarContent({ onLinkClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login");
    onLinkClick?.();
  };

  return (
    <>
      <div className="p-6">
        <Link
          to="/admin/dashboard"
          onClick={onLinkClick}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent/80 font-bold text-accent-foreground text-sm">
            C
          </div>
          <span className="text-lg font-semibold tracking-tight">
            Crowvex
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {adminLinks.map((link) => {
          const active =
            location.pathname === link.to ||
            (link.to === "/admin/merchants" &&
              location.pathname.startsWith("/admin/merchants"));
          return (
            <Link
              key={link.to}
              to={link.to}
              onClick={onLinkClick}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-accent/15 text-accent"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </>
  );
}

export default function AdminSidebar() {
  return (
    <aside className="hidden lg:flex w-64 flex-col border-r bg-card/50 fixed inset-y-0 left-0">
      <SidebarContent />
    </aside>
  );
}
