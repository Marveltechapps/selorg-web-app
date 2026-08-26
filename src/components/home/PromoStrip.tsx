import { PROMOS, TRUST } from "@/lib/data/catalog";

export function PromoStrip() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {PROMOS.map((p) => (
        <div
          key={p.title}
          className="flex items-center gap-3 rounded-2xl p-4"
          style={{ background: p.bg }}
        >
          <span className="text-2xl">{p.emoji}</span>
          <div>
            <div className="text-sm font-extrabold">{p.title}</div>
            <div className="text-xs text-muted">{p.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TrustGrid() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {TRUST.map((t) => (
        <div key={t.title} className="flex items-center gap-3 rounded-2xl border border-line p-4">
          <span className="text-2xl">{t.emoji}</span>
          <div>
            <div className="text-[13px] font-extrabold">{t.title}</div>
            <div className="text-xs text-muted">{t.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
