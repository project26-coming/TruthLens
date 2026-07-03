import { CheckCircle2, AlertTriangle, ShieldAlert } from "lucide-react";

const MAP = {
  reliable: {
    label: "Reliable",
    color: "trust-reliable",
    bg: "trust-bg-reliable",
    icon: CheckCircle2,
    dot: "bg-[var(--tl-green)]",
  },
  needs_verification: {
    label: "Needs Verification",
    color: "trust-yellow",
    bg: "trust-bg-yellow",
    icon: AlertTriangle,
    dot: "bg-[var(--tl-yellow)]",
  },
  suspicious: {
    label: "Highly Suspicious",
    color: "trust-red",
    bg: "trust-bg-red",
    icon: ShieldAlert,
    dot: "bg-[var(--tl-red)]",
  },
};

export default function TrustMeter({ verdict, score = 0, confidence = 0, compact = false }) {
  const cfg = MAP[verdict] || MAP.needs_verification;
  const Icon = cfg.icon;

  if (compact) {
    return (
      <span
        data-testid="trust-badge"
        className={`inline-flex items-center gap-1.5 text-xs font-mono px-2 py-1 border ${cfg.color}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
        {cfg.label}
      </span>
    );
  }

  return (
    <div
      data-testid="trust-meter"
      className={`border border-[var(--tl-border)] bg-white p-8 ${cfg.bg}`}
    >
      <div className="overline">Trust Meter</div>
      <div className={`flex items-center gap-3 mt-4 ${cfg.color}`}>
        <Icon className="w-8 h-8" strokeWidth={1.5} />
        <div className="font-display text-4xl font-extrabold tracking-tight" data-testid="trust-verdict">
          {cfg.label}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-6">
        <div>
          <div className="overline">Credibility</div>
          <div className="mt-1 font-mono text-3xl" data-testid="trust-score">{score}<span className="text-neutral-400">/100</span></div>
          <div className="mt-2 h-1 bg-neutral-200 relative overflow-hidden">
            <div className={`h-1 ${cfg.dot}`} style={{ width: `${Math.max(3, Math.min(100, score))}%` }} />
          </div>
        </div>
        <div>
          <div className="overline">AI Confidence</div>
          <div className="mt-1 font-mono text-3xl" data-testid="trust-confidence">{confidence}<span className="text-neutral-400">/100</span></div>
          <div className="mt-2 h-1 bg-neutral-200 relative overflow-hidden">
            <div className="h-1 bg-black" style={{ width: `${Math.max(3, Math.min(100, confidence))}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
