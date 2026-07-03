import { Link } from "react-router-dom";
import { ArrowRight, ScanEye, Image as ImgIcon, Link2, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Landing() {
  const { user } = useAuth();
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[var(--tl-border)]" data-testid="landing-hero">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'url(https://images.unsplash.com/photo-1545431613-51ec097943c6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHxhYnN0cmFjdCUyMHByaXNtJTIwbGlnaHQlMjByZWZyYWN0aW9ufGVufDB8fHx8MTc4Mjk1NjczMnww&ixlib=rb-4.1.0&q=85)',
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="relative max-w-7xl mx-auto px-6 md:px-10 py-24 md:py-36">
          <div className="overline">Fact-check anything · Powered by Claude Sonnet 4.5</div>
          <h1 className="font-display font-black text-4xl sm:text-5xl lg:text-7xl tracking-tight mt-4 max-w-4xl leading-none">
            Cut through the noise.<br/>
            <span className="text-neutral-500">Verify the truth.</span>
          </h1>
          <p className="mt-8 text-base md:text-lg text-neutral-700 max-w-2xl leading-relaxed">
            Paste a headline, drop a screenshot, or share a URL. TruthLens returns a
            trust score, evidence, trusted sources, and a plain-English explanation—
            in seconds.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              to={user ? "/verify" : "/signup"}
              data-testid="hero-cta-primary"
              className="inline-flex items-center gap-2 bg-black text-white px-6 py-3 rounded-sm hover:bg-black/80 transition-colors"
            >
              {user ? "Verify a claim" : "Start free"} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/learn"
              data-testid="hero-cta-secondary"
              className="inline-flex items-center gap-2 border border-black px-6 py-3 rounded-sm hover:bg-black hover:text-white transition-colors"
            >
              Learn to spot fakes
            </Link>
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-20">
        <div className="overline">What you can verify</div>
        <h2 className="font-display font-extrabold text-3xl md:text-4xl tracking-tight mt-3">
          Four ways in. One trusted answer out.
        </h2>
        <div className="mt-10 grid grid-borders grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-[var(--tl-border)]">
          {[
            { icon: ScanEye, title: "Paste text", body: "Analyze a headline, tweet, WhatsApp forward, or full claim." },
            { icon: ImgIcon, title: "Upload image", body: "Detect AI-generation signs, manipulation, and misleading context." },
            { icon: ImgIcon, title: "Upload screenshot", body: "Extract the claim from a social post and verify it." },
            { icon: Link2, title: "Paste URL", body: "Assess the domain reputation and article credibility." },
          ].map((f, i) => (
            <div key={i} className="p-8 bg-white card-lift" data-testid={`feature-card-${i}`}>
              <f.icon className="w-6 h-6" strokeWidth={1.5} />
              <div className="mt-6 font-display text-xl font-bold">{f.title}</div>
              <p className="mt-2 text-sm text-neutral-600 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust meter explainer */}
      <section className="bg-white border-y border-[var(--tl-border)]">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-20 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="overline">Trust Meter</div>
            <h3 className="font-display font-extrabold text-3xl md:text-4xl tracking-tight mt-3">
              Three states. No jargon.
            </h3>
            <p className="mt-6 text-neutral-700 leading-relaxed">
              Every check ends with one of three verdicts and a plain-English
              explanation—including an &ldquo;Explain like I&rsquo;m 15&rdquo; mode.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {[
              { c: "trust-reliable", dot: "bg-[var(--tl-green)]", l: "Reliable", d: "Verified against trusted sources. Score 70-100." },
              { c: "trust-yellow", dot: "bg-[var(--tl-yellow)]", l: "Needs verification", d: "Mixed signals. Some context missing." },
              { c: "trust-red", dot: "bg-[var(--tl-red)]", l: "Highly suspicious", d: "Contradicts reliable sources. Score 0-39." },
            ].map((s, i) => (
              <div key={i} className={`border ${s.c} p-6 flex items-start gap-4 bg-white`}>
                <span className={`w-3 h-3 rounded-full mt-1.5 ${s.dot}`} />
                <div>
                  <div className="font-display font-bold text-lg">{s.l}</div>
                  <div className="text-sm text-neutral-600 mt-1">{s.d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-20 text-center">
        <Sparkles className="w-8 h-8 mx-auto" strokeWidth={1.5} />
        <h3 className="font-display font-extrabold text-3xl md:text-5xl tracking-tight mt-6">
          Ready to verify?
        </h3>
        <p className="mt-4 text-neutral-600 max-w-xl mx-auto">Start with one claim. It takes less than 15 seconds.</p>
        <Link
          to={user ? "/verify" : "/signup"}
          data-testid="footer-cta"
          className="mt-8 inline-flex items-center gap-2 bg-black text-white px-6 py-3 rounded-sm hover:bg-black/80"
        >
          {user ? "Go to Verify" : "Create free account"} <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      <footer className="border-t border-[var(--tl-border)] py-8 text-center text-xs font-mono text-neutral-500">
        TruthLens · Built for a more trustworthy internet
      </footer>
    </div>
  );
}
