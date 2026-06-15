import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Smartphone, BellRing, UserCheck, Send, RefreshCw } from "lucide-react";
import { fetchStats } from "../lib/api";
import NotificationPreview from "./NotificationPreview";

// Tokens registered by the STPL_CreadyForm lending page carry source="STPL".
// Every send from this section is scoped to that audience.
const SOURCE = "STPL";

const EMPTY = {
  title: "",
  body: "",
  image: "",
  link: "",
  target: "all", // all | mobile | tokens
  mobileNumber: "",
  tokens: "",
};

function StatCard({ icon, label, value, gradient }) {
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

/**
 * Self-contained "STPL Push" section: shows STPL-only device counts and sends
 * notifications scoped to the STPL audience (via segment source=STPL, or to an
 * explicit mobile number / token list).
 */
export default function StplPush({ settings, hasCreds, onDispatch, refreshKey }) {
  const [form, setForm] = useState(EMPTY);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const refresh = useCallback(async () => {
    if (!hasCreds) return;
    setLoading(true);
    try {
      setStats(await fetchStats(settings, SOURCE));
    } catch (err) {
      toast.error(`STPL stats: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [settings, hasCreds]);

  useEffect(() => {
    refresh();
  }, [refresh, refreshKey]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function buildPayload() {
    const payload = { title: form.title.trim(), body: form.body.trim() };
    if (form.image.trim()) payload.image = form.image.trim();
    if (form.link.trim()) payload.link = form.link.trim();

    if (form.target === "mobile") {
      payload.mobileNumber = form.mobileNumber.trim();
    } else if (form.target === "tokens") {
      payload.tokens = form.tokens
        .split(/[\n,]/)
        .map((t) => t.trim())
        .filter(Boolean);
    } else {
      // All STPL devices → segment scoped to this source.
      payload.segment = { source: SOURCE };
    }
    return payload;
  }

  async function handleSend() {
    if (!hasCreds) {
      toast.error("Set client credentials first");
      return;
    }
    if (!form.title.trim() || !form.body.trim()) {
      toast.error("Title and body are required");
      return;
    }
    const payload = buildPayload();
    setSending(true);
    try {
      await onDispatch(payload, `STPL · ${form.target}`);
      refresh();
    } finally {
      setSending(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

  return (
    <div className="space-y-7">
      {/* STPL audience */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            STPL audience
          </h2>
          <button
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-200"
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <StatCard
            icon={<Smartphone size={18} />}
            label="STPL devices"
            value={stats?.total}
            gradient="from-violet-500 to-indigo-600"
          />
          <StatCard
            icon={<BellRing size={18} />}
            label="Active (reachable)"
            value={stats?.active}
            gradient="from-emerald-500 to-green-600"
          />
          <StatCard
            icon={<UserCheck size={18} />}
            label="Linked to mobile"
            value={stats?.withMobile}
            gradient="from-sky-500 to-blue-600"
          />
        </div>
      </section>

      {/* Compose + preview */}
      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-base font-bold text-slate-800">
            Compose STPL notification
          </h2>

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Title
              </label>
              <input
                className={inputCls}
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="e.g. Your loan offer is ready"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Body
              </label>
              <textarea
                className={inputCls}
                rows={3}
                value={form.body}
                onChange={(e) => set("body", e.target.value)}
                placeholder="Notification message text"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Image URL (optional)
                </label>
                <input
                  className={inputCls}
                  value={form.image}
                  onChange={(e) => set("image", e.target.value)}
                  placeholder="https://…"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Click link (optional)
                </label>
                <input
                  className={inputCls}
                  value={form.link}
                  onChange={(e) => set("link", e.target.value)}
                  placeholder="https://…"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Target
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: "all", label: "All STPL users" },
                  { key: "mobile", label: "By mobile number" },
                  { key: "tokens", label: "By tokens" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => set("target", opt.key)}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                      form.target === opt.key
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {form.target === "mobile" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Mobile number
                </label>
                <input
                  className={inputCls}
                  value={form.mobileNumber}
                  onChange={(e) => set("mobileNumber", e.target.value)}
                  placeholder="9876543210"
                />
              </div>
            )}

            {form.target === "tokens" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  FCM tokens (comma or newline separated)
                </label>
                <textarea
                  className={inputCls}
                  rows={3}
                  value={form.tokens}
                  onChange={(e) => set("tokens", e.target.value)}
                  placeholder="token1, token2, …"
                />
              </div>
            )}

            <button
              onClick={handleSend}
              disabled={sending || !hasCreds}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send size={15} />
              {sending ? "Sending…" : "Send to STPL"}
            </button>
          </div>
        </section>

        <section>
          <NotificationPreview
            title={form.title}
            body={form.body}
            image={form.image}
            link={form.link}
          />
        </section>
      </div>
    </div>
  );
}
