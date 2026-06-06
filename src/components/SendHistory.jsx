import { Trash2, CheckCircle2, XCircle } from "lucide-react";

function relativeTime(ts) {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return new Date(ts).toLocaleString();
}

const TARGET_LABEL = {
  all: "All active",
  segment: "Group / segment",
  mobile: "By mobile",
  tokens: "Specific tokens",
};

export default function SendHistory({ history, onClear }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">Recent sends</h3>
        {history.length > 0 && (
          <button
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100"
            onClick={onClear}
          >
            <Trash2 size={14} /> Clear
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-400">
          No notifications sent from this browser yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {history.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
            >
              <div className="flex items-start gap-2.5">
                {item.ok ? (
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" />
                ) : (
                  <XCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-800">
                    {item.title}
                  </p>
                  <p className="truncate text-sm text-slate-500">{item.body}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {TARGET_LABEL[item.target] || item.target}
                    </span>
                    {item.ok ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        {item.result?.successCount ?? 0} sent
                      </span>
                    ) : (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                        {item.error}
                      </span>
                    )}
                    {item.ok && item.result?.failureCount > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                        {item.result.failureCount} failed
                      </span>
                    )}
                  </div>
                </div>
                <span className="whitespace-nowrap text-xs text-slate-400">
                  {relativeTime(item.id)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
