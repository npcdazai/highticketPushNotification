import { useEffect, useState } from "react";
import {
  Users,
  UserMinus,
  ShieldCheck,
  FileText,
  MousePointerClick,
} from "lucide-react";
import { fetchInsights } from "../lib/api";

// Funnel stages, in order. `key` matches the insights byJourney keys; `journey`
// is the segment filter applied when a chip is clicked.
const STAGES = [
  {
    key: "Landed (all)",
    label: "Landed (All Users)",
    journey: "",
    icon: Users,
    chip: "bg-blue-600 text-white border-blue-600",
    badge: "bg-white/25 text-white",
  },
  {
    key: "Landed only",
    label: "Landed Only",
    journey: "landed_only",
    icon: UserMinus,
    chip: "bg-white text-slate-700 border-slate-300 hover:border-slate-400",
    badge: "bg-slate-100 text-slate-600",
  },
  {
    key: "OTP verified",
    label: "OTP Verified",
    journey: "otp_verified",
    icon: ShieldCheck,
    chip: "bg-amber-50 text-amber-700 border-amber-300 hover:border-amber-400",
    badge: "bg-amber-100 text-amber-800",
  },
  {
    key: "Form submitted",
    label: "Form Submitted",
    journey: "form_submitted",
    icon: FileText,
    chip: "bg-violet-50 text-violet-700 border-violet-300 hover:border-violet-400",
    badge: "bg-violet-100 text-violet-800",
  },
  {
    key: "Lender clicked",
    label: "Lender Clicked",
    journey: "lender_clicked",
    icon: MousePointerClick,
    chip: "bg-emerald-50 text-emerald-700 border-emerald-300 hover:border-emerald-400",
    badge: "bg-emerald-100 text-emerald-800",
  },
];

export default function FunnelBar({ settings, hasCreds, refreshKey, onPick }) {
  const [counts, setCounts] = useState({});

  useEffect(() => {
    if (!hasCreds) return;
    let cancelled = false;
    fetchInsights(settings)
      .then((d) => {
        if (cancelled) return;
        const map = {};
        (d?.byJourney || []).forEach((r) => {
          map[r.key] = r.count;
        });
        setCounts(map);
      })
      .catch(() => !cancelled && setCounts({}));
    return () => {
      cancelled = true;
    };
  }, [settings, hasCreds, refreshKey]);

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Funnel
      </h2>
      <div className="flex flex-wrap gap-3">
        {STAGES.map((s) => {
          const Icon = s.icon;
          const count = counts[s.key];
          return (
            <button
              key={s.key}
              type="button"
              onClick={() =>
                onPick({
                  name: s.label,
                  segment: s.journey ? { journey: s.journey } : {},
                })
              }
              className={`flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-semibold shadow-sm transition ${s.chip}`}
            >
              <Icon size={17} />
              {s.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${s.badge}`}
              >
                {count == null ? "—" : count.toLocaleString("en-IN")}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
