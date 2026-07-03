import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ScanEye } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    const r = await login(email, password);
    setLoading(false);
    if (r.ok) nav("/verify");
    else setError(r.error);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-12">
      <form
        onSubmit={submit}
        data-testid="login-form"
        className="w-full max-w-md border border-[var(--tl-border)] bg-white p-10"
      >
        <ScanEye className="w-6 h-6" strokeWidth={1.5} />
        <div className="overline mt-6">Welcome back</div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight mt-2">Log in to TruthLens</h1>

        <label className="block mt-8 text-xs font-mono uppercase tracking-widest text-neutral-500">Email</label>
        <input
          data-testid="login-email-input"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full mt-2 border border-[var(--tl-border)] bg-white px-4 py-3 rounded-sm focus:border-black outline-none"
          placeholder="you@example.com"
        />

        <label className="block mt-5 text-xs font-mono uppercase tracking-widest text-neutral-500">Password</label>
        <input
          data-testid="login-password-input"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full mt-2 border border-[var(--tl-border)] bg-white px-4 py-3 rounded-sm focus:border-black outline-none"
          placeholder="••••••••"
        />

        {error && (
          <div data-testid="login-error" className="mt-4 text-sm text-[var(--tl-red)]">{error}</div>
        )}

        <button
          data-testid="login-submit-button"
          disabled={loading}
          className="w-full mt-8 bg-black text-white py-3 rounded-sm hover:bg-black/80 disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
        <div className="mt-6 text-sm text-neutral-600 text-center">
          New here?{" "}
          <a href="/signup" data-testid="login-goto-signup" className="text-black underline underline-offset-4">
            Create an account
          </a>
        </div>
      </form>
    </div>
  );
}
