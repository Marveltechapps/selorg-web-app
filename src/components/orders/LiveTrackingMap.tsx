export function LiveTrackingMap({ progress, etaSecs }: { progress: number; etaSecs: number }) {
  const mins = Math.floor(etaSecs / 60);
  const secs = etaSecs % 60;
  const x = 20 + progress * 260;
  const y = 90 - Math.sin(progress * Math.PI) * 40;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-[#eef4e6]">
      <svg viewBox="0 0 300 140" className="h-40 w-full">
        <path
          d="M20 90 Q150 10 280 90"
          fill="none"
          stroke="#c7d9b8"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="2 10"
        />
        <circle cx="20" cy="90" r="6" fill="#5E8C3A" />
        <circle cx="280" cy="90" r="6" fill="#e4572e" />
        <circle cx={x} cy={y} r="8" fill="#5E8C3A" stroke="white" strokeWidth="2" />
      </svg>
      <div className="flex items-center justify-between border-t border-line/60 bg-white px-4 py-3">
        <span className="text-xs font-bold text-muted">Rider is on the way</span>
        <span className="text-sm font-extrabold text-accent-dark">
          {mins}m {secs}s
        </span>
      </div>
    </div>
  );
}
