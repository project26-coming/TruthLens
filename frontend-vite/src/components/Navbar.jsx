import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ScanEye, LogOut, Shield } from "lucide-react";

const linkCls = ({ isActive }) =>
  `text-sm tracking-tight transition-colors ${isActive ? "text-black" : "text-neutral-500 hover:text-black"}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <header className="border-b border-[var(--tl-border)] bg-white sticky top-0 z-40" data-testid="app-navbar">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 md:px-10 py-4">
        <Link to="/" className="flex items-center gap-2" data-testid="nav-logo">
          <ScanEye className="w-5 h-5" strokeWidth={1.5} />
          <span className="font-display font-extrabold text-lg tracking-tight">TruthLens</span>
        </Link>
        <nav className="hidden md:flex items-center gap-8">
  <NavLink
    to="/verify"
    className={linkCls}
    data-testid="nav-verify"
  >
    Verify
  </NavLink>

  <NavLink
    to="/history"
    className={linkCls}
    data-testid="nav-history"
  >
    History
  </NavLink>

  <NavLink
    to="/learn"
    className={linkCls}
    data-testid="nav-learn"
  >
    Learn
  </NavLink>

  {user?.role === "admin" && (
    <NavLink
      to="/admin"
      className={linkCls}
      data-testid="nav-admin"
    >
      <span className="inline-flex items-center gap-1.5">
        <Shield className="w-4 h-4" strokeWidth={1.5} />
        Admin
      </span>
    </NavLink>
  )}
</nav>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden sm:inline text-xs font-mono text-neutral-500" data-testid="nav-user-email">
                {user.email}
              </span>
              <button
                onClick={async () => { await logout(); nav("/"); }}
                data-testid="nav-logout-button"
                className="inline-flex items-center gap-1 text-sm border border-[var(--tl-border)] px-3 py-1.5 hover:bg-black hover:text-white transition-colors rounded-sm"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-neutral-700 hover:text-black" data-testid="nav-login">Login</Link>
              <Link to="/signup" data-testid="nav-signup" className="text-sm bg-black text-white px-3 py-1.5 rounded-sm hover:bg-black/80">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
