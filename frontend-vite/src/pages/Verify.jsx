import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { Type, Link2, Image as ImgIcon, Upload, ScanEye } from "lucide-react";

const TABS = [
  { key: "text", label: "Paste text", icon: Type },
  { key: "url", label: "Paste URL", icon: Link2 },
  { key: "image", label: "Upload image", icon: ImgIcon },
];

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = r.result || "";
      // Strip prefix "data:xxx;base64,"
      const comma = s.indexOf(",");
      resolve(comma >= 0 ? s.slice(comma + 1) : s);
    };
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export default function Verify() {
  const nav = useNavigate();
  const [tab, setTab] = useState("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onImage = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
      setError("Please use a JPEG, PNG, or WEBP image.");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      setError("Image is too large (max 8MB).");
      return;
    }
    setError("");
    setImageFile(f);
    setImagePreview(URL.createObjectURL(f));
  };

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      let res;
      if (tab === "text") {
        if (!text.trim()) { setError("Enter some text to verify."); setLoading(false); return; }
        res = await api.post("/verify/text", { content: text, kind: "text" });
      } else if (tab === "url") {
  if (!url.trim()) {
    setError("Enter a URL.");
    setLoading(false);
    return;
  }

  res = await api.post("/verify/url", {
    url: url.trim()
  });
} else {
        if (!imageFile) { setError("Choose an image first."); setLoading(false); return; }
        const b64 = await fileToBase64(imageFile);
        res = await api.post("/verify/image", {
          image_base64: b64,
          mime_type: imageFile.type,
          note,
        });
      }
      nav(`/results/${res.data.id}`);
    } catch (e) {
      setError(formatApiError(e));
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 md:px-10 py-12">
      <div className="overline">Verify</div>
      <h1 className="font-display font-extrabold text-4xl md:text-5xl tracking-tight mt-3">
        What do you want to check?
      </h1>
      <p className="text-neutral-600 mt-4 max-w-2xl leading-relaxed">
        Choose an input mode. Your check is analyzed with AI and returns a
        trust score, evidence, and source analysis.
      </p>

      {/* Tabs */}
      <div className="mt-10 border-b border-[var(--tl-border)] flex" data-testid="verify-tabs">
        {TABS.map((t) => {
          const Active = t.key === tab;
          return (
            <button
              key={t.key}
              data-testid={`verify-tab-${t.key}`}
              onClick={() => { setTab(t.key); setError(""); }}
              className={`px-5 py-3 -mb-px text-sm inline-flex items-center gap-2 border-b-2 transition-colors ${
                Active ? "border-black text-black" : "border-transparent text-neutral-500 hover:text-black"
              }`}
            >
              <t.icon className="w-4 h-4" strokeWidth={1.5} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Panels */}
      <div className="mt-8 border border-[var(--tl-border)] bg-white p-8">
        {tab === "text" && (
          <div>
            <label className="overline">Claim / statement</label>
            <textarea
              data-testid="verify-text-input"
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder='e.g. "Drinking coffee cures cancer."'
              className="mt-3 w-full border border-[var(--tl-border)] bg-white p-4 rounded-sm outline-none focus:border-black leading-relaxed"
            />
          </div>
        )}

        {tab === "url" && (
          <div>
            <label className="overline">Article URL</label>
            <input
              data-testid="verify-url-input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/news/article"
              className="mt-3 w-full border border-[var(--tl-border)] bg-white p-4 rounded-sm outline-none focus:border-black"
            />
          </div>
        )}

        {tab === "image" && (
          <div>
            <label className="overline">Image or screenshot</label>
            <div className="mt-3 border border-dashed border-[var(--tl-border)] p-6 flex items-center gap-6 bg-neutral-50">
              <label className="cursor-pointer inline-flex items-center gap-2 bg-black text-white px-4 py-2 rounded-sm hover:bg-black/80">
                <Upload className="w-4 h-4" /> Choose image
                <input
                  data-testid="verify-image-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onImage}
                  className="hidden"
                />
              </label>
              <span className="text-xs font-mono text-neutral-500">JPEG, PNG, WEBP · max 8MB</span>
            </div>
            {imagePreview && (
              <div className="mt-6">
                <img
                  data-testid="verify-image-preview"
                  src={imagePreview}
                  alt="preview"
                  className="max-h-72 border border-[var(--tl-border)]"
                />
              </div>
            )}
            <label className="overline mt-6 block">Note (optional)</label>
            <input
              data-testid="verify-image-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Where did you see this? What claim is it making?"
              className="mt-3 w-full border border-[var(--tl-border)] bg-white p-4 rounded-sm outline-none focus:border-black"
            />
          </div>
        )}

        {error && (
          <div data-testid="verify-error" className="mt-6 text-sm text-[var(--tl-red)]">{error}</div>
        )}

        <div className="mt-8 flex items-center gap-4">
          <button
            data-testid="verify-submit-button"
            onClick={submit}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-black text-white px-6 py-3 rounded-sm hover:bg-black/80 disabled:opacity-60"
          >
            <ScanEye className="w-4 h-4" /> {loading ? "Analyzing…" : "Verify now"}
          </button>
          {loading && (
            <div className="relative w-40 h-6 border border-[var(--tl-border)] bg-white overflow-hidden">
              <div className="scan-line" />
              <div className="relative text-xs font-mono text-neutral-500 flex items-center h-full pl-3">scanning…</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
