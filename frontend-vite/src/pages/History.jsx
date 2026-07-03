import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import TrustMeter from "@/components/TrustMeter";
import { Trash2, Search, ArrowRight } from "lucide-react";

export default function History() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState("");

  const load = () => api.get("/history").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    if (!confirm("Delete this check?")) return;
    await api.delete(`/history/${id}`);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  if (items === null) return <div className="p-10 font-mono text-sm text-neutral-500">Loading…</div>;

  const filtered = items.filter((i) => {
    if (!q) return true;
    const s = (i.input_preview + " " + (i.result?.summary || "")).toLowerCase();
    return s.includes(q.toLowerCase());
  });

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10 py-12" data-testid="history-page">
      <div className="overline">History</div>
      <h1 className="font-display font-extrabold text-4xl md:text-5xl tracking-tight mt-3">
        Your past checks
      </h1>

      <div className="mt-8 flex items-center gap-3 border border-[var(--tl-border)] bg-white px-4 py-3">
        <Search className="w-4 h-4 text-neutral-400" />
        <input
          data-testid="history-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search your checks…"
          className="flex-1 outline-none bg-transparent text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 border border-dashed border-[var(--tl-border)] p-12 text-center" data-testid="history-empty">
          <div className="font-display text-2xl font-extrabold">No checks yet</div>
          <p className="text-sm text-neutral-600 mt-3">Run your first verification to see it here.</p>
          <Link to="/verify" className="mt-6 inline-flex bg-black text-white px-4 py-2 rounded-sm hover:bg-black/80">
            Verify something
          </Link>
        </div>
      ) : (
        <div className="mt-8 border-t border-l border-[var(--tl-border)] grid grid-cols-1 md:grid-cols-2 grid-borders">
          {filtered.map((i) => (
            <div key={i.id} className="bg-white p-6 card-lift" data-testid={`history-item-${i.id}`}>
              <div className="flex items-start justify-between gap-4">
                <TrustMeter
                  verdict={i.result?.verdict}
                  compact
                />
                <button
                  data-testid={`history-delete-${i.id}`}
                  onClick={() => remove(i.id)}
                  className="text-neutral-400 hover:text-[var(--tl-red)]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="text-xs font-mono text-neutral-500 mt-3">
                {i.input_kind.toUpperCase()} · {new Date(i.created_at).toLocaleString()}
              </div>
              <div className="font-display text-lg font-bold mt-2 line-clamp-2">
                {i.result?.summary || i.input_preview}
              </div>
              <p className="text-sm text-neutral-600 mt-2 line-clamp-2 leading-relaxed">
                {i.input_preview}
              </p>
              <Link
                to={`/results/${i.id}`}
                data-testid={`history-open-${i.id}`}
                className="mt-4 inline-flex items-center gap-1 text-sm font-medium hover:underline"
              >
                Open <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
