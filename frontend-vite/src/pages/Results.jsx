import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import TrustMeter from "@/components/TrustMeter";
import { Sparkles, BookOpen, ArrowLeft, AlertTriangle } from "lucide-react";
import { Switch } from "@/components/ui/switch";

export default function Results() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [err, setErr] = useState("");
  const [eli15, setEli15] = useState(false);

  useEffect(() => {
    api.get(`/history/${id}`).then((r) => setItem(r.data)).catch((e) => setErr(formatApiError(e)));
  }, [id]);

  if (err) return <div className="max-w-4xl mx-auto p-10 text-[var(--tl-red)]" data-testid="results-error">{err}</div>;
  if (!item) return <div className="max-w-4xl mx-auto p-10 font-mono text-sm text-neutral-500">Loading…</div>;

  const r = item.result || {};
  const isImage = item.input_kind === "image";

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10 py-12" data-testid="results-page">
      <Link to="/verify" className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-black" data-testid="results-back">
        <ArrowLeft className="w-4 h-4" /> Back to verify
      </Link>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-0 border-t border-l border-[var(--tl-border)] grid-borders">
        {/* Trust meter */}
        <div className="lg:col-span-1 bg-white p-8">
          <TrustMeter
            verdict={r.verdict}
            score={r.credibility_score || 0}
            confidence={r.confidence || 0}
          />
        </div>

        {/* Summary + Explanation */}
        <div className="lg:col-span-2 bg-white p-8">
          <div className="overline">Input</div>
          <div className="mt-2 text-sm font-mono text-neutral-500 break-words">
            {item.input_kind.toUpperCase()} · {new Date(item.created_at).toLocaleString()}
          </div>
          <div className="mt-2 text-neutral-800 line-clamp-3 leading-relaxed" data-testid="results-input-preview">
            {item.input_preview}
          </div>

          <div className="mt-8 border-t border-[var(--tl-border)] pt-6">
            <div className="flex items-center justify-between">
              <div className="overline">Summary</div>
              <label className="inline-flex items-center gap-3 text-sm">
                <Sparkles className="w-4 h-4 text-[var(--tl-yellow)]" />
                Explain like I&rsquo;m 15
                <Switch
                  data-testid="results-eli15-switch"
                  checked={eli15}
                  onCheckedChange={setEli15}
                />
              </label>
            </div>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight mt-3" data-testid="results-summary">
              {r.summary}
            </h2>
            <div className={`mt-4 p-5 border border-[var(--tl-border)] leading-relaxed ${eli15 ? "bg-[var(--tl-butter)]" : "bg-neutral-50"}`}>
              <p data-testid="results-explanation">
                {eli15 ? r.explain_like_15 : r.explanation}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Evidence / Sources / Related */}
      <div className="mt-0 grid grid-cols-1 lg:grid-cols-3 gap-0 border-l border-[var(--tl-border)] grid-borders">
        <div className="bg-white p-8" data-testid="results-evidence">
          <div className="overline">Evidence</div>
          <ul className="mt-4 space-y-4">
            {(r.evidence || []).map((e, i) => (
              <li key={i} className="border-l-2 border-black pl-4">
                <div className="font-display font-bold text-sm">{e.point}</div>
                <div className="text-sm text-neutral-600 mt-1 leading-relaxed">{e.detail}</div>
              </li>
            ))}
            {(!r.evidence || r.evidence.length === 0) && <div className="text-sm text-neutral-500">No evidence surfaced.</div>}
          </ul>
        </div>

        <div className="bg-white p-8" data-testid="results-sources">
          <div className="overline">Trusted sources</div>
          <ul className="mt-4 space-y-4">
            {(r.trusted_sources || []).map((s, i) => (
              <li key={i}>
                <div className="font-display font-bold text-sm flex items-center gap-2">
                  <BookOpen className="w-4 h-4" strokeWidth={1.5} /> {s.name}
                </div>
                <div className="text-sm text-neutral-600 mt-1 leading-relaxed">{s.why}</div>
              </li>
            ))}
            {(!r.trusted_sources || r.trusted_sources.length === 0) && (
              <div className="text-sm text-neutral-500">No sources cited.</div>
            )}
          </ul>
        </div>

        <div className="bg-white p-8" data-testid="results-related">
          <div className="overline">Related articles</div>
          <ul className="mt-4 space-y-4">
            {(r.related_articles || []).map((a, i) => (
              <li key={i}>
                <div className="font-display font-bold text-sm">{a.title}</div>
                <div className="text-xs font-mono text-neutral-500 mt-1">{a.source}</div>
                <div className="text-sm text-neutral-600 mt-1 leading-relaxed">{a.gist}</div>
              </li>
            ))}
            {(!r.related_articles || r.related_articles.length === 0) && (
              <div className="text-sm text-neutral-500">No related coverage found.</div>
            )}
          </ul>
        </div>
      </div>

      {/* Image-specific panels */}
      {isImage && (
        <div className="mt-0 grid grid-cols-1 md:grid-cols-2 gap-0 border-l border-[var(--tl-border)] grid-borders">
          <div className="bg-white p-8" data-testid="results-image-signs">
            <div className="overline">AI generation signs</div>
            <ul className="mt-4 space-y-2 text-sm text-neutral-700">
              {(r.ai_generation_signs || []).map((s, i) => <li key={i}>· {s}</li>)}
              {(!r.ai_generation_signs || r.ai_generation_signs.length === 0) && (
                <li className="text-neutral-500">No obvious AI generation signs.</li>
              )}
            </ul>
            <div className="overline mt-6">Manipulation signs</div>
            <ul className="mt-4 space-y-2 text-sm text-neutral-700">
              {(r.manipulation_signs || []).map((s, i) => <li key={i}>· {s}</li>)}
              {(!r.manipulation_signs || r.manipulation_signs.length === 0) && (
                <li className="text-neutral-500">No manipulation signs detected.</li>
              )}
            </ul>
          </div>
          <div className="bg-white p-8" data-testid="results-image-context">
            <div className="overline">Context notes</div>
            <ul className="mt-4 space-y-2 text-sm text-neutral-700 leading-relaxed">
              {(r.context_notes || []).map((s, i) => <li key={i}>· {s}</li>)}
              {(!r.context_notes || r.context_notes.length === 0) && (
                <li className="text-neutral-500">No additional context notes.</li>
              )}
            </ul>
            {r.description && (
              <>
                <div className="overline mt-6">What the image shows</div>
                <p className="mt-3 text-sm text-neutral-700 leading-relaxed">{r.description}</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Red flags */}
      {r.red_flags && r.red_flags.length > 0 && (
        <div className="mt-8 border border-[var(--tl-red)] bg-white p-6" data-testid="results-red-flags">
          <div className="flex items-center gap-2 trust-red">
            <AlertTriangle className="w-5 h-5" strokeWidth={1.5} />
            <div className="overline" style={{ color: "var(--tl-red)" }}>Red flags</div>
          </div>
          <ul className="mt-3 grid md:grid-cols-2 gap-2 text-sm">
            {r.red_flags.map((f, i) => <li key={i}>· {f}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
