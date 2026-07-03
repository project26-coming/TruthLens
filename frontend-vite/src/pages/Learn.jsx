import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { BookOpen } from "lucide-react";

const IMAGES = [
  "https://images.unsplash.com/photo-1554696468-19f8c7a71ad5?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTN8MHwxfHNlYXJjaHwyfHxtYWduaWZ5aW5nJTIwZ2xhc3MlMjBuZXdzcGFwZXJ8ZW58MHx8fHwxNzgyOTU2NzMyfDA&ixlib=rb-4.1.0&q=85",
  "https://images.unsplash.com/photo-1689799514696-b16af9b53753?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzN8MHwxfHNlYXJjaHwyfHxwZXJzb24lMjByZWFkaW5nJTIwbmV3cyUyMG9uJTIwcGhvbmV8ZW58MHx8fHwxNzgyOTU2NzMyfDA&ixlib=rb-4.1.0&q=85",
];

export default function Learn() {
  const [items, setItems] = useState([]);
  const [active, setActive] = useState(null);
  const [body, setBody] = useState("");

  useEffect(() => { api.get("/learning").then((r) => setItems(r.data)); }, []);

  const open = async (id) => {
    setActive(id);
    const r = await api.get(`/learning/${id}`);
    setBody(r.data.body);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10 py-12" data-testid="learn-page">
      <div className="overline">Learn</div>
      <h1 className="font-display font-extrabold text-4xl md:text-5xl tracking-tight mt-3">
        Field guide to misinformation
      </h1>
      <p className="text-neutral-600 mt-4 max-w-2xl leading-relaxed">
        Short, practical primers so you can spot fakes before you share.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-0 border-t border-l border-[var(--tl-border)] grid-borders">
        {items.map((a, i) => (
          <button
            key={a.id}
            data-testid={`learn-card-${a.id}`}
            onClick={() => open(a.id)}
            className="text-left bg-white card-lift"
          >
            <img src={IMAGES[i % IMAGES.length]} alt="" className="w-full h-40 object-cover" />
            <div className="p-6">
              <div className="overline">{a.category} · {a.read_time}</div>
              <div className="font-display font-extrabold text-xl mt-3 tracking-tight">{a.title}</div>
              <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{a.excerpt}</p>
            </div>
          </button>
        ))}
      </div>

      {active && (
        <div className="mt-10 border border-[var(--tl-border)] bg-white p-8" data-testid="learn-article-body">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" strokeWidth={1.5} />
            <div className="overline">Article</div>
          </div>
          <h2 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight mt-3">
            {items.find((i) => i.id === active)?.title}
          </h2>
          <p className="mt-4 text-neutral-800 leading-relaxed">{body}</p>
        </div>
      )}
    </div>
  );
}
