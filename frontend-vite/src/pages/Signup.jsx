import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ScanEye } from "lucide-react";

export default function Signup() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    const r = await register(name, email, password);
    setLoading(false);
    if (r.ok) nav("/verify");
    else setError(r.error);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-12">
      <form
        onSubmit={submit}
        data-testid="signup-form"
        className="w-full max-w-md border border-[var(--tl-border)] bg-white p-10"
      >
        <ScanEye className="w-6 h-6" strokeWidth={1.5} />
        <div className="overline mt-6">Get started</div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight mt-2">Create your TruthLens account</h1>

        <label className="block mt-8 text-xs font-mono uppercase tracking-widest text-neutral-500">Name</label>
        <input
          data-testid="signup-name-input"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full mt-2 border border-[var(--tl-border)] bg-white px-4 py-3 rounded-sm focus:border-black outline-none"
          placeholder="Your name"
        />

        <label className="block mt-5 text-xs font-mono uppercase tracking-widest text-neutral-500">Email</label>
        <input
          data-testid="signup-email-input"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full mt-2 border border-[var(--tl-border)] bg-white px-4 py-3 rounded-sm focus:border-black outline-none"
          placeholder="you@example.com"
        />

        <label className="block mt-5 text-xs font-mono uppercase tracking-widest text-neutral-500">Password</label>
        <input
          data-testid="signup-password-input"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full mt-2 border border-[var(--tl-border)] bg-white px-4 py-3 rounded-sm focus:border-black outline-none"
          placeholder="At least 6 characters"
        />

        {error && (
          <div data-testid="signup-error" className="mt-4 text-sm text-[var(--tl-red)]">{error}</div>
        )}

        <button
          data-testid="signup-submit-button"
          disabled={loading}
          className="w-full mt-8 bg-black text-white py-3 rounded-sm hover:bg-black/80 disabled:opacity-60"
        >
          {loading ? "Creating…" : "Create account"}
        </button>
        <div className="mt-6 text-sm text-neutral-600 text-center">
          Already have an account?{" "}
          <a href="/login" data-testid="signup-goto-login" className="text-black underline underline-offset-4">
            Sign in
          </a>
        </div>
      </form>
    </div>
  );
}
