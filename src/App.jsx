import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  BellRing,
  Settings,
  ShieldCheck,
  ShieldAlert,
  LayoutDashboard,
  Send,
  Clock,
  RefreshCw,
  FileText,
  Users,
  Smartphone,
} from "lucide-react";
import { fetchStats, sendNotification, fetchLenders } from "./lib/api";
import {
  loadSettings,
  saveSettings,
  loadHistory,
  pushHistory,
  clearHistory,
} from "./lib/storage";
import SettingsModal from "./components/SettingsModal";
import StatsCards from "./components/StatsCards";
import FunnelBar from "./components/FunnelBar";
import QuickSegments from "./components/QuickSegments";
import AudienceInsights from "./components/AudienceInsights";
import ComposeForm from "./components/ComposeForm";
import NotificationPreview from "./components/NotificationPreview";
import SendHistory from "./components/SendHistory";
import PushTemplates from "./components/push/PushTemplates";
import NotificationGroups from "./components/push/NotificationGroups";
import StplPush from "./components/StplPush";
import { EMPTY_SEGMENT, normalizeSegment } from "./components/SegmentBuilder";
import {
  toUiSegment,
  SALARY_GROUPS,
  AGE_GROUPS,
  PREDEFINED_GROUPS,
  JOURNEY_GROUPS,
  buildLenderGroups,
} from "./lib/segments";
import {
  Wallet,
  CalendarDays,
  Landmark,
  Layers,
  Zap,
  GitBranch,
} from "lucide-react";

const EMPTY_FORM = {
  title: "",
  body: "",
  image: "",
  link: "",
  target: "all",
  mobileNumber: "",
  tokens: "",
  segment: EMPTY_SEGMENT,
};

const NAV = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "segments", label: "Segments", icon: Layers },
  { key: "compose", label: "Compose", icon: Send },
  { key: "stpl", label: "STPL Push", icon: Smartphone },
  { key: "templates", label: "Templates", icon: FileText },
  { key: "groups", label: "Groups", icon: Users },
  { key: "history", label: "History", icon: Clock },
];

const VIEW_META = {
  overview: { title: "Overview", subtitle: "Audience metrics and breakdowns" },
  segments: { title: "Segments", subtitle: "One-click groups to target" },
  compose: { title: "Compose", subtitle: "Create and send a notification" },
  stpl: {
    title: "STPL Push",
    subtitle: "Send to the STPL_CreadyForm audience",
  },
  templates: { title: "Templates", subtitle: "Push notification templates" },
  groups: { title: "Groups", subtitle: "User groups for targeted sends" },
  history: { title: "History", subtitle: "Notifications sent from this browser" },
};

export default function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState(loadHistory);
  const [refreshKey, setRefreshKey] = useState(0);
  const [view, setView] = useState("overview");
  const [lenders, setLenders] = useState([]);

  const hasCreds = Boolean(settings.clientId && settings.clientSecret);
  const lenderGroups = buildLenderGroups(lenders);

  const refreshStats = useCallback(async () => {
    if (!hasCreds) return;
    setStatsLoading(true);
    try {
      setStats(await fetchStats(settings));
    } catch (err) {
      toast.error(`Stats: ${err.message}`);
    } finally {
      setStatsLoading(false);
    }
  }, [settings, hasCreds]);

  const refreshAll = useCallback(() => {
    refreshStats();
    setRefreshKey((k) => k + 1);
  }, [refreshStats]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  // Load the dynamic lender catalogue from the backend.
  useEffect(() => {
    if (!hasCreds) return;
    let cancelled = false;
    fetchLenders(settings)
      .then((list) => !cancelled && setLenders(list))
      .catch(() => !cancelled && setLenders([]));
    return () => {
      cancelled = true;
    };
  }, [settings, hasCreds, refreshKey]);

  useEffect(() => {
    if (!hasCreds) setSettingsOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSaveSettings(next) {
    setSettings(next);
    saveSettings(next);
    setSettingsOpen(false);
    toast.success("Settings saved");
  }

  function applyQuickSegment(group) {
    setForm((f) => ({
      ...f,
      target: "segment",
      segment: toUiSegment(group.segment),
    }));
    setView("compose");
    toast.success(`Loaded "${group.name}"`);
  }

  function buildPayload() {
    const payload = { title: form.title.trim(), body: form.body.trim() };
    if (form.image.trim()) payload.image = form.image.trim();
    if (form.link.trim()) payload.link = form.link.trim();

    if (form.target === "all") payload.all = true;
    else if (form.target === "segment") {
      const seg = normalizeSegment(form.segment);
      if (Object.keys(seg).length) payload.segment = seg;
      else payload.all = true;
    } else if (form.target === "mobile")
      payload.mobileNumber = form.mobileNumber.trim();
    else if (form.target === "tokens")
      payload.tokens = form.tokens
        .split(/[\n,]/)
        .map((t) => t.trim())
        .filter(Boolean);

    return payload;
  }

  // Shared send path: dispatch a built payload, toast, record history, refresh.
  // Used by both Compose and the STPL Push section. Returns the result (or
  // rethrows) so callers can react.
  const dispatchNotification = useCallback(
    async (payload, target) => {
      if (!hasCreds) {
        toast.error("Set client credentials first");
        setSettingsOpen(true);
        throw new Error("Missing credentials");
      }
      const toastId = toast.loading("Sending…");
      try {
        const result = await sendNotification(settings, payload);
        toast.success(
          `Sent to ${result.successCount}/${result.requested} device(s)`,
          { id: toastId }
        );
        setHistory(
          pushHistory({
            id: Date.now(),
            ok: true,
            title: payload.title,
            body: payload.body,
            target,
            result,
          })
        );
        refreshAll();
        return result;
      } catch (err) {
        toast.error(err.message, { id: toastId });
        setHistory(
          pushHistory({
            id: Date.now(),
            ok: false,
            title: payload.title,
            body: payload.body,
            target,
            error: err.message,
          })
        );
        throw err;
      }
    },
    [hasCreds, settings, refreshAll]
  );

  async function handleSend() {
    const payload = buildPayload();
    setSending(true);
    try {
      await dispatchNotification(payload, form.target);
    } catch {
      // already surfaced via toast/history
    } finally {
      setSending(false);
    }
  }

  function handleClearHistory() {
    clearHistory();
    setHistory([]);
  }

  const meta = VIEW_META[view];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-800 bg-slate-900 text-slate-300 lg:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-800 px-5 py-5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow">
            <BellRing size={18} />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-white">Web Push</p>
            <p className="text-[11px] text-slate-400">Cready · FCM</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = view === n.key;
            return (
              <button
                key={n.key}
                onClick={() => setView(n.key)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                }`}
              >
                <Icon size={17} />
                {n.label}
                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-800 p-3">
          {stats &&
            (stats.pushEnabled ? (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400">
                <ShieldCheck size={14} /> Push live
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400">
                <ShieldAlert size={14} /> Not configured
              </div>
            ))}
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-slate-800/50 hover:text-slate-200"
          >
            <Settings size={17} /> Settings
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
            <div>
              <h1 className="text-lg font-bold text-slate-900">{meta.title}</h1>
              <p className="text-xs text-slate-400">{meta.subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={refreshAll}
                disabled={statsLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <RefreshCw size={15} className={statsLoading ? "animate-spin" : ""} />
                Refresh
              </button>
              <button
                onClick={() => setView("compose")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Send size={15} /> New
              </button>
            </div>
          </div>

          {/* Mobile nav */}
          <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 lg:hidden">
            {NAV.map((n) => {
              const active = view === n.key;
              return (
                <button
                  key={n.key}
                  onClick={() => setView(n.key)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  {n.label}
                </button>
              );
            })}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-7 px-5 py-7 sm:px-8">
          {view === "overview" && (
            <>
              <FunnelBar
                settings={settings}
                hasCreds={hasCreds}
                refreshKey={refreshKey}
                onPick={applyQuickSegment}
              />
              <StatsCards
                stats={stats}
                loading={statsLoading}
                onRefresh={refreshAll}
              />
              <AudienceInsights
                settings={settings}
                hasCreds={hasCreds}
                refreshKey={refreshKey}
              />
            </>
          )}

          {view === "segments" && (
            <>
              <QuickSegments
                settings={settings}
                hasCreds={hasCreds}
                onPick={applyQuickSegment}
                refreshKey={refreshKey}
                groups={JOURNEY_GROUPS}
                title="Journey stage"
                icon={GitBranch}
              />
              <QuickSegments
                settings={settings}
                hasCreds={hasCreds}
                onPick={applyQuickSegment}
                refreshKey={refreshKey}
                groups={PREDEFINED_GROUPS}
                title="Quick segments"
                icon={Zap}
              />
              <QuickSegments
                settings={settings}
                hasCreds={hasCreds}
                onPick={applyQuickSegment}
                refreshKey={refreshKey}
                groups={SALARY_GROUPS}
                title="Salary bands"
                icon={Wallet}
              />
              <QuickSegments
                settings={settings}
                hasCreds={hasCreds}
                onPick={applyQuickSegment}
                refreshKey={refreshKey}
                groups={AGE_GROUPS}
                title="Age groups"
                icon={CalendarDays}
              />
              {lenderGroups.length > 0 ? (
                <QuickSegments
                  settings={settings}
                  hasCreds={hasCreds}
                  onPick={applyQuickSegment}
                  refreshKey={refreshKey}
                  groups={lenderGroups}
                  title="By selected lender"
                  icon={Landmark}
                />
              ) : (
                <section>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                    <Landmark size={15} className="text-violet-500" /> By selected
                    lender
                  </h2>
                  <p className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-4 text-sm text-slate-500">
                    No lenders yet — these load live from the selectedLenders
                    table as customers pick lenders.
                  </p>
                </section>
              )}
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-4 text-sm text-slate-500">
                Need a custom mix? Use{" "}
                <button
                  className="font-semibold text-indigo-600 hover:underline"
                  onClick={() => setView("compose")}
                >
                  Compose → Group
                </button>{" "}
                to build and save your own segment.
              </div>
            </>
          )}

          {view === "compose" && (
            <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-base font-bold text-slate-800">
                  Compose notification
                </h2>
                <ComposeForm
                  form={form}
                  setForm={setForm}
                  onSend={handleSend}
                  sending={sending}
                  disabled={!hasCreds}
                  settings={settings}
                  lenders={lenders}
                />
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
          )}

          {view === "stpl" && (
            <StplPush
              settings={settings}
              hasCreds={hasCreds}
              onDispatch={dispatchNotification}
              refreshKey={refreshKey}
            />
          )}

          {view === "templates" && (
            <PushTemplates settings={settings} hasCreds={hasCreds} />
          )}

          {view === "groups" && (
            <NotificationGroups settings={settings} hasCreds={hasCreds} />
          )}

          {view === "history" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <SendHistory history={history} onClear={handleClearHistory} />
            </div>
          )}
        </main>
      </div>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
