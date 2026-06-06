import { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { PREDEFINED_GROUPS } from "../lib/segments";
import { fetchSegmentCount } from "../lib/api";

// One-click predefined segments. Each card shows a live matching-device count
// and applies its filter to the composer when clicked. `groups` defaults to
// the curated set but can be any list (e.g. salary bands).
export default function QuickSegments({
  settings,
  hasCreds,
  onPick,
  refreshKey,
  groups = PREDEFINED_GROUPS,
  title = "Quick segments",
  icon: TitleIcon = Zap,
}) {
  const [counts, setCounts] = useState({});

  useEffect(() => {
    if (!hasCreds) return;
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        groups.map(async (g) => {
          try {
            return [g.key, await fetchSegmentCount(settings, g.segment)];
          } catch {
            return [g.key, null];
          }
        })
      );
      if (!cancelled) setCounts(Object.fromEntries(entries));
    })();
    return () => {
      cancelled = true;
    };
  }, [settings, hasCreds, refreshKey, groups]);

  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
        <TitleIcon size={15} className="text-violet-500" /> {title}
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {groups.map((g) => {
          const Icon = g.icon;
          const count = counts[g.key];
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => onPick(g)}
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div
                className={`mb-3 grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${g.accent} text-white shadow`}
              >
                <Icon size={18} />
              </div>
              <p className="text-sm font-semibold text-slate-800">{g.name}</p>
              <p className="text-xs text-slate-400">{g.desc}</p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-lg font-bold text-slate-900">
                  {count == null ? "—" : count}
                </span>
                <span className="text-xs text-slate-400">devices</span>
              </div>
              <span className="pointer-events-none absolute right-3 top-3 text-[10px] font-medium uppercase tracking-wide text-violet-500 opacity-0 transition group-hover:opacity-100">
                Use →
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
