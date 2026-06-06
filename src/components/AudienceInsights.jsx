import { useEffect, useState } from "react";
import { PieChart, RefreshCw, Tag } from "lucide-react";
import { fetchInsights } from "../lib/api";

const BAR_COLORS = [
  "bg-violet-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-fuchsia-500",
  "bg-cyan-500",
  "bg-indigo-500",
];

function BreakdownCard({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  const total = rows.reduce((s, r) => s + r.count, 0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
        <span className="text-xs text-slate-400">{total} tagged</span>
      </div>
      {rows.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-400">No tagged data yet</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r, i) => (
            <li key={r.key}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-medium text-slate-600">{r.key}</span>
                <span className="text-slate-400">{r.count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${BAR_COLORS[i % BAR_COLORS.length]} transition-all`}
                  style={{ width: `${(r.count / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AudienceInsights({ settings, hasCreds, refreshKey }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!hasCreds) return;
    let cancelled = false;
    setLoading(true);
    fetchInsights(settings)
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setData(null))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [settings, hasCreds, refreshKey]);

  const taggedPct =
    data && data.active ? Math.round((data.tagged / data.active) * 100) : 0;

  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
        <PieChart size={15} className="text-violet-500" /> Audience insights
        {loading && <RefreshCw size={13} className="animate-spin text-slate-300" />}
      </h2>

      {/* Tagged coverage bar */}
      <div className="mb-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 font-medium text-slate-700">
            <Tag size={14} className="text-violet-500" /> Tagged coverage
          </span>
          <span className="text-slate-500">
            <span className="font-bold text-slate-900">{data?.tagged ?? 0}</span>{" "}
            of {data?.active ?? 0} active ({taggedPct}%)
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-600 transition-all"
            style={{ width: `${taggedPct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Only tagged devices can be segmented. Untagged devices get attributes
          once a customer fills the lending form.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <BreakdownCard title="By gender" rows={data?.byGender || []} />
        <BreakdownCard title="By job type" rows={data?.byJobType || []} />
        <BreakdownCard title="By loan purpose" rows={data?.byLoanPurpose || []} />
        <BreakdownCard title="By loan amount" rows={data?.byLoanAmount || []} />
        <BreakdownCard title="By age" rows={data?.byAge || []} />
        <BreakdownCard title="By journey stage" rows={data?.byJourney || []} />
        <BreakdownCard title="By selected lender" rows={data?.byLender || []} />
      </div>
    </section>
  );
}
