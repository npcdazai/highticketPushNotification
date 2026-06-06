import { RefreshCw, Smartphone, BellRing, BellOff, UserCheck } from "lucide-react";

function Card({ icon, label, value, gradient }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div
        className={`absolute -right-4 -top-4 h-16 w-16 rounded-2xl bg-gradient-to-br ${gradient} opacity-10`}
      />
      <div
        className={`mb-2 grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${gradient} text-white shadow`}
      >
        {icon}
      </div>
      <div className="text-2xl font-bold text-slate-900">{value ?? "—"}</div>
      <div className="text-xs text-slate-400">{label}</div>
    </div>
  );
}

export default function StatsCards({ stats, loading, onRefresh }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Audience
        </h2>
        <button
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-200"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card
          icon={<Smartphone size={18} />}
          label="Total devices"
          value={stats?.total}
          gradient="from-slate-500 to-slate-700"
        />
        <Card
          icon={<BellRing size={18} />}
          label="Active (reachable)"
          value={stats?.active}
          gradient="from-emerald-500 to-green-600"
        />
        <Card
          icon={<BellOff size={18} />}
          label="Inactive"
          value={stats?.inactive}
          gradient="from-slate-400 to-slate-500"
        />
        <Card
          icon={<UserCheck size={18} />}
          label="Linked to mobile"
          value={stats?.withMobile}
          gradient="from-sky-500 to-blue-600"
        />
      </div>
    </section>
  );
}
