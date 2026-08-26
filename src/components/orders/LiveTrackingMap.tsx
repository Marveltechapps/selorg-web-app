export function LiveTrackingMap({ progress, etaSecs }: { progress: number; etaSecs: number }) {
  const mins = Math.max(1, Math.round(etaSecs / 60));
  const pct = Math.round(progress * 100);
  const x = 20 + progress * 260;
  const y = 90 - Math.sin(progress * Math.PI) * 40;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-[22px] py-[18px]">
        <div>
          <div className="text-[15px] font-extrabold">Live tracking</div>
          <div className="mt-0.5 text-[12.5px] text-muted">{pct}% of the route covered</div>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-semibold text-muted">ARRIVING IN</div>
          <div className="font-sans text-[22px] font-extrabold leading-none text-accent-dark">
            {mins} min
          </div>
        </div>
      </div>
      <svg viewBox="0 0 300 140" className="block h-40 w-full bg-accent-tint">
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
    </div>
  );
}
